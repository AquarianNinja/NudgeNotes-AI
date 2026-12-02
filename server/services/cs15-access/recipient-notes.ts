import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, notFound } from '@/server/lib/http';

/**
 * APP07-F035.1 recipient notes: a recipient writes private notes in their OWN personal-notes store
 * (X-07 kind 'recipient_note') linked to the shared meeting. Never visible to the owner or other
 * recipients, never shared through any path, removed once revocation is confirmed online.
 * Callers must have checked current access with the policy engine first.
 */
export interface RecipientNote {
  id: string;
  body: string;
  tMs: number | null;
  createdAt: number;
  updatedAt: number;
}

const MAX_BODY = 20_000;

interface Row {
  id: string;
  body: string;
  t_ms: number | null;
  created_at: number;
  updated_at: number;
}

const toNote = (r: Row): RecipientNote => ({ id: r.id, body: r.body, tMs: r.t_ms, createdAt: r.created_at, updatedAt: r.updated_at });

export function listRecipientNotes(userId: string, meetingId: string): RecipientNote[] {
  return db()
    .all<Row>(
      "SELECT id, body, t_ms, created_at, updated_at FROM personal_notes WHERE owner_id = ? AND meeting_id = ? AND kind = 'recipient_note' AND deleted_at IS NULL ORDER BY created_at",
      [userId, meetingId],
    )
    .map(toNote);
}

function clean(body: string) {
  const b = body.replace(/\r\n/g, '\n').trim();
  if (!b) throw badRequest('Write something first.');
  if (b.length > MAX_BODY) throw badRequest('That note is too long.');
  return b;
}

export function createRecipientNote(userId: string, meetingId: string, input: { body: string; tMs?: number | null }): RecipientNote {
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO personal_notes (id, owner_id, kind, meeting_id, linked_kind, linked_id, t_ms, body, source, created_at, updated_at)
     VALUES (?, ?, 'recipient_note', ?, 'shared_meeting', ?, ?, ?, 'typed', ?, ?)`,
    [id, userId, meetingId, meetingId, input.tMs ?? null, clean(input.body), now, now],
  );
  return toNote(db().get<Row>('SELECT id, body, t_ms, created_at, updated_at FROM personal_notes WHERE id = ?', [id])!);
}

function ownNote(userId: string, meetingId: string, noteId: string) {
  const r = db().get<Row>(
    "SELECT id, body, t_ms, created_at, updated_at FROM personal_notes WHERE id = ? AND owner_id = ? AND meeting_id = ? AND kind = 'recipient_note' AND deleted_at IS NULL",
    [noteId, userId, meetingId],
  );
  if (!r) throw notFound('Note not found');
  return r;
}

export function updateRecipientNote(userId: string, meetingId: string, noteId: string, body: string): RecipientNote {
  ownNote(userId, meetingId, noteId);
  db().run('UPDATE personal_notes SET body = ?, updated_at = ? WHERE id = ?', [clean(body), Date.now(), noteId]);
  return toNote(ownNote(userId, meetingId, noteId));
}

export function deleteRecipientNote(userId: string, meetingId: string, noteId: string) {
  ownNote(userId, meetingId, noteId);
  const now = Date.now();
  db().run("UPDATE personal_notes SET body = '', title = NULL, deleted_at = ?, updated_at = ? WHERE id = ?", [now, now, noteId]);
}
