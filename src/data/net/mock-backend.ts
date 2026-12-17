import { FlowError, mapNetworkError, mapVendorError } from '@/data/flows/errors';

export type VendorFailure =
  | { kind: 'http'; status: number; message?: string }
  | { kind: 'timeout' }
  | { kind: 'network' };

export type VendorUtterance = {
  speaker: string;
  text: string;
  start: number;
  end: number;
};

export type VendorTranscript = {
  id: string;
  status: 'processing' | 'completed' | 'error';
  utterances?: VendorUtterance[];
  text?: string;
};

export type VendorApi = {
  uploadAudio: (fileRef: string) => Promise<{ uploadUrl: string }>;
  createTranscript: (uploadUrl: string, options: { modelId: string }) => Promise<{ id: string }>;
  getTranscript: (id: string) => Promise<VendorTranscript>;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message?: string) {
    super(message ?? `HTTP ${status}`);
    this.name = 'HttpError';
    this.status = status;
  }
}

type MockVendorApiConfig = {
  latencyMs?: number;
  pollsWithRemaining?: number;
  utterances?: VendorUtterance[];
  failure?: VendorFailure;
};

export class MockVendorApi implements VendorApi {
  uploadCalls = 0;
  createCalls = 0;
  getTranscriptCalls = 0;

  private readonly latencyMs: number;
  private readonly pollsWithRemaining: number;
  private readonly utterances: VendorUtterance[];
  private readonly failure?: VendorFailure;
  private sequence = 0;

  constructor(config: MockVendorApiConfig = {}) {
    this.latencyMs = config.latencyMs ?? 0;
    this.pollsWithRemaining = config.pollsWithRemaining ?? 0;
    this.utterances = config.utterances ?? [];
    this.failure = config.failure;
  }

  private async respond<T>(task: () => T): Promise<T> {
    if (this.latencyMs > 0) await sleep(this.latencyMs);
    const failure = this.failure;
    if (failure) {
      if (failure.kind === 'http') throw new HttpError(failure.status, failure.message);
      if (failure.kind === 'timeout') throw new FlowError('transient', 'The vendor did not respond in time');
      throw new Error('Network request failed');
    }
    return task();
  }

  async uploadAudio(fileRef: string): Promise<{ uploadUrl: string }> {
    this.uploadCalls += 1;
    return this.respond(() => ({ uploadUrl: `mock://uploads/${encodeURIComponent(fileRef)}-${this.sequence++}` }));
  }

  async createTranscript(uploadUrl: string, _options: { modelId: string }): Promise<{ id: string }> {
    this.createCalls += 1;
    return this.respond(() => ({ id: `mock-tr-${this.sequence++}` }));
  }

  async getTranscript(_id: string): Promise<VendorTranscript> {
    const call = this.getTranscriptCalls;
    this.getTranscriptCalls += 1;
    return this.respond(() => {
      if (call < this.pollsWithRemaining) {
        return { id: _id, status: 'processing' };
      }
      return { id: _id, status: 'completed', utterances: this.utterances };
    });
  }
}

export async function uploadWithGateRetry(api: VendorApi, fileRef: string): Promise<{ uploadUrl: string }> {
  try {
    return await api.uploadAudio(fileRef);
  } catch (error) {
    if (error instanceof HttpError) throw mapVendorError(error.status, error.message);
    if (error instanceof FlowError) throw error;
    throw mapNetworkError(error);
  }
}
