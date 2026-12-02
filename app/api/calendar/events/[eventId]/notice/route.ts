import { authed } from '@/server/lib/http';
import { addInviteNotice, INVITE_NOTICE } from '@/server/services/cs13-calendar/invite-notice';

/** APP07-F052: add the recording notice to one organiser-owned meeting (explicit action). */
export const POST = authed<undefined, { eventId: string }>({}, async ({ user, params }) => {
  const ev = await addInviteNotice(user.id, params.eventId);
  return { ok: true, noticeAddedAt: ev.notice_added_at, wording: INVITE_NOTICE };
});
