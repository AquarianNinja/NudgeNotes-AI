import type { Engine, MeetingsRepository } from '@/data/types';

export const sampleEngines: Engine[] = [
  {
    id: 'moonshine-base',
    name: 'Moonshine Base',
    provider: 'Moonshine AI',
    lane: 'on-device',
    languages: 'English',
    priceLabel: 'No usage fee; device cost unmeasured',
    band: 'Faster',
    evidenceChip: 'Open ASR 7-set, simulated 8-bit (Tier B)',
    sizeLabel: '~63 MB (8-bit)',
  },
  {
    id: 'assemblyai-stt-3-7',
    name: 'STT-3.7',
    provider: 'AssemblyAI',
    lane: 'cloud',
    languages: 'English +',
    priceLabel: 'USD 0.23 per audio hour, incl. speaker labels',
    priceDate: '2026-12-14',
    band: 'Similar',
    evidenceChip: 'cpWER 24.22, four sets (Tier C, vendor-run)',
  },
  {
    id: 'whisper-large-v3-turbo',
    name: 'Whisper large-v3-turbo',
    provider: 'Cloudflare Workers AI',
    lane: 'cloud',
    languages: '99',
    priceLabel: 'USD 0.0308 per audio hour, no speaker labels',
    priceDate: '2026-12-14',
    band: 'Not ranked',
    bandReason: 'no speaker labels on this route',
    evidenceChip: 'Open ASR short-form (Tier A)',
  },
];

export const mockMeetingsRepository: MeetingsRepository = {
  async list() {
    return [
      {
        id: 'm-001',
        title: 'Quarterly planning sync',
        recordedAt: '2026-12-15T10:00:00Z',
        durationMs: 3_600_000,
        transcript: {
          id: 't-001',
          engineId: 'assemblyai-stt-3-7',
          engineModelId: 'assemblyai/assemblyai-stt-3-7',
          speakerAttributed: true,
          segments: [
            { id: 's-1', speakerId: 'sp-1', text: 'Let us start with the Q1 roadmap.', startMs: 0, endMs: 4200 },
            { id: 's-2', speakerId: 'sp-2', text: 'Design review is blocked on the consent flow.', startMs: 4300, endMs: 9100 },
            { id: 's-3', speakerId: 'sp-1', text: 'I will unblock it with legal this week.', startMs: 9200, endMs: 13400 },
          ],
        },
      },
      {
        id: 'm-002',
        title: 'Vendor call — audio vendor',
        recordedAt: '2026-12-14T15:30:00Z',
        durationMs: 1_800_000,
        transcript: {
          id: 't-002',
          engineId: 'moonshine-base',
          engineModelId: 'moonshine-ai/moonshine-base',
          speakerAttributed: false,
          segments: [
            { id: 's-4', speakerId: 'sp-0', text: 'Pricing sheets attached after the call.', startMs: 0, endMs: 3800 },
          ],
        },
      },
      {
        id: 'm-003',
        title: 'Design critique',
        recordedAt: '2026-12-12T09:00:00Z',
        durationMs: 2_400_000,
        transcript: null,
      },
    ];
  },
  async get(id) {
    const all = await this.list();
    return all.find((meeting) => meeting.id === id) ?? null;
  },
};
