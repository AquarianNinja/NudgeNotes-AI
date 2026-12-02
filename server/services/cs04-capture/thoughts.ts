import 'server-only';
import { db } from '@/server/db';
import { createThought, listThoughts, type PersonalNoteRow } from '@/server/services/cs17-personal/notes';
import { findClientOp, saveClientOp } from './client-ops';
import { getOwnedSession } from './sessions';

/**
 * In-recorder My Thoughts box: timestamped private notes written to the one personal-notes store
 * (X-07, kind `my_thought`, owner-only index). The Office Diary module (CS-17) owns the diary UI.
 */
export interface ThoughtDto {
  id: string;
  meetingId: string | null;
  tMs: number | null;
  body: string;
  createdAt: number;
}

const toDto = (r: PersonalNoteRow): ThoughtDto => ({ id: r.id, meetingId: r.meeting_id, tMs: r.t_ms, body: r.body, createdAt: r.created_at });

export function addSessionThought(input: { userId: string; sessionId: string; body: string; tMs?: number | null; clientId?: string | null }): ThoughtDto {
  const s = getOwnedSession(input.sessionId, input.userId);
  const prior = findClientOp(input.userId, input.clientId, 'thought');
  if (prior) {
    const row = db().get<PersonalNoteRow>('SELECT * FROM personal_notes WHERE id = ? AND owner_id = ?', [prior, input.userId]);
    if (row) return toDto(row);
  }
  const note = createThought({
    ownerId: input.userId,
    body: input.body,
    meetingId: s.meeting_id,
    tMs: input.tMs == null ? null : Math.max(0, Math.round(input.tMs)),
    source: 'typed',
  });
  saveClientOp(input.userId, input.clientId, 'thought', note.id);
  return toDto(note);
}

export function listSessionThoughts(userId: string, sessionId: string): ThoughtDto[] {
  const s = getOwnedSession(sessionId, userId);
  return listThoughts(userId, { meetingId: s.meeting_id, limit: 200 })
    .map(toDto)
    .sort((a, b) => (a.tMs ?? 0) - (b.tMs ?? 0) || a.createdAt - b.createdAt);
}
