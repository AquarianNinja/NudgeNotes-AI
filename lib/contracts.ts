/**
 * Cross-module content contracts (shared by server + client). These shapes are stored in
 * artifact_versions.content_json and consumed by search, export, sharing, MindNote and the viewer.
 * Change only additively (GR-01 non-regression).
 */

// ───────────── Transcript (CS-07) ─────────────
/** Stored in transcript_segments; one row per segment per transcript version. */
export interface Segment {
  id: string;
  /** Stable key across versions derived from the same engine output (e.g. "s0007"); edits keep the key. */
  segKey: string;
  channelId: string | null;
  speakerId: string | null;
  startMs: number;
  endMs: number;
  text: string;
  words?: { w: string; s: number; e: number; c?: number }[];
  confidence?: number | null;
  flags?: { suspicious?: string[]; edited?: boolean; gap?: boolean; redacted?: boolean };
}

/** artifact kind 'transcript' → version content_json. Segments live in transcript_segments. */
export interface TranscriptContent {
  engine: string; // e.g. 'browser-whisper:base.en', 'deepgram:nova-3', 'live:browser-whisper'
  language: string;
  segmentCount: number;
  durationMs: number;
  channels: { id: string; label: string }[];
  /** 'live' | 'post' | 'edit' | 'replacement' | 'cleanup' | 'redaction' | 'import' */
  kind: string;
  /** For derived versions (replacements/clean-up): which rules/mode produced it. */
  derivation?: { stage?: 'before_ai' | 'after_ai'; mode?: string; ruleIds?: string[]; changes?: number };
  notes?: string[];
}

// ───────────── Notes (CS-10) ─────────────
export interface Evidence {
  segKey: string;
  startMs: number;
  endMs: number;
  speakerId?: string | null;
}

export type NoteItemKind = 'decision' | 'action' | 'question' | 'risk' | 'dependency' | 'assumption' | 'deadline' | 'point' | 'requirement' | 'checklist';

export interface NoteItem {
  id: string;
  kind: NoteItemKind;
  text: string;
  /** Stable speaker id (APP01-F017.2) — display labels are resolved at render time. */
  ownerSpeakerId?: string | null;
  /** Owner text as stated when not a speaker ("the vendor", "Finance"). */
  ownerText?: string | null;
  due?: string | null;
  status?: 'established' | 'not_established' | 'unresolved';
  evidence: Evidence[];
  /** Checklist scorecard (APP01-F039.2): covered or not, evidence-linked. */
  covered?: boolean;
}

export interface NoteSection {
  key: string;
  title: string;
  kind: 'summary' | 'list' | 'decisions' | 'actions' | 'questions' | 'risks' | 'scorecard' | 'custom' | 'paragraphs';
  markdown: string;
  items?: NoteItem[];
  /** Scorecard summary e.g. { covered: 6, total: 8 } */
  score?: { covered: number; total: number } | null;
}

/** artifact kind 'notes' → version content_json. */
export interface NotesContent {
  templateId: string | null;
  templateVersionId: string | null;
  templateName: string;
  /** Short official summary (the only part a public link may show — APP07-F031/F032). */
  summary: string;
  sections: NoteSection[];
  sourceTranscriptVersionId: string | null;
  engine: string;
  generatedAt: number;
  /** Things the template asked for that the transcript does not establish. */
  notEstablished?: string[];
  /** Set when the user edited the notes (non-destructive versions, APP07-F043). */
  editedSections?: string[];
}

// ───────────── Live events ─────────────
export interface JobEvent {
  jobId: string;
  kind: string;
  meetingId: string | null;
  status: string;
  progress: number | null;
  stage: string | null;
  etaMs: number | null;
  waitReason: string | null;
  errorCode: string | null;
}
