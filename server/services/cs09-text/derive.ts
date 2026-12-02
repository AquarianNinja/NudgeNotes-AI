import 'server-only';
import { db } from '@/server/db';
import { conflict, notFound } from '@/server/lib/http';
import { publish } from '@/server/lib/events';
import { getMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments, insertSegments } from '@/server/services/cs02-core/segments';
import { createVersion, findArtifact, getVersion, versionContent, type VersionOrigin, type VersionRow } from '@/server/services/cs02-core/versioning';
import type { Segment, TranscriptContent } from '@/lib/contracts';

/**
 * Derive a new immutable transcript version from an existing one (X-09) with lineage (X-13).
 * Used by speaker edits (CS-08: line rename, merge, split, on-device diarization) and the text
 * pipeline (CS-09: replacements, clean-up, undo). Originals are never modified.
 */
export interface DeriveInput {
  meetingId: string;
  actorId: string | null;
  fromVersionId: string;
  origin: VersionOrigin;
  label: string;
  kind: TranscriptContent['kind'];
  derivation?: TranscriptContent['derivation'];
  notes?: string[];
  transform: (s: Segment) => Segment | null;
  /** User edits: fail with a conflict if the transcript changed since the user loaded it. */
  expectCurrent?: boolean;
  /** Make the new version the artifact's current version (default true). Pipeline runs on a superseded input pass false. */
  makeCurrent?: boolean;
  /** Point meeting.primary_transcript_version_id at the new version when it pointed at the source. */
  followPrimary?: boolean;
}

export function transcriptArtifactFor(meetingId: string) {
  const art = findArtifact(meetingId, 'transcript');
  if (!art) throw notFound('This meeting has no transcript yet');
  return art;
}

/** The transcript version users see and edit: the artifact's current version. */
export function currentTranscriptVersionId(meetingId: string): string | null {
  return findArtifact(meetingId, 'transcript')?.current_version_id ?? null;
}

export function deriveTranscriptVersion(input: DeriveInput): VersionRow {
  const art = transcriptArtifactFor(input.meetingId);
  const base = getVersion(input.fromVersionId);
  if (!base || base.artifact_id !== art.id) throw notFound('Transcript version not found');
  if (input.expectCurrent && art.current_version_id !== base.id) {
    throw conflict('The transcript changed elsewhere. Reload to see the latest before editing.', { currentVersionId: art.current_version_id });
  }
  const content = versionContent<TranscriptContent>(base) ?? { engine: base.engine ?? 'unknown', language: 'en', segmentCount: 0, durationMs: 0, channels: [], kind: 'post' };
  const segs: Omit<Segment, 'id'>[] = [];
  for (const s of getSegments(base.id)) {
    const t = input.transform(s);
    if (!t) continue;
    const { id: _id, ...rest } = t;
    void _id;
    segs.push(rest);
  }
  const v = db().tx(() => {
    const created = createVersion<TranscriptContent>({
      artifactId: art.id,
      origin: input.origin,
      content: {
        ...content,
        kind: input.kind,
        segmentCount: segs.length,
        derivation: input.derivation,
        notes: input.notes ?? content.notes,
      },
      createdBy: input.actorId,
      engine: base.engine,
      label: input.label,
      parentVersionId: base.id,
      expectedCurrentVersionId: input.expectCurrent ? base.id : undefined,
      sources: [{ kind: 'artifact_version', id: base.id }],
      makeCurrent: input.makeCurrent ?? true,
    });
    insertSegments(created.id, segs);
    return created;
  });
  const m = getMeeting(input.meetingId);
  if (m && input.followPrimary && (m.primary_transcript_version_id === base.id || !m.primary_transcript_version_id)) {
    updateMeeting(m.id, { primary_transcript_version_id: v.id });
  }
  if (m) publish(m.owner_id, 'artifact.updated', { meetingId: m.id, artifactId: art.id, kind: 'transcript', versionId: v.id });
  return v;
}
