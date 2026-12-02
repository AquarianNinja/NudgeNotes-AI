import { authed } from '@/server/lib/http';
import { db } from '@/server/db';
import { getSegments } from '@/server/services/cs02-core/segments';

/** Sample lines from your most recent transcript for the rule live preview (owner's own content only). */
export const GET = authed({}, async ({ user }) => {
  const row = db().get<{ id: string; title: string; version_id: string | null }>(
    `SELECT m.id, m.title, a.current_version_id AS version_id FROM meetings m JOIN artifacts a ON a.meeting_id = m.id AND a.kind = 'transcript' AND a.deleted_at IS NULL
      WHERE m.owner_id = ? AND m.lifecycle_state = 'active' AND a.current_version_id IS NOT NULL ORDER BY m.started_at DESC LIMIT 1`,
    [user.id],
  );
  if (!row?.version_id) return { meetingId: null, title: null, text: '' };
  const text = getSegments(row.version_id)
    .slice(0, 40)
    .map((s) => s.text)
    .join('\n')
    .slice(0, 4000);
  return { meetingId: row.id, title: row.title, text };
});
