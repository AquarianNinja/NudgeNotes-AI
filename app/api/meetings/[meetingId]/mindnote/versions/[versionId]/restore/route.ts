import { authed } from '@/server/lib/http';
import { findArtifact } from '@/server/services/cs02-core/versioning';
import { restoreMindNoteVersion } from '@/server/services/cs10-ai/mindnote';
import { toMeta } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string; versionId: string };

export const POST = authed<undefined, P>({}, async ({ user, params }) => {
  const v = restoreMindNoteVersion(user.id, params.meetingId, params.versionId);
  return { version: toMeta(v, findArtifact(params.meetingId, 'mindnote')!, user.id) };
});
