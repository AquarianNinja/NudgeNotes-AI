import 'server-only';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { conflict, notFound } from '@/server/lib/http';
import { link, type Ref } from './lineage';

/**
 * One Artifact Versioning service for every artifact kind (X-09):
 * transcripts (APP01-F008 versions per engine/edit), notes (APP07-F043 non-destructive),
 * MindNotes, templates, audio, personal summaries, reports.
 * Versions are immutable rows. Writers pass the version they edited from — mismatches raise a
 * conflict instead of silently overwriting (APP01-F067 / APP01-F067.1 library sync safeguards, APP07-F043).
 */
export type ArtifactKind =
  | 'transcript'
  | 'notes'
  | 'personal_summary'
  | 'mindnote'
  | 'infographic'
  | 'scorecard'
  | 'report'
  | 'title_suggestions'
  | 'ocr'
  | 'draft'
  | 'audio_report';

export type VersionOrigin =
  | 'live'
  | 'engine'
  | 'edit'
  | 'generate'
  | 'regenerate'
  | 'section_regen'
  | 'merge'
  | 'restore'
  | 'redaction'
  | 'import'
  | 'rename_propagation'
  | 'replacement'
  | 'cleanup';

export interface ArtifactRow {
  id: string;
  meeting_id: string | null;
  owner_id: string;
  kind: ArtifactKind;
  title: string | null;
  current_version_id: string | null;
  published_version_id: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface VersionRow {
  id: string;
  artifact_id: string;
  version_no: number;
  parent_version_id: string | null;
  origin: VersionOrigin;
  engine: string | null;
  template_version_id: string | null;
  is_draft: number;
  label: string | null;
  content_json: string | null;
  content_path: string | null;
  content_hash: string | null;
  created_by: string | null;
  created_at: number;
}

export function getArtifact(id: string) {
  return db().get<ArtifactRow>('SELECT * FROM artifacts WHERE id = ? AND deleted_at IS NULL', [id]);
}

export function findArtifact(meetingId: string, kind: ArtifactKind) {
  return db().get<ArtifactRow>(
    'SELECT * FROM artifacts WHERE meeting_id = ? AND kind = ? AND deleted_at IS NULL ORDER BY created_at LIMIT 1',
    [meetingId, kind],
  );
}

export function ensureArtifact(input: { meetingId: string | null; ownerId: string; kind: ArtifactKind; title?: string; forceNew?: boolean }): ArtifactRow {
  if (input.meetingId && !input.forceNew) {
    const existing = findArtifact(input.meetingId, input.kind);
    if (existing) return existing;
  }
  const id = newId();
  const now = Date.now();
  db().run(
    'INSERT INTO artifacts (id, meeting_id, owner_id, kind, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [id, input.meetingId, input.ownerId, input.kind, input.title ?? null, now, now],
  );
  if (input.meetingId) link({ kind: 'meeting', id: input.meetingId }, { kind: 'artifact', id }, 'contains');
  return getArtifact(id)!;
}

export interface CreateVersionInput<T> {
  artifactId: string;
  origin: VersionOrigin;
  content: T;
  createdBy: string | null;
  engine?: string | null;
  templateVersionId?: string | null;
  isDraft?: boolean;
  label?: string | null;
  parentVersionId?: string | null;
  /** Optimistic concurrency: the version the writer started from. */
  expectedCurrentVersionId?: string | null;
  /** Lineage sources (e.g. transcript version used for notes, audio asset used for transcript). */
  sources?: Ref[];
  /** Make this version current (default true). Drafts usually are current but unpublished. */
  makeCurrent?: boolean;
}

export function createVersion<T>(input: CreateVersionInput<T>): VersionRow {
  return db().tx(() => {
    const art = db().get<ArtifactRow>('SELECT * FROM artifacts WHERE id = ?', [input.artifactId]);
    if (!art) throw notFound('Artifact not found');
    if (input.expectedCurrentVersionId !== undefined && art.current_version_id !== input.expectedCurrentVersionId) {
      throw conflict('This content changed elsewhere. Review the latest version before saving.', {
        currentVersionId: art.current_version_id,
      });
    }
    const next = (db().get<{ n: number }>('SELECT COALESCE(MAX(version_no), 0) + 1 AS n FROM artifact_versions WHERE artifact_id = ?', [
      input.artifactId,
    ])?.n ?? 1) as number;
    const json = JSON.stringify(input.content);
    const id = newId();
    const now = Date.now();
    const parent = input.parentVersionId === undefined ? art.current_version_id : input.parentVersionId;
    db().run(
      `INSERT INTO artifact_versions (id, artifact_id, version_no, parent_version_id, origin, engine, template_version_id, is_draft, label,
                                      content_json, content_hash, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.artifactId,
        next,
        parent ?? null,
        input.origin,
        input.engine ?? null,
        input.templateVersionId ?? null,
        input.isDraft ? 1 : 0,
        input.label ?? null,
        json,
        crypto.createHash('sha256').update(json).digest('hex'),
        input.createdBy,
        now,
      ],
    );
    if (input.makeCurrent !== false) {
      db().run('UPDATE artifacts SET current_version_id = ?, updated_at = ? WHERE id = ?', [id, now, input.artifactId]);
    }
    if (parent) link({ kind: 'artifact_version', id: parent }, { kind: 'artifact_version', id }, 'derived_from');
    link({ kind: 'artifact', id: input.artifactId }, { kind: 'artifact_version', id }, 'contains');
    for (const src of input.sources ?? []) link(src, { kind: 'artifact_version', id }, 'derived_from');
    return db().get<VersionRow>('SELECT * FROM artifact_versions WHERE id = ?', [id])!;
  });
}

export function getVersion(id: string) {
  return db().get<VersionRow>('SELECT * FROM artifact_versions WHERE id = ?', [id]);
}

export function versionContent<T>(v: VersionRow | undefined): T | null {
  if (!v?.content_json) return null;
  return JSON.parse(v.content_json) as T;
}

export function listVersions(artifactId: string) {
  return db().all<VersionRow>(
    'SELECT id, artifact_id, version_no, parent_version_id, origin, engine, template_version_id, is_draft, label, NULL AS content_json, content_path, content_hash, created_by, created_at FROM artifact_versions WHERE artifact_id = ? ORDER BY version_no DESC',
    [artifactId],
  );
}

export function currentVersion(meetingId: string, kind: ArtifactKind): { artifact: ArtifactRow; version: VersionRow } | null {
  const art = findArtifact(meetingId, kind);
  if (!art?.current_version_id) return null;
  const version = getVersion(art.current_version_id);
  return version ? { artifact: art, version } : null;
}

export function setCurrent(artifactId: string, versionId: string) {
  db().run('UPDATE artifacts SET current_version_id = ?, updated_at = ? WHERE id = ?', [versionId, Date.now(), artifactId]);
}

/** Publish: recipients only ever see the published version (APP07-F035, APP07-F043). */
export function publishVersion(artifactId: string, versionId: string) {
  const v = getVersion(versionId);
  if (!v || v.artifact_id !== artifactId) throw notFound('Version not found');
  db().run('UPDATE artifact_versions SET is_draft = 0 WHERE id = ?', [versionId]);
  db().run('UPDATE artifacts SET published_version_id = ?, updated_at = ? WHERE id = ?', [versionId, Date.now(), artifactId]);
}

/** Restore = new version copying an old one (history is never rewritten). */
export function restoreVersion(artifactId: string, versionId: string, userId: string) {
  const v = getVersion(versionId);
  if (!v || v.artifact_id !== artifactId) throw notFound('Version not found');
  return createVersion({
    artifactId,
    origin: 'restore',
    content: versionContent(v),
    createdBy: userId,
    engine: v.engine,
    templateVersionId: v.template_version_id,
    label: `Restored v${v.version_no}`,
    sources: [{ kind: 'artifact_version', id: versionId }],
  });
}
