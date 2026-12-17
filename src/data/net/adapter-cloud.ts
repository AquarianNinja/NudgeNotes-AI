import type { TranscriptVersion, Segment, Speaker } from '@/data/types';
import { isFlowError, mapNetworkError, mapVendorError } from '@/data/flows/errors';
import { HttpError, type VendorApi } from './mock-backend';
import type { Transport } from './egress-gate';

export type CloudAdapterDeps = {
  transport: Transport;
  api: VendorApi;
};

export type CloudTranscribeInput = {
  meetingId: string;
  vendor: string;
  fileRef: string;
  engineModelId: string;
};

const MAX_POLLS = 120;

async function guarded<T>(deps: CloudAdapterDeps, input: CloudTranscribeInput, task: () => Promise<T>): Promise<T> {
  return deps.transport({ target: 'cloud-adapter', meetingId: input.meetingId, vendor: input.vendor }, task);
}

async function mapVendorCall<T>(task: () => Promise<T>): Promise<T> {
  try {
    return await task();
  } catch (error) {
    if (isFlowError(error)) throw error;
    if (error instanceof HttpError) throw mapVendorError(error.status, error.message);
    throw mapNetworkError(error);
  }
}

function buildTranscript(
  input: CloudTranscribeInput,
  transcriptId: string,
  utterances: { speaker: string; text: string; start: number; end: number }[],
): TranscriptVersion {
  const labels = new Map<string, string>();
  const speakers: Speaker[] = [];
  const segments: Segment[] = utterances.map((utterance, index) => {
    let speakerId = labels.get(utterance.speaker);
    if (!speakerId) {
      speakerId = `sp-${labels.size}`;
      labels.set(utterance.speaker, speakerId);
      speakers.push({ id: speakerId, label: utterance.speaker });
    }
    return {
      id: `seg-${transcriptId}-${index}`,
      speakerId,
      text: utterance.text,
      startMs: utterance.start,
      endMs: utterance.end,
    };
  });
  return {
    id: transcriptId,
    engineId: 'assemblyai',
    engineModelId: input.engineModelId,
    speakerAttributed: true,
    speakers,
    segments,
  };
}

export async function transcribeWithCloud(
  deps: CloudAdapterDeps,
  input: CloudTranscribeInput,
): Promise<TranscriptVersion> {
  const { uploadUrl } = await guarded(deps, input, () => mapVendorCall(() => deps.api.uploadAudio(input.fileRef)));
  const { id } = await guarded(deps, input, () =>
    mapVendorCall(() => deps.api.createTranscript(uploadUrl, { modelId: input.engineModelId })),
  );

  let transcript = await guarded(deps, input, () => mapVendorCall(() => deps.api.getTranscript(id)));
  let polls = 1;
  while (transcript.status === 'processing' && polls < MAX_POLLS) {
    await new Promise((resolve) => setTimeout(resolve, 10));
    transcript = await guarded(deps, input, () => mapVendorCall(() => deps.api.getTranscript(id)));
    polls += 1;
  }
  if (transcript.status !== 'completed') {
    throw mapVendorError(500, 'Vendor job did not complete');
  }
  return buildTranscript(input, id, transcript.utterances ?? []);
}
