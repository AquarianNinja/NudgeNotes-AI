/**
 * Insights (APP01-F039.2 / APP06-F002 scorecards, APP13-F002 infographics) and multi-meeting
 * reports (APP12-F001) contracts. Types only — shared by server and client.
 * No person scoring or ranking anywhere in these shapes (APP04-F002.1 / APP03-F002 rules).
 */
import type { Evidence } from '@/lib/contracts';
import type { AiAvailabilityDTO, AiJobDTO, SpeakerLabelDTO, TemplateSummaryDTO } from '@/components/notes/types';

// ───────────── Checklist scorecards (meeting coverage only) ─────────────
export type CoverageStatus = 'covered' | 'not_covered' | 'not_established';

export interface ScorecardContent {
  itemId: string;
  itemVersionId: string;
  title: string;
  items: { key: string; label: string; status: CoverageStatus; note: string | null; evidence: Evidence[] }[];
  /** e.g. 6 of 8 covered. */
  score: { covered: number; total: number };
  sourceTranscriptVersionId: string | null;
  engine: string;
  generatedAt: number;
  /** Action item ids created from gaps (sent to the Action Center by the owner). */
  gapActionIds?: string[];
}

// ───────────── Infographic (one-page static visual summary) ─────────────
export interface InfographicContent {
  headline: string;
  subtitle: string;
  decisions: { text: string; evidence: Evidence[] }[];
  timeline: { label: string; tMs: number; evidence: Evidence[] }[];
  owners: { ownerSpeakerId: string | null; ownerText: string | null; items: { text: string; due: string | null; evidence: Evidence[] }[] }[];
  stats: { durationMs: number; speakerCount: number; decisionCount: number; actionCount: number };
  meetingTitle: string;
  meetingStartedAt: number | null;
  sourceTranscriptVersionId: string | null;
  engine: string;
  generatedAt: number;
}

export interface InsightsViewDTO {
  meeting: { id: string; title: string; localOnly: boolean; hasTranscript: boolean; startedAt: number | null };
  ai: AiAvailabilityDTO;
  speakers: Record<string, SpeakerLabelDTO>;
  /** Recipient-safe labels (private contact names → "Speaker N") for exports (APP07-F010). */
  sharedSpeakers: Record<string, SpeakerLabelDTO>;
  scorecards: { artifactId: string; versionId: string; createdAt: number; content: ScorecardContent }[];
  scorecardTemplates: TemplateSummaryDTO[];
  infographic: { artifactId: string; versionId: string; createdAt: number; content: InfographicContent } | null;
  jobs: AiJobDTO[];
}

// ───────────── Reports (APP12-F001) ─────────────
export interface ReportFilters {
  from?: number | null;
  to?: number | null;
  project?: string | null;
  client?: string | null;
  seriesKey?: string | null;
  tags?: string[];
  /** Explicit selection overrides the filters. */
  meetingIds?: string[];
}

export interface ReportMeetingRef {
  ref: string; // "M1"
  meetingId: string;
  title: string;
  startedAt: number | null;
}

export interface ReportContent {
  title: string;
  overview: string;
  /** Markdown may cite meetings as [M1]; citations are validated against `meetings`. */
  sections: { key: string; title: string; markdown: string }[];
  meetings: ReportMeetingRef[];
  skipped: { meetingId: string; title: string; reason: string }[];
  templateVersionId: string | null;
  templateName: string;
  filters: ReportFilters;
  generatedAt: number;
  engine: string;
}

export interface ReportDefinitionDTO {
  id: string;
  name: string;
  templateId: string | null;
  templateName: string | null;
  filters: ReportFilters;
  scheduleRule: string | null;
  nextRunAt: number | null;
  deliverEmail: boolean;
  visibility: 'private';
  createdAt: number;
  updatedAt: number;
  lastRun: ReportRunDTO | null;
}

export interface ReportRunDTO {
  id: string;
  trigger: 'manual' | 'schedule';
  status: 'running' | 'waiting' | 'completed' | 'failed' | 'skipped';
  meetingCount: number;
  versionId: string | null;
  errorCode: string | null;
  errorHint: string | null;
  jobId: string | null;
  createdAt: number;
  completedAt: number | null;
}

export interface ReportViewDTO {
  report: ReportDefinitionDTO;
  runs: ReportRunDTO[];
  latest: { versionId: string; createdAt: number; content: ReportContent } | null;
  job: AiJobDTO | null;
  ai: AiAvailabilityDTO;
  templates: TemplateSummaryDTO[];
}

export interface ReportPreviewDTO {
  meetings: { id: string; title: string; startedAt: number | null; hasNotes: boolean }[];
}
