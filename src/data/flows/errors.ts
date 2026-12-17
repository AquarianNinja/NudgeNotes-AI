export type ErrorClass =
  | 'auth'
  | 'plan-state'
  | 'quota'
  | 'rate-limit'
  | 'limit-exceeded'
  | 'unsupported-capability'
  | 'transient'
  | 'model-retired'
  | 'region-denied';

type Recovery = {
  title: string;
  text: string;
  retryable: boolean;
};

export const ERROR_RECOVERY: Record<ErrorClass, Recovery> = {
  auth: {
    title: 'The vendor did not accept your API key',
    text: 'Check your API key in Settings ▸ Keys, then try again.',
    retryable: false,
  },
  'plan-state': {
    title: 'Your vendor plan does not include this engine',
    text: 'Check your vendor plan, or switch to the on-device engine.',
    retryable: false,
  },
  quota: {
    title: 'Your vendor quota is used up',
    text: 'Check usage in your vendor account, or switch to the on-device engine.',
    retryable: false,
  },
  'rate-limit': {
    title: 'The vendor is busy right now',
    text: 'Try again shortly. Your recording is safe on this device.',
    retryable: true,
  },
  'limit-exceeded': {
    title: 'The vendor session limit is reached',
    text: 'Wait for a running transcription to finish, then try again.',
    retryable: true,
  },
  'unsupported-capability': {
    title: 'This engine cannot process this file',
    text: 'Use a supported format (m4a, mp3, wav), or choose another engine.',
    retryable: false,
  },
  transient: {
    title: 'Something temporary went wrong',
    text: 'Try again. Your recording is safe on this device.',
    retryable: true,
  },
  'model-retired': {
    title: 'The vendor retired this engine',
    text: 'Choose another engine in the picker.',
    retryable: false,
  },
  'region-denied': {
    title: 'The vendor does not serve your region',
    text: 'Choose the on-device engine, or a vendor that serves your region.',
    retryable: false,
  },
};

export const RETRYABLE_CLASSES: ErrorClass[] = ['transient', 'rate-limit', 'limit-exceeded'];

export class FlowError extends Error {
  readonly errorClass: ErrorClass;
  readonly retryable: boolean;
  readonly recoveryTitle: string;
  readonly recoveryText: string;

  constructor(errorClass: ErrorClass, detail?: string) {
    const recovery = ERROR_RECOVERY[errorClass];
    super(detail ? `${recovery.title} — ${detail}` : recovery.title);
    this.name = 'FlowError';
    this.errorClass = errorClass;
    this.retryable = RETRYABLE_CLASSES.includes(errorClass);
    this.recoveryTitle = recovery.title;
    this.recoveryText = recovery.text;
  }
}

export function vendorErrorClass(status: number, message?: string): ErrorClass {
  const text = (message ?? '').toLowerCase();
  if (text.includes('region')) return 'region-denied';
  if (text.includes('quota') || text.includes('exceeded your')) return 'quota';
  if (text.includes('concurrent') || text.includes('session limit')) return 'limit-exceeded';
  if (text.includes('retired') || text.includes('deprecated') || text.includes('no longer available')) {
    return 'model-retired';
  }
  if (text.includes('unsupported') || text.includes('invalid audio')) return 'unsupported-capability';
  if (status === 401 || status === 403) return 'auth';
  if (status === 402) return 'plan-state';
  if (status === 429) return 'rate-limit';
  return 'transient';
}

export function mapVendorError(status: number, message?: string): FlowError {
  return new FlowError(vendorErrorClass(status, message), message);
}

export function mapNetworkError(error: unknown): FlowError {
  const detail = error instanceof Error ? error.message : undefined;
  return new FlowError('transient', detail);
}

export function isFlowError(error: unknown): error is FlowError {
  return error instanceof FlowError;
}
