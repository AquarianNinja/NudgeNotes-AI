/**
 * Search vocabulary shared by the server (CS-11) and the search UI. Pure data — no React, no server code.
 * APP07-F047 / APP02-F020.
 */

/** APP02-F020 source filter values. 'browser' is an additive web-only source (GR-01 conflict flagged in open questions). */
export const SEARCH_SOURCES = [
  { value: 'phone', label: 'Phone' },
  { value: 'desktop', label: 'Desktop' },
  { value: 'browser', label: 'Browser' },
  { value: 'bot', label: 'Bot' },
  { value: 'watch', label: 'Watch' },
  { value: 'imported', label: 'Imported file' },
  { value: 'migrated', label: 'Migrated' },
  { value: 'shared', label: 'Shared with me' },
] as const;
export type SearchSource = (typeof SEARCH_SOURCES)[number]['value'];

/** Content types users can narrow to. Maps to index doc kinds. */
export const SEARCH_KINDS = [
  { value: 'titles', label: 'Titles', docKinds: ['meeting_title'] },
  { value: 'transcript', label: 'Transcript', docKinds: ['segment'] },
  { value: 'notes', label: 'Notes & summary', docKinds: ['notes'] },
  { value: 'actions', label: 'Actions', docKinds: ['action'] },
  { value: 'passages', label: 'Saved passages', docKinds: ['saved_passage'] },
  { value: 'photos', label: 'Photo text', docKinds: ['photo_ocr'] },
  { value: 'mindnote', label: 'MindNote', docKinds: ['mindnote'] },
] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number]['value'];

export const DOC_KIND_LABEL: Record<string, string> = {
  meeting_title: 'Title',
  segment: 'Transcript',
  notes: 'Notes',
  action: 'Action',
  saved_passage: 'Saved passage',
  photo_ocr: 'Photo text',
  mindnote: 'MindNote',
};

export type MatchMode = 'approximate' | 'exact';

/** Snippet parts; `hit` marks matched terms (rendered as <mark>, never as HTML). */
export type SnippetPart = { text: string; hit: boolean };

export interface SearchHit {
  docKind: string;
  docId: string;
  meetingId: string | null;
  tMs: number | null;
  endMs: number | null;
  label: string | null;
  speaker: string | null;
  snippet: SnippetPart[];
  score: number;
}

export interface SearchGroup {
  meetingId: string | null;
  meetingTitle: string;
  at: number | null;
  source: string | null;
  shared: boolean;
  href: string;
  hits: SearchHit[];
  moreInMeeting: number;
}

export interface SearchResponse {
  query: string;
  mode: MatchMode;
  groups: SearchGroup[];
  totalHits: number;
  truncated: boolean;
  /** Meetings whose index is being refreshed right now (honest "results may lag" state). */
  updating: number;
  sharedChecked: boolean;
}

/** Jump-to-audio link (APP07-F047). */
export function jumpHref(meetingId: string, tMs: number | null | undefined) {
  return tMs == null ? `/meetings/${meetingId}/transcript` : `/meetings/${meetingId}/transcript?t=${Math.max(0, Math.round(tMs))}`;
}
