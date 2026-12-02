import { cliRoute } from '@/server/services/cs19-integrations/cli';
import { getOwnedMeeting, parseTags } from '@/server/services/cs02-core/meetings';
import { currentVersion } from '@/server/services/cs02-core/versioning';

/** APP01-F076 `nudge meetings show <id>`. */
export const GET = cliRoute<{ meetingId: string }>('meetings:read', async ({ params, auth }) => {
  const m = getOwnedMeeting(params.meetingId, auth.user.id);
  return {
    meeting: {
      id: m.id,
      title: m.title,
      source: m.source,
      status: m.status,
      language: m.language,
      startedAt: m.started_at,
      endedAt: m.ended_at,
      durationMs: m.duration_ms,
      tags: parseTags(m),
      project: m.project,
      client: m.client,
      hasTranscript: !!m.primary_transcript_version_id || !!currentVersion(m.id, 'transcript'),
      hasNotes: !!currentVersion(m.id, 'notes'),
    },
  };
});
