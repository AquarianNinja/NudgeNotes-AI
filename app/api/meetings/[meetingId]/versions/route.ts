import { z } from 'zod';
import { authed, notFound } from '@/server/lib/http';
import { db } from '@/server/db';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getArtifact, listVersions, restoreVersion } from '@/server/services/cs02-core/versioning';
import { publish } from '@/server/lib/events';

type P = { meetingId: string };

/** Version history for every artifact of a meeting (X-09, APP01-F008, APP07-F043). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const artifacts = db().all<{ id: string; kind: string; title: string | null; current_version_id: string | null; published_version_id: string | null }>(
    'SELECT id, kind, title, current_version_id, published_version_id FROM artifacts WHERE meeting_id = ? AND deleted_at IS NULL ORDER BY kind, created_at',
    [m.id],
  );
  return {
    artifacts: artifacts.map((a) => ({
      id: a.id,
      kind: a.kind,
      title: a.title,
      currentVersionId: a.current_version_id,
      publishedVersionId: a.published_version_id,
      versions: listVersions(a.id).map((v) => ({
        id: v.id,
        versionNo: v.version_no,
        origin: v.origin,
        engine: v.engine,
        label: v.label,
        isDraft: !!v.is_draft,
        createdAt: v.created_at,
        createdBy: v.created_by === user.id ? 'you' : v.created_by ? 'someone' : 'system',
      })),
    })),
  };
});

/** Restore = a new version copying an old one; history is never rewritten. */
export const POST = authed<{ artifactId: string; versionId: string }, P>(
  { body: z.object({ artifactId: z.string(), versionId: z.string() }) },
  async ({ user, params, body }) => {
    const m = getOwnedMeeting(params.meetingId, user.id);
    const art = getArtifact(body.artifactId);
    if (!art || art.meeting_id !== m.id) throw notFound('Artifact not found');
    if (art.kind === 'transcript') {
      // Transcript versions carry their segments in a separate table; copy them too.
      const { copySegments } = await import('@/server/services/cs02-core/segments');
      const v = restoreVersion(art.id, body.versionId, user.id);
      copySegments(body.versionId, v.id);
      publish(user.id, 'artifact.updated', { meetingId: m.id, artifactId: art.id, kind: art.kind });
      return { versionId: v.id };
    }
    const v = restoreVersion(art.id, body.versionId, user.id);
    publish(user.id, 'artifact.updated', { meetingId: m.id, artifactId: art.id, kind: art.kind });
    return { versionId: v.id };
  },
);
