import { FlowError, isFlowError, type ErrorClass } from '@/data/flows/errors';

export type OutboxStatus = 'pending' | 'sent' | 'failed';

export type OutboxItem = {
  id: string;
  idempotencyKey: string;
  kind: string;
  payload: unknown;
  status: OutboxStatus;
  attempts: number;
  lastErrorClass?: ErrorClass;
  nextAttemptAt?: string;
  createdAt: string;
  updatedAt?: string;
};

export interface OutboxStore {
  enqueue: (item: OutboxItem) => Promise<OutboxItem>;
  due: (now: string) => Promise<OutboxItem[]>;
  markSent: (id: string, now: string) => Promise<void>;
  markFailed: (id: string, errorClass: ErrorClass, now: string, nextAttemptAt?: string) => Promise<void>;
}

export function makeIdempotencyKey(kind: string, meetingId: string, part: string): string {
  return `${kind}:${meetingId}:${part}`;
}

export function backoffDelayMs(attempts: number, baseMs: number): number {
  return baseMs * 2 ** Math.max(0, attempts - 1);
}

export const OUTBOX_BASE_BACKOFF_MS = 60_000;
export const OUTBOX_MAX_ATTEMPTS = 5;

export type OutboxDecision =
  | { action: 'send' }
  | { action: 'skip' }
  | { action: 'permanently-fail' };

export function outboxDecision(item: OutboxItem, now: string, maxAttempts = OUTBOX_MAX_ATTEMPTS): OutboxDecision {
  if (item.status !== 'pending') return { action: 'skip' };
  if (item.nextAttemptAt && item.nextAttemptAt > now) return { action: 'skip' };
  if (item.attempts >= maxAttempts) return { action: 'permanently-fail' };
  return { action: 'send' };
}

export async function processOutbox(
  store: OutboxStore,
  sender: (item: OutboxItem) => Promise<void>,
  now: string,
  maxAttempts = OUTBOX_MAX_ATTEMPTS,
  baseBackoffMs = OUTBOX_BASE_BACKOFF_MS,
): Promise<FlowError[]> {
  const due = await store.due(now);
  const failures: FlowError[] = [];
  for (const item of due) {
    const decision = outboxDecision(item, now, maxAttempts);
    if (decision.action === 'skip') continue;
    if (decision.action === 'permanently-fail') {
      await store.markFailed(item.id, item.lastErrorClass ?? 'transient', now);
      continue;
    }
    try {
      await sender(item);
      await store.markSent(item.id, now);
    } catch (error) {
      const flowError = isFlowError(error) ? error : new FlowError('transient');
      failures.push(flowError);
      if (flowError.retryable && item.attempts + 1 < maxAttempts) {
        const delay = backoffDelayMs(item.attempts + 1, baseBackoffMs);
        const nextAttemptAt = new Date(new Date(now).getTime() + delay).toISOString();
        await store.markFailed(item.id, flowError.errorClass, now, nextAttemptAt);
      } else {
        await store.markFailed(item.id, flowError.errorClass, now);
      }
    }
  }
  return failures;
}
