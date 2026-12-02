import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getOwnedMeeting, parseTags, updateMeeting } from '@/server/services/cs02-core/meetings';
import { listSpeakers } from '@/server/services/cs02-core/speakers';
import { findArtifact } from '@/server/services/cs02-core/versioning';
import { indexDocs } from '@/server/services/cs11-knowledge/index-writer';

type P = { meetingId: string };

export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id, { includeDiscarded: true });
  const transcript = findArtifact(m.id, 'transcript');
  const notes = findArtifact(m.id, 'notes');
  return {
    meeting: {
      id: m.id,
      title: m.title,
      titleSource: m.title_source,
      source: m.source,
      status: m.status,
      processingMode: m.processing_mode,
      localOnly: !!m.local_only,
      language: m.language,
      startedAt: m.started_at,
      endedAt: m.ended_at,
      durationMs: m.duration_ms,
      calendarEventId: m.calendar_event_id,
      templateId: m.template_id,
      transcriptionEngine: m.transcription_engine,
      primaryTranscriptVersionId: m.primary_transcript_version_id,
      publishedNotesVersionId: m.published_notes_version_id,
      tags: parseTags(m),
      project: m.project,
      client: m.client,
      lifecycleState: m.lifecycle_state,
      rowVersion: m.row_version,
    },
    speakers: listSpeakers(m.id).map((s) => ({ id: s.id, label: s.display_label, autoLabel: s.auto_label, color: s.color_index, source: s.label_source, ownerOnly: s.label_visibility === 'owner_only' })),
    artifacts: {
      transcript: transcript ? { id: transcript.id, currentVersionId: transcript.current_version_id } : null,
      notes: notes ? { id: notes.id, currentVersionId: notes.current_version_id, publishedVersionId: notes.published_version_id } : null,
    },
  };
});

const Patch = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  project: z.string().trim().max(80).nullable().optional(),
  client: z.string().trim().max(80).nullable().optional(),
  rowVersion: z.number().int().optional(),
});

export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const updated = updateMeeting(
    m.id,
    {
      ...(body.title !== undefined ? { title: body.title, title_source: 'user' as const } : {}),
      ...(body.tags !== undefined ? { tags_json: JSON.stringify(body.tags) } : {}),
      ...(body.project !== undefined ? { project: body.project } : {}),
      ...(body.client !== undefined ? { client: body.client } : {}),
    },
    body.rowVersion,
  );
  if (body.title !== undefined) indexDocs([{ kind: 'meeting_title', id: m.id, meetingId: m.id, ownerId: user.id, title: updated.title, body: updated.title }]);
  return { ok: true, rowVersion: updated.row_version };
});
