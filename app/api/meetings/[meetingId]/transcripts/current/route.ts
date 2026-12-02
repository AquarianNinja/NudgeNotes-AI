import { z } from 'zod';
import { authed, notFound } from '@/server/lib/http';
import { publish } from '@/server/lib/events';
import { getOwnedMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { findArtifact, getVersion, setCurrent } from '@/server/services/cs02-core/versioning';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';

type P = { meetingId: string };
const Body = z.object({ versionId: z.string().min(1).max(64) });

/**
 * "Use this version" (APP01-F008): makes an existing version the meeting's working transcript and re-indexes
 * search. Notes are not regenerated automatically (which version feeds the summary is open: OQ-05 / OQ-14).
 */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const art = findArtifact(m.id, 'transcript');
  const v = getVersion(body.versionId);
  if (!art || !v || v.artifact_id !== art.id) throw notFound('Transcript version not found');
  setCurrent(art.id, v.id);
  updateMeeting(m.id, { primary_transcript_version_id: v.id });
  enqueue({ kind: JOB_KINDS.indexMeeting, userId: user.id, meetingId: m.id, lane: 'maintenance', payload: { meetingId: m.id }, idempotencyKey: `index:${v.id}:current` });
  publish(user.id, 'artifact.updated', { meetingId: m.id, kind: 'transcript', versionId: v.id });
  return { ok: true, currentVersionId: v.id };
});
