import { InMemoryFlowStore } from '@/data/flows/in-memory-flow-store';
import { sendEvent } from '@/data/flows/machine';
import {
  CaptureConsentRequiredError,
  canOpenMicrophone,
  RECORD_FLOW_UNSAFE_STATES,
  recordMachine,
  sendRecordEvent,
  type RecordState,
} from '@/data/flows/record-flow';
import { engineMachine, exportMachine, importMachine } from '@/data/flows/screen-flows';

describe('record flow (F1)', () => {
  it('refuses to start without a capture consent record — the mic gate', async () => {
    const store = new InMemoryFlowStore<RecordState>();
    await expect(
      sendRecordEvent(store, 'f1', { type: 'start', captureConsented: false }, 't1'),
    ).rejects.toBeInstanceOf(CaptureConsentRequiredError);
    expect(await store.load('f1')).toBeNull();
  });

  it('walks record → pause → resume → stop → keep → done', async () => {
    const store = new InMemoryFlowStore<RecordState>();
    await sendRecordEvent(store, 'f1', { type: 'start', captureConsented: true }, 't1', 'm-1');
    await sendRecordEvent(store, 'f1', { type: 'pause' }, 't2');
    await sendRecordEvent(store, 'f1', { type: 'resume' }, 't3');
    await sendRecordEvent(store, 'f1', { type: 'stop' }, 't4');
    await sendRecordEvent(store, 'f1', { type: 'keep' }, 't5');
    const final = await sendRecordEvent(store, 'f1', { type: 'transcribed' }, 't6');
    expect(final.state).toBe('done');
    expect(final.meetingId).toBe('m-1');
  });

  it('routes keep-or-discard: discard ends the flow without a meeting', async () => {
    const store = new InMemoryFlowStore<RecordState>();
    await sendRecordEvent(store, 'f1', { type: 'start', captureConsented: true }, 't1');
    await sendRecordEvent(store, 'f1', { type: 'stop' }, 't2');
    const discarded = await sendRecordEvent(store, 'f1', { type: 'discard' }, 't3');
    expect(discarded.state).toBe('discarded');
    await expect(sendRecordEvent(store, 'f1', { type: 'keep' }, 't4')).resolves.toMatchObject({
      state: 'discarded',
    });
  });

  it('marks an interruption as paused and offers resume', async () => {
    const store = new InMemoryFlowStore<RecordState>();
    await sendRecordEvent(store, 'f1', { type: 'start', captureConsented: true }, 't1');
    const paused = await sendRecordEvent(store, 'f1', { type: 'interrupt' }, 't2');
    expect(paused.state).toBe('paused');
    const resumed = await sendRecordEvent(store, 'f1', { type: 'resume' }, 't3');
    expect(resumed.state).toBe('recording');
  });

  it('recovers a flow killed mid-recording into the keep-or-discard review (S-003)', async () => {
    const store = new InMemoryFlowStore<RecordState>();
    await sendRecordEvent(store, 'f1', { type: 'start', captureConsented: true }, 't1');
    const recovered = await sendRecordEvent(store, 'f1', { type: 'recovered' }, 't2');
    expect(recovered.state).toBe('review');
  });

  it('recovers a flow killed mid-processing without losing the job (F5)', async () => {
    const store = new InMemoryFlowStore<RecordState>();
    await sendRecordEvent(store, 'f1', { type: 'start', captureConsented: true }, 't1');
    await sendRecordEvent(store, 'f1', { type: 'stop' }, 't2');
    await sendRecordEvent(store, 'f1', { type: 'keep' }, 't3');
    const resumed = await sendRecordEvent(store, 'f1', { type: 'recovered' }, 't4');
    expect(resumed.state).toBe('processing');
    const done = await sendRecordEvent(store, 'f1', { type: 'transcribed' }, 't5');
    expect(done.state).toBe('done');
  });

  it('carries the error class path: fail keeps the recording for retry', async () => {
    const store = new InMemoryFlowStore<RecordState>();
    await sendRecordEvent(store, 'f1', { type: 'start', captureConsented: true }, 't1');
    await sendRecordEvent(store, 'f1', { type: 'stop' }, 't2');
    await sendRecordEvent(store, 'f1', { type: 'keep' }, 't3');
    const failed = await sendRecordEvent(store, 'f1', { type: 'fail' }, 't4');
    expect(failed.state).toBe('failed');
    const retried = await sendRecordEvent(store, 'f1', { type: 'keep' }, 't5');
    expect(retried.state).toBe('processing');
  });

  it('exposes the unsafe states for the checkpoint scan', () => {
    expect(RECORD_FLOW_UNSAFE_STATES).toEqual(['recording', 'paused', 'processing']);
    expect(recordMachine.transitions.done).toEqual({});
  });

  it('gates the microphone on consent and on no active flow', () => {
    expect(canOpenMicrophone(false, true)).toBe(true);
    expect(canOpenMicrophone(false, false)).toBe(false);
    expect(canOpenMicrophone(true, true)).toBe(false);
  });
});

describe('import flow (F2)', () => {
  it('accepts a supported file into processing and completes', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').ImportState>();
    await sendEvent(importMachine, store, 'i1', { type: 'pick' }, 't1');
    await sendEvent(importMachine, store, 'i1', { type: 'accept' }, 't2');
    const done = await sendEvent(importMachine, store, 'i1', { type: 'transcribed' }, 't3');
    expect(done.state).toBe('done');
  });

  it('rejects unsupported types back to the picker', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').ImportState>();
    await sendEvent(importMachine, store, 'i1', { type: 'pick' }, 't1');
    await sendEvent(importMachine, store, 'i1', { type: 'reject-unsupported' }, 't2');
    const again = await sendEvent(importMachine, store, 'i1', { type: 'pick' }, 't3');
    expect(again.state).toBe('picking');
  });

  it('warns on large files but allows chunked processing', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').ImportState>();
    await sendEvent(importMachine, store, 'i1', { type: 'pick' }, 't1');
    await sendEvent(importMachine, store, 'i1', { type: 'warn-too-large' }, 't2');
    const processing = await sendEvent(importMachine, store, 'i1', { type: 'accept' }, 't3');
    expect(processing.state).toBe('processing');
  });

  it('recovers an import killed mid-processing', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').ImportState>();
    await sendEvent(importMachine, store, 'i1', { type: 'pick' }, 't1');
    await sendEvent(importMachine, store, 'i1', { type: 'accept' }, 't2');
    const resumed = await sendEvent(importMachine, store, 'i1', { type: 'recovered' }, 't3');
    expect(resumed.state).toBe('processing');
  });
});

describe('engine flow (F3, S-009)', () => {
  it('refuses a cloud engine without a stored key, then validates, then requires consent', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').EngineState>();
    await sendEvent(engineMachine, store, 'e1', { type: 'select-cloud' }, 't1');
    expect((await store.load('e1'))?.state).toBe('key-required');
    await sendEvent(engineMachine, store, 'e1', { type: 'key-stored' }, 't2');
    expect((await store.load('e1'))?.state).toBe('consent-pending');
    const ready = await sendEvent(engineMachine, store, 'e1', { type: 'consent-granted' }, 't3');
    expect(ready.state).toBe('ready');
  });

  it('handles an invalid key with a retry path', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').EngineState>();
    await sendEvent(engineMachine, store, 'e1', { type: 'select-cloud' }, 't1');
    await sendEvent(engineMachine, store, 'e1', { type: 'validate-key' }, 't2');
    expect((await store.load('e1'))?.state).toBe('validating-key');
    await sendEvent(engineMachine, store, 'e1', { type: 'key-rejected' }, 't3');
    expect((await store.load('e1'))?.state).toBe('key-invalid');
    await sendEvent(engineMachine, store, 'e1', { type: 'retry-key' }, 't4');
    expect((await store.load('e1'))?.state).toBe('validating-key');
  });

  it('offers the on-device engine when consent is declined', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').EngineState>();
    await sendEvent(engineMachine, store, 'e1', { type: 'select-cloud' }, 't1');
    await sendEvent(engineMachine, store, 'e1', { type: 'key-stored' }, 't2');
    const declined = await sendEvent(engineMachine, store, 'e1', { type: 'consent-declined' }, 't3');
    expect(declined.state).toBe('declined');
    const onDevice = await sendEvent(engineMachine, store, 'e1', { type: 'select-on-device' }, 't4');
    expect(onDevice.state).toBe('ready');
  });

  it('selecting the on-device engine needs no key and no consent', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').EngineState>();
    const ready = await sendEvent(engineMachine, store, 'e1', { type: 'select-on-device' }, 't1');
    expect(ready.state).toBe('ready');
  });
});

describe('export flow (F6)', () => {
  it('exports and can fail with retry', async () => {
    const store = new InMemoryFlowStore<import('@/data/flows/screen-flows').ExportState>();
    await sendEvent(exportMachine, store, 'x1', { type: 'begin' }, 't1');
    await sendEvent(exportMachine, store, 'x1', { type: 'fail' }, 't2');
    await sendEvent(exportMachine, store, 'x1', { type: 'retry' }, 't3');
    const done = await sendEvent(exportMachine, store, 'x1', { type: 'complete' }, 't4');
    expect(done.state).toBe('done');
  });
});
