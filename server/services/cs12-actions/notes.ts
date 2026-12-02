import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { link } from '@/server/services/cs02-core/lineage';
import { getOwnedActionRow, recordActionEvent } from './actions';

/**
 * Personal notes on an action (X-07 one personal-notes store, kind `action_note`). Owner-only,
 * never shared, never exported with recipient views, not part of My Thoughts search.
 */
interface NoteRow {
  id: string;
  body: string;
  updated_at: number;
}

export function getActionNote(userId: string, actionId: string) {
  getOwnedActionRow(userId, actionId);
  const r = db().get<NoteRow>(
    "SELECT id, body, updated_at FROM personal_notes WHERE owner_id = ? AND kind = 'action_note' AND linked_kind = 'action_item' AND linked_id = ? AND deleted_at IS NULL ORDER BY updated_at DESC LIMIT 1",
    [userId, actionId],
  );
  return r ? { id: r.id, body: r.body, updatedAt: r.updated_at } : null;
}

export function saveActionNote(userId: string, actionId: string, body: string) {
  const row = getOwnedActionRow(userId, actionId);
  const text = body.slice(0, 10_000);
  const existing = getActionNote(userId, actionId);
  const now = Date.now();
  if (!text.trim()) {
    if (existing) db().run('UPDATE personal_notes SET deleted_at = ?, updated_at = ? WHERE id = ? AND owner_id = ?', [now, now, existing.id, userId]);
    return null;
  }
  if (existing) {
    db().run('UPDATE personal_notes SET body = ?, updated_at = ? WHERE id = ? AND owner_id = ?', [text, now, existing.id, userId]);
  } else {
    const id = newId();
    db().run(
      `INSERT INTO personal_notes (id, owner_id, kind, meeting_id, linked_kind, linked_id, body, source, created_at, updated_at)
       VALUES (?, ?, 'action_note', ?, 'action_item', ?, ?, 'typed', ?, ?)`,
      [id, userId, row.meeting_id, actionId, text, now, now],
    );
    link({ kind: 'action_item', id: actionId }, { kind: 'personal_note', id }, 'contains');
  }
  recordActionEvent(actionId, userId, userId, 'note_saved');
  return getActionNote(userId, actionId);
}
