import {
  backoffDelayMs,
  makeIdempotencyKey,
  outboxDecision,
  processOutbox,
  type OutboxItem,
  type OutboxStore,
} from '@/data/outbox/outbox';
import { FlowError } from '@/data/flows/errors';

const BASE_MS = 60_000;

function makeItem(overrides: Partial<OutboxItem> = {}): OutboxItem {
  return {
    id: 'ob-1',
    idempotencyKey: 'cloud-transcribe:m-1',
    kind: 'cloud-transcribe',
    payload: { meetingId: 'm-1' },
    status: 'pending',
    attempts: 0,
    createdAt: '2026-12-16T10:00:00.000Z',
    ...overrides,
  };
}

function makeStore(items: OutboxItem[] = []) {
  const rows = new Map(items.map((item) => [item.id, { ...item }]));
  const store: OutboxStore = {
    async enqueue(item) {
      const existing = [...rows.values()].find((row) => row.idempotencyKey === item.idempotencyKey);
      if (existing) return existing;
      rows.set(item.id, { ...item });
      return item;
    },
    async due(now) {
      return [...rows.values()].filter(
        (row) => row.status === 'pending' && (!row.nextAttemptAt || row.nextAttemptAt <= now),
      );
    },
    async markSent(id, now) {
      const row = rows.get(id);
      if (row) rows.set(id, { ...row, status: 'sent', nextAttemptAt: undefined, updatedAt: now });
    },
    async markFailed(id, errorClass, now, nextAttemptAt) {
      const row = rows.get(id);
      if (!row) return;
      rows.set(id, {
        ...row,
        status: nextAttemptAt ? 'pending' : 'failed',
        attempts: row.attempts + 1,
        lastErrorClass: errorClass,
        nextAttemptAt,
        updatedAt: now,
      });
    },
  };
  const get = (id: string) => rows.get(id);
  return { store, get };
}

describe('outbox', () => {
  it('dedupes enqueues by idempotency key', async () => {
    const { store } = makeStore();
    const first = await store.enqueue(makeItem());
    const second = await store.enqueue(makeItem({ id: 'ob-2', payload: { meetingId: 'm-1' } }));
    expect(second.id).toBe(first.id);
  });

  it('sends due items and marks them sent', async () => {
    const { store, get } = makeStore([makeItem()]);
    const sent: string[] = [];
    const failures = await processOutbox(store, async (item) => {
      sent.push(item.id);
    }, '2026-12-16T10:01:00.000Z');
    expect(sent).toEqual(['ob-1']);
    expect(failures).toHaveLength(0);
    expect(get('ob-1')?.status).toBe('sent');
  });

  it('schedules exponential backoff for retryable errors', async () => {
    const { store, get } = makeStore([makeItem()]);
    await processOutbox(store, async () => {
      throw new FlowError('transient');
    }, '2026-12-16T10:01:00.000Z');
    expect(get('ob-1')?.attempts).toBe(1);
    expect(get('ob-1')?.status).toBe('pending');
    expect(get('ob-1')?.nextAttemptAt).toBe('2026-12-16T10:02:00.000Z');
    expect(get('ob-1')?.lastErrorClass).toBe('transient');
  });

  it('permanently fails non-retryable errors without a next attempt', async () => {
    const { store, get } = makeStore([makeItem()]);
    await processOutbox(store, async () => {
      throw new FlowError('auth');
    }, '2026-12-16T10:01:00.000Z');
    expect(get('ob-1')?.status).toBe('failed');
    expect(get('ob-1')?.nextAttemptAt).toBeUndefined();
  });

  it('gives up after the maximum attempts even for retryable errors', async () => {
    const items = [makeItem({ attempts: 5 })];
    const decision = outboxDecision(items[0], '2026-12-16T10:01:00.000Z', 5);
    expect(decision.action).toBe('permanently-fail');
  });

  it('computes exponential backoff from the attempt count', () => {
    expect(backoffDelayMs(1, BASE_MS)).toBe(BASE_MS);
    expect(backoffDelayMs(2, BASE_MS)).toBe(2 * BASE_MS);
    expect(backoffDelayMs(3, BASE_MS)).toBe(4 * BASE_MS);
  });

  it('builds deterministic idempotency keys', () => {
    expect(makeIdempotencyKey('cloud-transcribe', 'm-1', 'seg-1')).toBe('cloud-transcribe:m-1:seg-1');
  });

  it('skips items whose next attempt is in the future', async () => {
    const { store } = makeStore([
      makeItem({ nextAttemptAt: '2026-12-16T11:00:00.000Z' }),
    ]);
    const failures = await processOutbox(store, async () => undefined, '2026-12-16T10:01:00.000Z');
    expect(failures).toHaveLength(0);
  });
});
