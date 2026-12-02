import 'server-only';
import { db } from '@/server/db';
import { isSharePart } from './config';
import type { ShareDraft } from './types';

/**
 * Share preferences prepared while a meeting is still processing (APP07-F033.2), and parts deferred because
 * they were not ready at confirmation (OQ-46 placeholder: owner re-confirms). Drafts are never sent.
 */
export function getDraft(meetingId: string, ownerId: string): { reason: 'prepared' | 'deferred'; data: ShareDraft; updatedAt: number } | null {
  const row = db().get<{ reason: 'prepared' | 'deferred'; data_json: string; updated_at: number }>(
    'SELECT reason, data_json, updated_at FROM share_drafts WHERE meeting_id = ? AND owner_id = ?',
    [meetingId, ownerId],
  );
  if (!row) return null;
  try {
    const data = JSON.parse(row.data_json) as ShareDraft;
    data.parts = (data.parts ?? []).filter(isSharePart);
    data.recipients = (data.recipients ?? []).map((r) => ({ email: String(r.email), ...(r.parts ? { parts: r.parts.filter(isSharePart) } : {}) }));
    return { reason: row.reason, data, updatedAt: row.updated_at };
  } catch {
    return null;
  }
}

export function saveDraft(meetingId: string, ownerId: string, reason: 'prepared' | 'deferred', data: ShareDraft) {
  db().run(
    `INSERT INTO share_drafts (meeting_id, owner_id, reason, data_json, updated_at) VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(meeting_id) DO UPDATE SET reason = excluded.reason, data_json = excluded.data_json, updated_at = excluded.updated_at
     WHERE share_drafts.owner_id = excluded.owner_id`,
    [meetingId, ownerId, reason, JSON.stringify(data), Date.now()],
  );
}

export function clearDraft(meetingId: string, ownerId: string) {
  db().run('DELETE FROM share_drafts WHERE meeting_id = ? AND owner_id = ?', [meetingId, ownerId]);
}
