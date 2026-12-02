'use client';

import type { PersonalNoteDto, PersonalNoteKind } from '@/server/services/cs17-personal/notes';

/** Office Diary (CS-17) client types and query keys. Keys sit under ['diary'] — diary data is never under ['meeting'] caches shared with sharing views. */
export type Thought = PersonalNoteDto;
export type { PersonalNoteKind };

export const diaryKeys = {
  thoughts: (filters: Record<string, string> = {}) => ['diary', 'thoughts', filters] as const,
  meetingThoughts: (meetingId: string) => ['diary', 'thoughts', { meetingId }] as const,
  search: (q: string) => ['diary', 'search', q] as const,
  reminders: ['diary', 'reminders'] as const,
  other: ['diary', 'other'] as const,
};

export interface ThoughtsResponse {
  items: Thought[];
  categories: { name: string; count: number }[];
}

export interface Reminder {
  id: string;
  noteId: string;
  kind: 'reminder' | 'follow_up';
  label: string | null;
  remindAt: number;
  status: 'scheduled' | 'fired' | 'done' | 'cancelled';
  firedAt: number | null;
  noteTitle: string | null;
  notePreview: string;
  meetingId: string | null;
}

export const KIND_LABELS: Record<PersonalNoteKind, { title: string; description: string }> = {
  my_thought: { title: 'My Thoughts', description: 'Your private notes.' },
  personal_summary: { title: 'Private Personal Summaries', description: 'AI summaries generated only for you. They are never shared.' },
  recipient_note: { title: 'Recipient notes', description: 'Private notes you wrote on meetings shared with you.' },
  action_note: { title: 'Action notes', description: 'Private notes you added to Action Center items.' },
  mindnote_annotation: { title: 'MindNote annotations', description: 'Private annotations on MindNote nodes.' },
  pin_note: { title: 'Pin notes', description: 'Notes attached to your MindNote pins.' },
};

export const SOURCE_LABELS: Record<Thought['source'], string> = { typed: 'Typed', dictated: 'Dictated', ai: 'AI' };

/** Transcript deep link for a timestamp (ms) — the transcript tab reads `?t=`. */
export function transcriptHref(meetingId: string, tMs: number | null) {
  return `/meetings/${meetingId}/transcript${tMs != null ? `?t=${tMs}` : ''}`;
}

/** Parse "m:ss" or "h:mm:ss" into ms; null for empty, NaN for invalid. */
export function parseClock(input: string): number | null {
  const t = input.trim();
  if (!t) return null;
  if (!/^\d{1,3}(:\d{1,2}){0,2}$/.test(t)) return NaN;
  const parts = t.split(':').map(Number);
  if (parts.slice(1).some((p) => p > 59)) return NaN;
  const secs = parts.reduce((acc, p) => acc * 60 + p, 0);
  return secs * 1000;
}
