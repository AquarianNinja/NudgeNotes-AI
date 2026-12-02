/**
 * CS-10 API DTOs shared by route handlers (server) and client components. Types only — no runtime.
 * Content stored in artifact versions uses lib/contracts.ts (NotesContent) and the MindNote /
 * insights / report contracts in components/mindnote/types.ts and components/reports/types.ts.
 */
import type { NotesContent } from '@/lib/contracts';
import type { LibraryType, TemplateConfig } from './template-config';

// ───────────── Cost transparency (APP07-F022, APP01-F039.1) ─────────────
export type EstimateDTO =
  | {
      available: true;
      wallet: 'pro' | 'byok';
      unit: 'credits' | 'tokens' | 'audio_seconds';
      amount: number;
      inputTokens: number;
      outputTokens: number;
      /** Automatic work runs only within budget; manual runs above it need explicit approval. */
      withinBudget: boolean;
      reasons: string[];
      /** Pro credits cannot be exceeded even with approval (no automatic purchases). */
      blocked: boolean;
    }
  | { available: false; reason: 'not_configured' | 'local_only' | 'no_transcript' | 'no_source'; hint: string };

export interface AiAvailabilityDTO {
  available: boolean;
  wallet?: 'pro' | 'byok';
  hint?: string;
}

// ───────────── Jobs ─────────────
export interface AiJobDTO {
  id: string;
  kind: string;
  status: 'pending' | 'running' | 'paused' | 'waiting' | 'completed' | 'failed' | 'cancelled';
  progress: number | null;
  stage: string | null;
  waitReason: string | null;
  /** Actionable hint (wait / failure reason). */
  hint: string | null;
  errorCode: string | null;
  needsApproval: boolean;
  sectionKey: string | null;
  createdAt: number;
  updatedAt: number;
}

// ───────────── Library (X-08) ─────────────
export interface TemplateSummaryDTO {
  id: string;
  type: LibraryType;
  name: string;
  description: string | null;
  folder: string | null;
  enabled: boolean;
  isDefault: boolean;
  builtinKey: string | null;
  currentVersionId: string | null;
  versionNo: number;
  updatedAt: number;
}

export interface TemplateVersionDTO {
  id: string;
  versionNo: number;
  createdAt: number;
}

export interface TemplateDetailDTO extends TemplateSummaryDTO {
  config: TemplateConfig;
  versions: TemplateVersionDTO[];
}

/** Preview before generation (APP01-F039): structure the template will produce. No AI call. */
export interface TemplatePreviewDTO {
  templateId: string;
  versionId: string;
  name: string;
  outline: { key: string; title: string; kind: string; prompt: string; checklist: string[] }[];
  skeletonMarkdown: string;
  settings: { label: string; value: string }[];
  estimate: EstimateDTO | null;
}

// ───────────── Notes (APP01-F022, APP07-F043) ─────────────
export interface NotesVersionMeta {
  id: string;
  versionNo: number;
  origin: string;
  isDraft: boolean;
  isPublished: boolean;
  isCurrent: boolean;
  label: string | null;
  templateVersionId: string | null;
  templateName: string | null;
  createdByOwner: boolean;
  createdAt: number;
}

export interface SpeakerLabelDTO {
  label: string;
  color: number;
}

export interface NotesViewDTO {
  meeting: {
    id: string;
    title: string;
    titleSource: 'user' | 'calendar' | 'ai' | 'fallback';
    status: string;
    localOnly: boolean;
    hasTranscript: boolean;
    primaryTranscriptVersionId: string | null;
  };
  ai: AiAvailabilityDTO;
  /** Template that applies to this meeting (override > default in effect > built-in). */
  template: { id: string; versionId: string; name: string; isMeetingOverride: boolean } | null;
  speakers: Record<string, SpeakerLabelDTO>;
  notes: null | {
    artifactId: string;
    current: { meta: NotesVersionMeta; content: NotesContent };
    publishedVersionId: string | null;
    /** A regenerated version that was NOT applied because the current one holds your edits (APP07-F043). */
    pending: NotesVersionMeta | null;
    versions: NotesVersionMeta[];
  };
  job: AiJobDTO | null;
  /** APP07-F045: suggestions are shown when the title was not blank. */
  titleSuggestions: string[];
}

export interface NotesVersionDTO {
  meta: NotesVersionMeta;
  content: NotesContent;
}

// ───────────── Private Personal Summary (APP07-F042) ─────────────
export interface ThoughtDTO {
  id: string;
  title: string | null;
  body: string;
  tMs: number | null;
  createdAt: number;
}

/**
 * Stored ONLY in the Office Diary (personal_notes kind 'personal_summary', X-07). The body is Markdown with two
 * clearly separated parts: "From the meeting (facts)" (evidence-linked) and "My interpretations" (from the
 * selected My Thoughts — never presented as fact).
 */
export interface PersonalSummaryDTO {
  id: string;
  title: string | null;
  body: string;
  thoughtIds: string[];
  createdAt: number;
}

export interface PersonalSummaryViewDTO {
  thoughts: ThoughtDTO[];
  summaries: PersonalSummaryDTO[];
  job: AiJobDTO | null;
  ai: AiAvailabilityDTO;
}
