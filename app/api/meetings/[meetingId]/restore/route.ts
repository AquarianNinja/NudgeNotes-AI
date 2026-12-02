import { authed } from '@/server/lib/http';
import { restoreMeeting } from '@/server/services/cs16-lifecycle/deletion';

type P = { meetingId: string };

/** POST /api/meetings/[meetingId]/restore — back from Recently Discarded, PRIVATE (APP01-F060.2). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => {
  const r = restoreMeeting(user.id, params.meetingId);
  return { ok: true, state: r.state, private: true };
});
