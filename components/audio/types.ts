/**
 * Client view of GET /api/media/meetings/[meetingId] (server/services/cs06-media/summary.ts).
 * Assessment/report shapes are type-only imports from the enhancement service (erased at build time).
 */
import type { Assessment, EnhancementMode, EnhancementReport, ResolvedMode } from '@/server/services/cs06-media/enhance';

export type { Assessment, EnhancementMode, EnhancementReport, ResolvedMode };

export interface MediaAsset {
  id: string;
  role: 'original' | 'canonical' | 'enhanced' | 'redacted' | 'extracted' | 'section' | 'photo' | 'attachment' | 'export';
  label: string | null;
  mime: string;
  bytes: number;
  durationMs: number | null;
  sampleRate: number | null;
  channelId: string | null;
  parentAssetId: string | null;
  hasPeaks: boolean;
  createdAt: number;
}

export interface MediaChannel {
  id: string;
  kind: 'mic' | 'phone_mic' | 'bot_mixed' | 'participant' | 'import';
  label: string;
  offsetMs: number;
  durationMs: number;
  assets: MediaAsset[];
}

export interface EnhancementRun {
  id: string;
  sourceAssetId: string;
  mode: EnhancementMode;
  resolvedMode: ResolvedMode | null;
  state: string;
  resultAssetId: string | null;
  errorCode: string | null;
  report: EnhancementReport | null;
  createdAt: number;
}

export interface EnhancementView {
  state: string;
  transcriptionSource: 'auto' | 'original' | 'enhanced';
  rnnoiseAvailable: boolean;
  modes: Record<string, { name: string; description: string }>;
  assessments: { assetId: string; channelId: string | null; assessment: Assessment | null }[];
  runs: EnhancementRun[];
  sources: { channelId: string | null; canonicalAssetId: string; assetId: string; role: string; reason: string }[];
}

export interface MediaSummary {
  meetingId: string;
  localOnly: boolean;
  channels: MediaChannel[];
  unassigned: MediaAsset[];
  transcriptionPlan: {
    channelId: string | null;
    canonicalAssetId: string;
    assetId: string;
    role: string;
    reason: string;
    durationMs: number;
    offsetMs: number;
    sections: { startMs: number; endMs: number }[];
  }[];
  enhancement: EnhancementView;
  job: { id: string; kind: string; status: string; progress: number | null; stage: string | null; hint: string | null; errorCode: string | null } | null;
}

/** Modes offered for saved enhanced versions (Focused Listening is playback-only and handled separately). */
export const SAVED_MODES: EnhancementMode[] = ['automatic', 'gentle', 'balanced', 'strong', 'meeting_conversation'];

export const FALLBACK_MODE_INFO: Record<string, { name: string; description: string }> = {
  automatic: { name: 'Automatic', description: 'Chooses the lightest treatment the health check calls for — or none at all.' },
  gentle: { name: 'Gentle', description: 'Light hum and hiss reduction with level evening. Safest for speech.' },
  balanced: { name: 'Balanced', description: 'Moderate background-noise reduction for typical offices and cafés.' },
  strong: { name: 'Strong', description: 'Heavier noise reduction for loud rooms. Can soften consonants — compare before using.' },
  meeting_conversation: { name: 'Meeting Conversation', description: 'Keeps every speaker and lifts quieter, distant voices to an even level.' },
  focused_listening: { name: 'Focused Listening', description: 'Playback only: clearer voice band while you listen. Nothing is saved.' },
};

export const ROLE_LABEL: Record<string, string> = {
  original: 'Original (kept)',
  canonical: 'Standard audio',
  enhanced: 'Enhanced',
  redacted: 'Redacted',
  extracted: 'Extracted',
};

export const ERROR_TEXT: Record<string, string> = {
  ffmpeg_missing: 'Audio processing is not available on this server.',
  ffmpeg_failed: 'The enhanced version could not be created from this audio.',
  enhancement_failed: 'The enhanced version could not be created.',
  no_audio: 'There was no audio to work with.',
  aborted: 'The enhancement was stopped before it finished.',
  assessment_failed: 'The audio health check could not run.',
};

export function isPlayable(a: MediaAsset) {
  return /^(audio|video)\//.test(a.mime);
}
