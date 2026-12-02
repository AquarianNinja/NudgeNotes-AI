import { ApiError, authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { listAssets } from '@/server/services/cs03-storage/media-store';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { ASSESS_JOB } from '@/server/services/cs06-media/enhance';

type P = { meetingId: string };

/** APP09-F001 Audio Health Assessment on demand (recordings that did not come through the import pipeline). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  if (!listAssets(m.id, ['canonical']).length) throw new ApiError(409, 'no_audio', 'There is no converted audio for this meeting yet.');
  const job = enqueue({ kind: ASSESS_JOB, userId: user.id, meetingId: m.id, lane: 'media', payload: { meetingId: m.id }, idempotencyKey: `assess:${m.id}:${Math.floor(Date.now() / 10_000)}` });
  return { jobId: job.id };
});
