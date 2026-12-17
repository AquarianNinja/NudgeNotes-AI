import type { TranscriptVersion } from '@/data/types';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export type OnDeviceInput = {
  fileRef: string;
  engineModelId: string;
  durationMs?: number;
};

export const ON_DEVICE_ENGINE_ID = 'moonshine-base';

export async function transcribeOnDevice(input: OnDeviceInput): Promise<TranscriptVersion> {
  await sleep(400);
  const transcriptId = `local-${input.fileRef.replace(/[^a-z0-9-]/gi, '')}`;
  return {
    id: transcriptId,
    engineId: ON_DEVICE_ENGINE_ID,
    engineModelId: input.engineModelId,
    speakerAttributed: false,
    segments: [
      {
        id: `seg-${transcriptId}-0`,
        speakerId: 'sp-unlabelled',
        text: 'On-device transcript (sample data): no speaker labels — the cloud lane adds them.',
        startMs: 0,
        endMs: 3200,
      },
    ],
  };
}
