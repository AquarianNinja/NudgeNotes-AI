import { authed, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { absolutePath } from '@/server/services/cs03-storage/media-store';
import { studioAudioAsset } from '@/server/services/cs14-consent-privacy/redaction/studio';
import { rangeResponse } from '@/server/services/cs16-lifecycle/http-files';

type P = { meetingId: string };

/** GET — owner-only audio stream (byte ranges) for refining redaction ranges (APP05-F003 stage 2). */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  getOwnedMeeting(params.meetingId, user.id);
  const a = studioAudioAsset(params.meetingId);
  if (!a) throw notFound('This meeting has no audio');
  return rangeResponse(req, absolutePath(a.path), a.mime);
});
