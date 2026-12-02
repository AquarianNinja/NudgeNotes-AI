import { authed } from '@/server/lib/http';
import { listReminders } from '@/server/services/cs17-personal/reminders';

/** APP07-F024 personal reminders and follow-ups (owner-only). */
export const GET = authed({}, async ({ req, user }) => {
  const includeClosed = req.nextUrl.searchParams.get('all') === '1';
  return {
    items: listReminders(user.id, { includeClosed }).map((r) => ({
      id: r.id,
      noteId: r.note_id,
      kind: r.kind,
      label: r.label,
      remindAt: r.remind_at,
      status: r.status,
      firedAt: r.fired_at,
      noteTitle: r.note_title,
      notePreview: r.note_body.slice(0, 160),
      meetingId: r.meeting_id,
    })),
  };
});
