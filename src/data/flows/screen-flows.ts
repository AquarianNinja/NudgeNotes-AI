import { defineMachine } from './machine';

export type ImportState =
  | 'picking'
  | 'unsupported'
  | 'too-large'
  | 'processing'
  | 'done'
  | 'failed';

export type ImportEvent =
  | { type: 'pick' }
  | { type: 'reject-unsupported' }
  | { type: 'warn-too-large' }
  | { type: 'accept' }
  | { type: 'transcribed' }
  | { type: 'fail' }
  | { type: 'retry' }
  | { type: 'recovered' };

export const importMachine = defineMachine<ImportState, ImportEvent>({
  kind: 'import',
  initial: 'picking',
  transitions: {
    picking: { 'reject-unsupported': 'unsupported', 'warn-too-large': 'too-large', accept: 'processing' },
    unsupported: { pick: 'picking' },
    'too-large': { accept: 'processing', pick: 'picking' },
    processing: { transcribed: 'done', fail: 'failed', recovered: 'processing' },
    failed: { retry: 'processing', recovered: 'processing' },
    done: {},
  },
});

export type EngineState =
  | 'browsing'
  | 'key-required'
  | 'validating-key'
  | 'key-invalid'
  | 'consent-pending'
  | 'ready'
  | 'declined';

export type EngineEvent =
  | { type: 'select-cloud' }
  | { type: 'validate-key' }
  | { type: 'key-stored' }
  | { type: 'key-rejected' }
  | { type: 'retry-key' }
  | { type: 'consent-granted' }
  | { type: 'consent-declined' }
  | { type: 'select-on-device' };

export const engineMachine = defineMachine<EngineState, EngineEvent>({
  kind: 'engine',
  initial: 'browsing',
  transitions: {
    browsing: { 'select-cloud': 'key-required', 'select-on-device': 'ready' },
    'key-required': { 'validate-key': 'validating-key', 'key-stored': 'consent-pending' },
    'validating-key': { 'key-stored': 'consent-pending', 'key-rejected': 'key-invalid' },
    'key-invalid': { 'retry-key': 'validating-key', 'select-on-device': 'ready' },
    'consent-pending': { 'consent-granted': 'ready', 'consent-declined': 'declined' },
    declined: { 'select-on-device': 'ready', 'consent-granted': 'ready' },
    ready: {},
  },
});

export type ExportState = 'idle' | 'exporting' | 'done' | 'failed';

export type ExportEvent =
  | { type: 'begin' }
  | { type: 'complete' }
  | { type: 'fail' }
  | { type: 'retry' };

export const exportMachine = defineMachine<ExportState, ExportEvent>({
  kind: 'export',
  initial: 'idle',
  transitions: {
    idle: { begin: 'exporting' },
    exporting: { complete: 'done', fail: 'failed' },
    failed: { retry: 'exporting' },
    done: {},
  },
});
