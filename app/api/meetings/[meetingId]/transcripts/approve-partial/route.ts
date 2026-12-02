import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { approvePartial } from '@/server/services/cs06-media/imports';

type P = { meetingId: string };

/** APP02-F033: a partial transcript (gaps labelled) is stored only after the owner approves it. */
export const POST = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  return approvePartial(m.id, user.id);
});
