import { InMemoryFlowStore } from '@/data/flows/in-memory-flow-store';
import { sendEvent } from '@/data/flows/machine';
import { recordMachine, sendRecordEvent, type RecordState } from '@/data/flows/record-flow';
import { MockVendorApi } from '@/data/net/mock-backend';
import { transcribeWithCloud } from '@/data/net/adapter-cloud';
import { gateTransport, type EgressPolicy } from '@/data/net/egress-gate';
import { makeIdempotencyKey, processOutbox, type OutboxItem, type OutboxStore } from '@/data/outbox/outbox';

const policy: EgressPolicy = {
  localOnly: false,
  hasConsent: () => true,
  telemetryOptIn: false,
  backupOptIn: false,
};

function persistentStoreBackedBy(row: { current: RecordState | null; meetingId: string | null }) {
  const store = new InMemoryFlowStore<RecordState>();
  return {
    store,
    async persist(id: string) {
      const snapshot = await store.load(id);
      row.current = snapshot?.state ?? null;
      row.meetingId = snapshot?.meetingId ?? null;
    },
    async restore(id: string, target: { save: (snapshot: { id: string; kind: string; meetingId?: string; state: RecordState; updatedAt: string }) => Promise<void> }) {
      if (row.current) {
        await target.save({
          id,
          kind: 'record',
          meetingId: row.meetingId ?? undefined,
          state: row.current,
          updatedAt: 'restored',
        });
      }
    },
  };
}

describe('kill-and-resume across the whole pipeline (F5, done-when)', () => {
  it('loses nothing when the app is killed mid-processing, then finishes via the outbox', async () => {
    const row = { current: null as RecordState | null, meetingId: null as string | null };
    const { store, persist, restore } = persistentStoreBackedBy(row);

    await sendRecordEvent(store, 'f1', { type: 'start', captureConsented: true }, 't1', 'm-1');
    await sendRecordEvent(store, 'f1', { type: 'stop' }, 't2');
    await sendRecordEvent(store, 'f1', { type: 'keep' }, 't3');
    await persist('f1');

    const killedState = row.current;
    expect(killedState).toBe('processing');

    const resumedStore = new InMemoryFlowStore<RecordState>();
    await restore('f1', resumedStore);
    const recovered = await sendEvent(recordMachine, resumedStore, 'f1', { type: 'recovered' }, 't4');
    expect(recovered.state).toBe('processing');
    expect(recovered.meetingId).toBe('m-1');

    const seen: string[] = [];
    const outbox = {
      async enqueue(item: OutboxItem) {
        return item;
      },
      async due(now: string) {
        return [item];
      },
      async markSent(id: string) {
        seen.push(id);
      },
      async markFailed() {},
    } as OutboxStore;
    const item: OutboxItem = {
      id: 'ob-1',
      idempotencyKey: makeIdempotencyKey('cloud-transcribe', 'm-1', 'v1'),
      kind: 'cloud-transcribe',
      payload: { meetingId: 'm-1' },
      status: 'pending',
      attempts: 0,
      createdAt: '2026-12-16T10:00:00.000Z',
    };
    let transcriptId = '';
    await processOutbox(outbox, async (queued) => {
      const transcript = await transcribeWithCloud(
        { transport: gateTransport(policy), api: new MockVendorApi({ latencyMs: 0, pollsWithRemaining: 0 }) },
        { meetingId: (queued.payload as { meetingId: string }).meetingId, vendor: 'AssemblyAI', fileRef: 'file://r.wav', engineModelId: 'assemblyai/stt-3.7' },
      );
      transcriptId = transcript.id;
    }, '2026-12-16T10:01:00.000Z');
    expect(seen).toEqual(['ob-1']);
    expect(transcriptId).toContain('mock-tr');

    const done = await sendEvent(recordMachine, resumedStore, 'f1', { type: 'transcribed' }, 't5');
    expect(done.state).toBe('done');
  });

  it('offers keep-or-discard when the app is killed mid-recording (S-003)', async () => {
    const row = { current: null as RecordState | null, meetingId: null as string | null };
    const { store, persist, restore } = persistentStoreBackedBy(row);
    await sendRecordEvent(store, 'f1', { type: 'start', captureConsented: true }, 't1', 'm-1');
    await persist('f1');
    expect(row.current).toBe('recording');

    const resumedStore = new InMemoryFlowStore<RecordState>();
    await restore('f1', resumedStore);
    const recovered = await sendEvent(recordMachine, resumedStore, 'f1', { type: 'recovered' }, 't2');
    expect(recovered.state).toBe('review');
  });
});
