import { authed } from '@/server/lib/http';
import { db } from '@/server/db';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { hasOwnerOnlyLabels, transcriptVersions } from '@/server/services/cs16-lifecycle/content';
import { audioSources } from '@/server/services/cs16-lifecycle/formats/audio';
import { ffmpegAvailable } from '@/server/services/cs16-lifecycle/ffmpeg';
import { AUDIO_EXPORT_FORMATS, DOCUMENT_FORMATS, ExportRequest, exportMeeting, getExportPrefs, NOTES_FORMATS, TRANSCRIPT_FORMATS } from '@/server/services/cs16-lifecycle/export-service';
import { bufferResponse, fileResponse } from '@/server/services/cs16-lifecycle/http-files';

type P = { meetingId: string };

/** GET — what this meeting can be exported as (honest availability), plus saved preferences. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const audio = audioSources(m.id);
  const versions = transcriptVersions(m.id);
  const notes = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM artifacts WHERE meeting_id = ? AND kind = 'notes' AND current_version_id IS NOT NULL", [m.id])?.n ?? 0;
  const bookmarks = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM anchors WHERE meeting_id = ? AND type = 'bookmark'", [m.id])?.n ?? 0;
  const thoughts = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM personal_notes WHERE meeting_id = ? AND kind = 'my_thought' AND deleted_at IS NULL", [m.id])?.n ?? 0;
  return {
    meeting: { id: m.id, title: m.title, startedAt: m.started_at },
    formats: { audio: AUDIO_EXPORT_FORMATS, transcript: TRANSCRIPT_FORMATS, notes: NOTES_FORMATS, document: DOCUMENT_FORMATS },
    availability: {
      audio: audio.canonical.length + audio.original.length + audio.enhanced.length > 0,
      audioChannels: Math.max(audio.canonical.length, audio.original.length),
      converter: ffmpegAvailable(),
      transcript: versions.length > 0,
      notes: notes > 0,
    },
    transcriptVersions: versions.map((v) => ({ id: v.id, number: v.version_no, origin: v.origin, label: v.label, createdAt: v.created_at })),
    contactNames: { ownerOnlyLabels: hasOwnerOnlyLabels(m.id), default: getSettings(user.id).contactNameExportDefault },
    bookmarks,
    thoughts,
    prefs: getExportPrefs(user.id),
    free: true, // APP02-F024: export is free on every plan.
  };
});

/** POST — produce one file (or the complete package ZIP) and stream it. */
export const POST = authed<ExportRequest, P>({ body: ExportRequest }, async ({ user, params, body }) => {
  const r = await exportMeeting(user.id, params.meetingId, body);
  return r.type === 'buffer' ? bufferResponse(r.buffer, r.mime, r.filename) : fileResponse(r);
});
