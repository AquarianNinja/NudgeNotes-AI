import 'server-only';
import { db } from '@/server/db';
import { publish } from '@/server/lib/events';
import { badRequest } from '@/server/lib/http';
import type { Segment, TranscriptContent } from '@/lib/contracts';
import { getMeeting, updateMeeting, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { ensureSpeaker, speakerMap } from '@/server/services/cs02-core/speakers';
import { createVersion, ensureArtifact, findArtifact, getVersion, listVersions, versionContent, type VersionOrigin, type VersionRow } from '@/server/services/cs02-core/versioning';
import { getSegments, insertSegments } from '@/server/services/cs02-core/segments';
import type { Ref } from '@/server/services/cs02-core/lineage';
import { listAssets } from '@/server/services/cs03-storage/media-store';
import { onTranscriptStored } from '@/server/services/cs05-processing/pipeline';
import { channelLabel, listChannels } from '@/server/services/cs06-media/assets';
import { onImportTranscriptStored } from '@/server/services/cs06-media/imports';
import { engineLabel } from '@/client/transcription/engines';
import type { MergedSegment } from './merge';

/**
 * Transcript storage (APP01-F006, APP01-F008, APP01-F020). Every run — live, on-device, cloud engine,
 * import, edit — is a new immutable version of the meeting's single 'transcript' artifact (X-09).
 * Speakers are resolved to stable ids with ensureSpeaker() (APP01-F017.2); lineage points at the audio.
 */
export type TranscriptKind = 'live' | 'post' | 'import' | 'edit';

export interface StoreTranscriptInput {
  meetingId: string;
  ownerId: string;
  engine: string;
  kind: TranscriptKind;
  origin: VersionOrigin;
  language: string;
  durationMs: number;
  /** speakerKey → ensureSpeaker(); edits pass the resolved speakerId instead. */
  segments: (MergedSegment & { speakerId?: string | null })[];
  createdBy: string | null;
  sources?: Ref[];
  label?: string | null;
  notes?: string[];
  /** Optimistic concurrency for edits (no silent overwrites). */
  expectedCurrentVersionId?: string | null;
  parentVersionId?: string | null;
  /** 'stored' → hand off to the text pipeline (default); 'none' → caller handles downstream. */
  handoff?: 'stored' | 'none';
}

/** Default lineage sources: the meeting's canonical audio (or originals when not converted yet). */
export function audioSources(meetingId: string): Ref[] {
  const canon = listAssets(meetingId, ['canonical']);
  const rows = canon.length ? canon : listAssets(meetingId, ['original']);
  return rows.map((a) => ({ kind: 'media_asset' as const, id: a.id }));
}

function channelsFor(meetingId: string, segments: { channelId: string | null }[]) {
  const used = new Set(segments.map((s) => s.channelId).filter(Boolean) as string[]);
  return listChannels(meetingId)
    .map((c, i) => ({ id: c.id, label: channelLabel(c, i) }))
    .filter((c) => used.has(c.id));
}

function nextStatus(m: MeetingRow, kind: TranscriptKind): string | null {
  if (kind === 'edit') return null;
  if (kind === 'live') return ['draft', 'ready'].includes(m.status) ? 'transcript_ready' : null;
  // Re-transcribing a meeting that already has notes keeps its notes status.
  if (['recording', 'generating_notes', 'notes_ready', 'completed'].includes(m.status)) return null;
  // A finished post-meeting/import transcript: the meeting has a transcript now.
  return 'transcript_ready';
}

export function storeTranscript(input: StoreTranscriptInput): VersionRow {
  const m = getMeeting(input.meetingId);
  if (!m) throw badRequest('Meeting not found');
  const channelIds = new Set(listChannels(m.id).map((c) => c.id));
  for (const s of input.segments) {
    if (s.channelId && !channelIds.has(s.channelId)) throw badRequest('Unknown channel for this meeting', { channelId: s.channelId });
  }

  const version = db().tx(() => {
    const speakerIds = new Map<string, string>();
    for (const s of input.segments) {
      if (s.speakerKey && !speakerIds.has(s.speakerKey)) {
        speakerIds.set(s.speakerKey, ensureSpeaker(m.id, s.speakerKey, { channelId: s.channelId }).id);
      }
    }
    const art = ensureArtifact({ meetingId: m.id, ownerId: m.owner_id, kind: 'transcript', title: 'Transcript' });
    const content: TranscriptContent = {
      engine: input.engine,
      language: input.language,
      segmentCount: input.segments.length,
      durationMs: input.durationMs,
      channels: channelsFor(m.id, input.segments),
      kind: input.kind,
      ...(input.notes?.length ? { notes: input.notes } : {}),
    };
    const v = createVersion<TranscriptContent>({
      artifactId: art.id,
      origin: input.origin,
      content,
      createdBy: input.createdBy,
      engine: input.engine,
      label: input.label ?? defaultLabel(input),
      sources: input.sources ?? audioSources(m.id),
      ...(input.expectedCurrentVersionId !== undefined ? { expectedCurrentVersionId: input.expectedCurrentVersionId } : {}),
      ...(input.parentVersionId !== undefined ? { parentVersionId: input.parentVersionId } : {}),
    });
    insertSegments(
      v.id,
      input.segments.map((s) => ({
        segKey: s.segKey,
        channelId: s.channelId,
        speakerId: s.speakerKey ? (speakerIds.get(s.speakerKey) ?? null) : (s.speakerId ?? null),
        startMs: s.startMs,
        endMs: s.endMs,
        text: s.text,
        words: s.words,
        confidence: s.confidence ?? null,
        flags: s.flags,
      })),
    );
    const status = nextStatus(m, input.kind);
    const patch: Parameters<typeof updateMeeting>[1] = {};
    if (status && status !== m.status) patch.status = status;
    if (input.kind !== 'edit') {
      patch.transcription_engine = input.engine.replace(/^live:/, '');
      if (input.language && input.language !== m.language) patch.language = input.language;
      if (!m.duration_ms && input.durationMs > 0) patch.duration_ms = Math.round(input.durationMs);
    }
    if (Object.keys(patch).length) updateMeeting(m.id, patch);
    return v;
  });

  publish(m.owner_id, 'artifact.updated', { meetingId: m.id, kind: 'transcript', versionId: version.id });
  if (input.kind !== 'edit') onImportTranscriptStored(m.id);
  if ((input.handoff ?? 'stored') === 'stored') onTranscriptStored(m.id, version.id);
  return version;
}

function defaultLabel(input: StoreTranscriptInput) {
  if (input.kind === 'edit') return 'Edited';
  if (input.kind === 'import') return `Imported · ${input.engine.replace(/^import:/, '')}`;
  return engineLabel(input.engine);
}

// ───────────────────────── Read side ─────────────────────────
export interface VersionSummary {
  id: string;
  versionNo: number;
  origin: string;
  engine: string | null;
  label: string | null;
  createdAt: number;
  createdBy: string | null;
  parentVersionId: string | null;
  kind: string | null;
  segmentCount: number;
  isCurrent: boolean;
}

export function listTranscriptVersions(meetingId: string): { artifactId: string | null; currentVersionId: string | null; versions: VersionSummary[] } {
  const art = findArtifact(meetingId, 'transcript');
  if (!art) return { artifactId: null, currentVersionId: null, versions: [] };
  const rows = listVersions(art.id);
  const meta = new Map(
    db()
      .all<{ id: string; kind: string | null; n: number | null }>(
        `SELECT id, json_extract(content_json, '$.kind') AS kind, json_extract(content_json, '$.segmentCount') AS n FROM artifact_versions WHERE artifact_id = ?`,
        [art.id],
      )
      .map((r) => [r.id, r]),
  );
  return {
    artifactId: art.id,
    currentVersionId: art.current_version_id,
    versions: rows.map((v) => ({
      id: v.id,
      versionNo: v.version_no,
      origin: v.origin,
      engine: v.engine,
      label: v.label,
      createdAt: v.created_at,
      createdBy: v.created_by,
      parentVersionId: v.parent_version_id,
      kind: meta.get(v.id)?.kind ?? null,
      segmentCount: Number(meta.get(v.id)?.n ?? 0),
      isCurrent: v.id === art.current_version_id,
    })),
  };
}

export function getTranscriptVersion(meetingId: string, versionId: string): { version: VersionRow; content: TranscriptContent | null; segments: Segment[] } | null {
  const art = findArtifact(meetingId, 'transcript');
  const v = getVersion(versionId);
  if (!art || !v || v.artifact_id !== art.id) return null;
  return { version: v, content: versionContent<TranscriptContent>(v), segments: getSegments(v.id) };
}

export function speakersForClient(meetingId: string) {
  const out: Record<string, { label: string; color: number }> = {};
  for (const [id, s] of speakerMap(meetingId, 'owner')) out[id] = s;
  return out;
}
