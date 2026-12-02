import { authed, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getTranscriptVersion, speakersForClient } from '@/server/services/cs07-transcription/store';

type P = { meetingId: string; versionId: string };

/** One transcript version with its segments (versions are immutable, so this is safe to cache client-side). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const v = getTranscriptVersion(m.id, params.versionId);
  if (!v) throw notFound('Transcript version not found');
  return {
    version: {
      id: v.version.id,
      versionNo: v.version.version_no,
      origin: v.version.origin,
      engine: v.version.engine,
      label: v.version.label,
      parentVersionId: v.version.parent_version_id,
      createdAt: v.version.created_at,
    },
    content: v.content,
    segments: v.segments,
    speakers: speakersForClient(m.id),
  };
});
