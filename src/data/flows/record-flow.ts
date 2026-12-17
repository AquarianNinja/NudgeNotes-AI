import { defineMachine, sendEvent, type FlowStore, type FlowSnapshot } from './machine';

export type RecordState =
  | 'recording'
  | 'paused'
  | 'review'
  | 'discarded'
  | 'processing'
  | 'done'
  | 'failed';

export type RecordEvent =
  | { type: 'start'; captureConsented: boolean }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'interrupt' }
  | { type: 'stop' }
  | { type: 'discard' }
  | { type: 'keep' }
  | { type: 'transcribed' }
  | { type: 'fail' }
  | { type: 'recovered' };

export const recordMachine = defineMachine<RecordState, RecordEvent>({
  kind: 'record',
  initial: 'recording',
  transitions: {
    recording: { start: 'recording', pause: 'paused', interrupt: 'paused', stop: 'review', fail: 'failed', recovered: 'review' },
    paused: { resume: 'recording', stop: 'review', fail: 'failed', recovered: 'review' },
    review: { keep: 'processing', discard: 'discarded' },
    processing: { transcribed: 'done', fail: 'failed', recovered: 'processing' },
    failed: { keep: 'processing', recovered: 'processing' },
    done: {},
    discarded: {},
  },
});

export const RECORD_FLOW_UNSAFE_STATES: RecordState[] = ['recording', 'paused', 'processing'];

export function canOpenMicrophone(activeFlowExists: boolean, captureConsented: boolean): boolean {
  if (!captureConsented) return false;
  return !activeFlowExists;
}

export class CaptureConsentRequiredError extends Error {
  constructor() {
    super('Microphone cannot open without a capture consent record for this recording.');
    this.name = 'CaptureConsentRequiredError';
  }
}

export async function sendRecordEvent(
  store: FlowStore<RecordState>,
  id: string,
  event: RecordEvent,
  now: string,
  meetingId?: string,
): Promise<FlowSnapshot<RecordState>> {
  if (event.type === 'start' && !event.captureConsented) {
    throw new CaptureConsentRequiredError();
  }
  return sendEvent(recordMachine, store, id, event, now, meetingId);
}
