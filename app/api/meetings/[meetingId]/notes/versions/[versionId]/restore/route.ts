import { authed } from '@/server/lib/http';
import { findArtifact } from '@/server/services/cs02-core/versioning';
import { restoreNotesVersion, toMeta } from '@/server/services/cs10-ai/notes';

type P = { meetingId: string; versionId: string };

/** Restore = a new draft copying an old version (history is never rewritten). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => {
  const v = restoreNotesVersion(user.id, params.meetingId, params.versionId);
  return { version: toMeta(v, findArtifact(params.meetingId, 'notes')!, user.id) };
});
