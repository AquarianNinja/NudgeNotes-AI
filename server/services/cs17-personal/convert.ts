import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest } from '@/server/lib/http';
import { link } from '@/server/services/cs02-core/lineage';
import { getOwnedNote } from './notes';

/**
 * APP07-F024: convert a private note into an individual action (Action Center, APP01-F052).
 * The action is personal: owner = the note owner, category 'Assigned Actions', status from the
 * action machine's initial state (`needs_review`, X-05).
 *
 * Privacy: `meeting_id` is deliberately left NULL even for meeting-linked notes, so the action can
 * never surface in the meeting's shared Actions part, team actions or exports (APP07-F024 "never
 * auto-included"). The link back to the note (and its meeting/timestamp) lives in the evidence and
 * the lineage graph (X-13), both owner-only.
 */
export const PERSONAL_ACTION_CATEGORY = 'Assigned Actions';

export interface NoteEvidence {
  /** Empty: a personal note is not a transcript segment. Kept for the Evidence contract shape. */
  segKey: string;
  startMs: number;
  endMs: number;
  speakerId: null;
  source: 'personal_note';
  noteId: string;
  meetingId: string | null;
  tMs: number | null;
}

export function convertToAction(input: { ownerId: string; noteId: string; title?: string | null; dueAt?: number | null; dueText?: string | null }) {
  const note = getOwnedNote(input.noteId, input.ownerId);
  const title = (input.title?.trim() || note.title?.trim() || firstLine(note.body)).slice(0, 200);
  if (!title) throw badRequest('Give the action a title.');
  if (input.dueAt != null && (!Number.isFinite(input.dueAt) || input.dueAt < 0)) throw badRequest('Invalid due date.');
  const owner = db().get<{ display_name: string }>('SELECT display_name FROM users WHERE id = ?', [input.ownerId]);
  const evidence: NoteEvidence[] = [
    { segKey: '', startMs: note.t_ms ?? 0, endMs: note.t_ms ?? 0, speakerId: null, source: 'personal_note', noteId: note.id, meetingId: note.meeting_id, tMs: note.t_ms },
  ];
  const id = newId();
  const now = Date.now();
  db().tx(() => {
    db().run(
      `INSERT INTO action_items (id, owner_id, meeting_id, category, title, detail, owner_speaker_id, owner_display, due_text, due_at, status, evidence_json, created_at, updated_at)
       VALUES (?, ?, NULL, ?, ?, ?, NULL, ?, ?, ?, 'needs_review', ?, ?, ?)`,
      [
        id,
        input.ownerId,
        PERSONAL_ACTION_CATEGORY,
        title,
        note.body.slice(0, 4000) || null,
        owner?.display_name ?? null,
        input.dueText?.trim().slice(0, 80) || null,
        input.dueAt ?? null,
        JSON.stringify(evidence),
        now,
        now,
      ],
    );
    link({ kind: 'personal_note', id: note.id }, { kind: 'action_item', id }, 'derived_from');
  });
  return { actionId: id, title };
}

function firstLine(text: string) {
  return (text.split('\n').find((l) => l.trim()) ?? '').trim();
}
