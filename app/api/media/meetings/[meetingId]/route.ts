import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { mediaSummary } from '@/server/services/cs06-media/summary';

type P = { meetingId: string };

/** Audio tab data: channels, audio assets (original kept, enhanced labelled), enhancement state, transcription plan. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  return { meetingId: m.id, localOnly: !!m.local_only, ...mediaSummary(m.id) };
});
