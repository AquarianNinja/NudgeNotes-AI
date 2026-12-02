import type { Segment, TranscriptContent } from '@/lib/contracts';
import type { EngineDef } from '@/client/transcription/engines';

/** Client shapes of the CS-07 transcript routes (app/api/meetings/[meetingId]/transcripts/**). */
export interface VersionSummary {
  id: string;
  versionNo: number;
  origin: string;
  engine: string | null;
  label: string | null;
  createdAt: number;
  createdBy: string | null;
  parentVersionId: string | null;
  kind: string | null;
  segmentCount: number;
  isCurrent: boolean;
}

export interface TranscriptJob {
  id: string;
  status: 'pending' | 'running' | 'paused' | 'waiting' | 'completed' | 'failed' | 'cancelled';
  progress: number | null;
  stage: string | null;
  etaMs: number | null;
  waitReason: string | null;
  hint: string | null;
  errorCode: string | null;
  engine: string | null;
}

export interface TranscriptsList {
  meeting: {
    id: string;
    status: string;
    language: string;
    durationMs: number;
    localOnly: boolean;
    processingMode: 'on_device' | 'cloud';
    transcriptionEngine: string | null;
    primaryTranscriptVersionId: string | null;
  };
  artifactId: string | null;
  currentVersionId: string | null;
  versions: VersionSummary[];
  speakers: Record<string, { label: string; color: number }>;
  channels: { id: string; label: string; kind: string }[];
  playback: { assetId: string; mime: string; durationMs: number | null } | null;
  job: TranscriptJob | null;
}

export interface VersionDetail {
  version: { id: string; versionNo: number; origin: string; engine: string | null; label: string | null; parentVersionId: string | null; createdAt: number };
  content: TranscriptContent | null;
  segments: Segment[];
  speakers: Record<string, { label: string; color: number }>;
}

export interface Estimate {
  engine: string;
  local: boolean;
  audioSeconds: number;
  channels: number;
  configured: boolean;
  hint: string | null;
  wallet: 'pro' | 'byok' | null;
  unit: string | null;
  amount: number | null;
  withinBudget: boolean;
  reasons: string[];
  summary: string;
}

export type EngineWithStatus = EngineDef & { status: { configured: boolean; route: 'device' | 'byok' | 'pro' | null; hint: string | null } };

export interface EnginesResponse {
  engines: EngineWithStatus[];
  languages: { code: string; label: string }[];
  defaults: { engine: string; liveEngine: string; processing: string; language: string; prewarm: boolean; autoGenerateNotes: boolean };
}

export interface DevicePlanResponse {
  transcriptionPlan: { channelId: string | null; assetId: string; role: string; reason: string; durationMs: number; offsetMs: number; sections: { startMs: number; endMs: number }[] }[];
}
