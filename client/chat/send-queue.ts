/**
 * Offline send queue for Team Chat (UF-02 R1 "offline drafts"). Pure logic with an injectable store so
 * it runs (and is tested) without a browser. Every queued message gets its `clientMsgId` once, at
 * enqueue time; every retry reuses it, and the server stores a message only once per clientMsgId, so
 * retries — including two tabs flushing the same outbox — never duplicate.
 */
export interface QueuedMessage {
  clientMsgId: string;
  conversationId: string;
  body: string;
  mentions: string[];
  createdAt: number;
  attempts: number;
  state: 'pending' | 'failed';
  lastError: string | null;
}

export interface OutboxStore {
  all(): Promise<QueuedMessage[]>;
  put(m: QueuedMessage): Promise<void>;
  delete(clientMsgId: string): Promise<void>;
}

/** 'sent' = stored on the server (new or already there). 'rejected' = permanent refusal (e.g. blocked, not a member). Throw for transient failures. */
export type SendResult = { status: 'sent' } | { status: 'rejected'; reason: string };
export type SendFn = (m: QueuedMessage) => Promise<SendResult>;

export function newClientMsgId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function memoryStore(): OutboxStore {
  const map = new Map<string, QueuedMessage>();
  return {
    async all() {
      return [...map.values()].map((m) => ({ ...m }));
    },
    async put(m) {
      map.set(m.clientMsgId, { ...m });
    },
    async delete(id) {
      map.delete(id);
    },
  };
}

export class SendQueue {
  private flushing: Promise<void> | null = null;
  private listeners = new Set<() => void>();

  constructor(
    private store: OutboxStore,
    private send: SendFn,
  ) {}

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private changed() {
    this.listeners.forEach((fn) => fn());
  }

  async enqueue(input: { conversationId: string; body: string; mentions?: string[] }): Promise<QueuedMessage> {
    const m: QueuedMessage = {
      clientMsgId: newClientMsgId(),
      conversationId: input.conversationId,
      body: input.body,
      mentions: input.mentions ?? [],
      createdAt: Date.now(),
      attempts: 0,
      state: 'pending',
      lastError: null,
    };
    await this.store.put(m);
    this.changed();
    return m;
  }

  async list(conversationId?: string) {
    const all = await this.store.all();
    return all.filter((m) => !conversationId || m.conversationId === conversationId).sort((a, b) => a.createdAt - b.createdAt);
  }

  /** Re-queue a failed message (same clientMsgId) and flush. */
  async retry(clientMsgId: string) {
    const m = (await this.store.all()).find((x) => x.clientMsgId === clientMsgId);
    if (!m) return;
    await this.store.put({ ...m, state: 'pending', lastError: null });
    this.changed();
    await this.flush();
  }

  async discard(clientMsgId: string) {
    await this.store.delete(clientMsgId);
    this.changed();
  }

  /**
   * Send pending messages oldest first. A transient failure stops the flush for that conversation so
   * order is kept; the message stays pending and is retried on the next flush (online event / timer).
   */
  flush(): Promise<void> {
    if (this.flushing) return this.flushing;
    this.flushing = (async () => {
      try {
        const pending = (await this.list()).filter((m) => m.state === 'pending');
        const stalled = new Set<string>();
        for (const m of pending) {
          if (stalled.has(m.conversationId)) continue;
          try {
            const r = await this.send(m);
            if (r.status === 'sent') await this.store.delete(m.clientMsgId);
            else await this.store.put({ ...m, attempts: m.attempts + 1, state: 'failed', lastError: r.reason });
          } catch (err) {
            stalled.add(m.conversationId);
            await this.store.put({ ...m, attempts: m.attempts + 1, lastError: err instanceof Error ? err.message : 'Network error' });
          }
          this.changed();
        }
      } finally {
        this.flushing = null;
      }
    })();
    return this.flushing;
  }
}
