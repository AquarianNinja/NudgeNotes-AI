import { EgressDeniedError } from '@/data/net/egress-gate';
import { gateTransport, type EgressPolicy } from '@/data/net/egress-gate';
import { MockVendorApi } from '@/data/net/mock-backend';
import { transcribeWithCloud } from '@/data/net/adapter-cloud';

const openPolicy: EgressPolicy = {
  localOnly: false,
  hasConsent: () => true,
  telemetryOptIn: false,
  backupOptIn: false,
};

const noConsentPolicy: EgressPolicy = {
  localOnly: false,
  hasConsent: () => false,
  telemetryOptIn: false,
  backupOptIn: false,
};

function makeApi(overrides: Partial<ConstructorParameters<typeof MockVendorApi>[0]> = {}) {
  return new MockVendorApi({
    latencyMs: 0,
    pollsWithRemaining: 0,
    utterances: [
      { speaker: 'A', text: 'Good morning everyone.', start: 0, end: 2000 },
      { speaker: 'B', text: 'Morning. Agenda?', start: 2100, end: 3600 },
      { speaker: 'A', text: 'The quarterly numbers.', start: 3700, end: 6000 },
    ],
    ...overrides,
  });
}

describe('cloud adapter over the mock vendor API', () => {
  it('maps utterances to speaker-attributed transcript layers with the model id stored (S-007)', async () => {
    const api = makeApi();
    const transcript = await transcribeWithCloud(
      { transport: gateTransport(openPolicy), api },
      { meetingId: 'm-1', vendor: 'AssemblyAI', fileRef: 'file://rec.m4a', engineModelId: 'assemblyai/best' },
    );
    expect(transcript.speakerAttributed).toBe(true);
    expect(transcript.engineModelId).toBe('assemblyai/best');
    expect(transcript.segments).toHaveLength(3);
    expect(transcript.segments[0]).toMatchObject({ text: 'Good morning everyone.', startMs: 0, endMs: 2000 });
    const speakerLabels = new Set(transcript.segments.map((s) => s.speakerId));
    expect(speakerLabels.size).toBe(2);
  });

  it('polls until the vendor reports completion', async () => {
    const api = makeApi({ pollsWithRemaining: 2 });
    const transcript = await transcribeWithCloud(
      { transport: gateTransport(openPolicy), api },
      { meetingId: 'm-1', vendor: 'AssemblyAI', fileRef: 'file://rec.m4a', engineModelId: 'assemblyai/best' },
    );
    expect(api.getTranscriptCalls).toBe(3);
    expect(transcript.segments).toHaveLength(3);
  });

  it('surfaces 429 as a retryable rate-limit error (V8)', async () => {
    const api = makeApi({ failure: { kind: 'http', status: 429, message: 'Too many requests' } });
    await expect(
      transcribeWithCloud(
        { transport: gateTransport(openPolicy), api },
        { meetingId: 'm-1', vendor: 'AssemblyAI', fileRef: 'file://rec.m4a', engineModelId: 'assemblyai/best' },
      ),
    ).rejects.toMatchObject({ errorClass: 'rate-limit', retryable: true });
  });

  it('surfaces 402 as plan-state and 401 as auth (V8)', async () => {
    const planApi = makeApi({ failure: { kind: 'http', status: 402, message: 'Payment required' } });
    await expect(
      transcribeWithCloud(
        { transport: gateTransport(openPolicy), api: planApi },
        { meetingId: 'm-1', vendor: 'AssemblyAI', fileRef: 'file://rec.m4a', engineModelId: 'assemblyai/best' },
      ),
    ).rejects.toMatchObject({ errorClass: 'plan-state' });

    const authApi = makeApi({ failure: { kind: 'http', status: 401, message: 'Invalid API token' } });
    await expect(
      transcribeWithCloud(
        { transport: gateTransport(openPolicy), api: authApi },
        { meetingId: 'm-1', vendor: 'AssemblyAI', fileRef: 'file://rec.m4a', engineModelId: 'assemblyai/best' },
      ),
    ).rejects.toMatchObject({ errorClass: 'auth' });
  });

  it('surfaces a timeout as transient', async () => {
    const api = makeApi({ failure: { kind: 'timeout' } });
    await expect(
      transcribeWithCloud(
        { transport: gateTransport(openPolicy), api },
        { meetingId: 'm-1', vendor: 'AssemblyAI', fileRef: 'file://rec.m4a', engineModelId: 'assemblyai/best' },
      ),
    ).rejects.toMatchObject({ errorClass: 'transient', retryable: true });
  });

  it('never calls the vendor without a consent record — the gate blocks before any request (S-010)', async () => {
    const api = makeApi();
    await expect(
      transcribeWithCloud(
        { transport: gateTransport(noConsentPolicy), api },
        { meetingId: 'm-1', vendor: 'AssemblyAI', fileRef: 'file://rec.m4a', engineModelId: 'assemblyai/best' },
      ),
    ).rejects.toBeInstanceOf(EgressDeniedError);
    expect(api.uploadCalls).toBe(0);
    expect(api.createCalls).toBe(0);
    expect(api.getTranscriptCalls).toBe(0);
  });

  it('injects latency deterministically in tests', async () => {
    const api = makeApi({ latencyMs: 5 });
    const started = Date.now();
    await transcribeWithCloud(
      { transport: gateTransport(openPolicy), api },
      { meetingId: 'm-1', vendor: 'AssemblyAI', fileRef: 'file://rec.m4a', engineModelId: 'assemblyai/best' },
    );
    expect(Date.now() - started).toBeGreaterThanOrEqual(10);
  });
});
