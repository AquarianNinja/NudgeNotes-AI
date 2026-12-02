import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { log } from '@/server/lib/log';
import { badRequest, notFound } from '@/server/lib/http';
import type { NotesContent, TranscriptContent } from '@/lib/contracts';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { getUserById } from '@/server/services/cs01-identity/auth';
import { createMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { createVersion, ensureArtifact, publishVersion } from '@/server/services/cs02-core/versioning';
import { insertSegments } from '@/server/services/cs02-core/segments';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { renameSpeaker } from '@/server/services/cs08-speakers/rename';
import type { JobContext } from '@/server/jobs/types';
import { MIGRATION_MAX_FILES, MIGRATION_MAX_FILE_BYTES } from '../config';
import { fingerprint, formatOf, parseExport, type ParsedDoc, type SourceApp } from './parsers';

/**
 * Migration Studio (APP07-F051): Otter and Granola exports first; preview → bulk import with progress;
 * resumable (job retries continue where they stopped); duplicate-safe (fingerprint registry);
 * source label 'migrated'; private by default (no shares are created); optional project/client grouping
 * suggestions using the meeting `project`/`client` text fields (entities pending OQ-48).
 * No AI runs automatically: notes regeneration later goes through the normal budget checks.
 */
export const MIGRATE_JOB = 'media.migrate';

interface ItemRow {
  id: string;
  batch_id: string;
  owner_id: string;
  source_app: SourceApp;
  format: string;
  filename: string;
  fingerprint: string;
  parsed_json: string;
  selected: number;
  status: 'ready' | 'duplicate' | 'imported' | 'failed' | 'skipped';
  meeting_id: string | null;
  project: string | null;
  client: string | null;
  error: string | null;
  created_at: number;
  updated_at: number;
}

interface BatchRow {
  id: string;
  owner_id: string;
  status: 'previewed' | 'importing' | 'completed' | 'partial';
  job_id: string | null;
  total: number;
  created_at: number;
  updated_at: number;
}

export interface Suggestion {
  project?: string;
  client?: string;
  reason: string;
}

const PREFIX_SPLIT = /\s+(?:[-–—|:]|x|<>)\s+/i;

/** Grouping suggestions (OQ-48 open → suggestions only, the user decides). Pure — exported for tests. */
export function suggestGroups(titles: { id: string; title: string }[], existing: { projects: string[]; clients: string[] }): Map<string, Suggestion> {
  const out = new Map<string, Suggestion>();
  const has = (title: string, value: string) => new RegExp(`(^|[^\\p{L}\\p{N}])${value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\p{N}])`, 'iu').test(title);
  const prefixes = new Map<string, string[]>();
  for (const t of titles) {
    const parts = t.title.split(PREFIX_SPLIT);
    if (parts.length >= 2 && parts[0].length >= 2 && parts[0].length <= 40) {
      const key = parts[0].trim();
      prefixes.set(key.toLowerCase(), [...(prefixes.get(key.toLowerCase()) ?? []), t.id]);
    }
  }
  for (const t of titles) {
    const client = existing.clients.find((c) => has(t.title, c));
    const project = existing.projects.find((p) => has(t.title, p));
    if (client || project) {
      out.set(t.id, { ...(client ? { client } : {}), ...(project ? { project } : {}), reason: 'Matches a project or client you already use.' });
      continue;
    }
    const key = t.title.split(PREFIX_SPLIT)[0]?.trim();
    const group = key ? prefixes.get(key.toLowerCase()) : undefined;
    if (key && group && group.length >= 2 && t.title.split(PREFIX_SPLIT).length >= 2) {
      out.set(t.id, { project: key, reason: `${group.length} files share the title “${key}”.` });
    }
  }
  return out;
}

function existingGroups(ownerId: string) {
  const rows = db().all<{ project: string | null; client: string | null }>(
    "SELECT DISTINCT project, client FROM meetings WHERE owner_id = ? AND (project IS NOT NULL OR client IS NOT NULL) LIMIT 500",
    [ownerId],
  );
  return {
    projects: [...new Set(rows.map((r) => r.project).filter((x): x is string => !!x && x.length >= 2))],
    clients: [...new Set(rows.map((r) => r.client).filter((x): x is string => !!x && x.length >= 2))],
  };
}

export async function previewMigration(ownerId: string, files: { name: string; data: Buffer }[], hint?: SourceApp | null) {
  if (!files.length) throw badRequest('Choose at least one export file.');
  if (files.length > MIGRATION_MAX_FILES) throw badRequest(`Up to ${MIGRATION_MAX_FILES} files per batch.`);
  const batchId = newId();
  const now = Date.now();
  db().run("INSERT INTO migration_batches (id, owner_id, status, total, created_at, updated_at) VALUES (?, ?, 'previewed', ?, ?, ?)", [batchId, ownerId, files.length, now, now]);
  const seenInBatch = new Map<string, string>();
  for (const f of files) {
    const id = newId();
    const format = formatOf(f.name);
    let parsed: ParsedDoc | null = null;
    let error: string | null = null;
    if (!format) error = 'Unsupported file type. Use Otter TXT, DOCX or SRT, or Granola Markdown or TXT.';
    else if (f.data.byteLength > MIGRATION_MAX_FILE_BYTES) error = 'This file is too large for an export.';
    else {
      try {
        parsed = await parseExport(f.name, f.data, hint);
        if (!parsed.segments.length && !parsed.notesMarkdown) error = parsed.warnings[0] ?? 'Nothing to import was found in this file.';
      } catch {
        error = 'This file could not be read. Check that it is an Otter or Granola export.';
      }
    }
    const fp = parsed ? fingerprint(parsed) : `invalid:${id}`;
    let status: ItemRow['status'] = error ? 'failed' : 'ready';
    let meetingId: string | null = null;
    if (!error) {
      const dup = db().get<{ meeting_id: string }>('SELECT meeting_id FROM migration_fingerprints WHERE owner_id = ? AND fingerprint = ?', [ownerId, fp]);
      if (dup) {
        status = 'duplicate';
        meetingId = dup.meeting_id;
      } else if (seenInBatch.has(fp)) {
        status = 'duplicate';
        error = 'Same meeting as another file in this batch.';
      }
      seenInBatch.set(fp, id);
    }
    db().run(
      `INSERT INTO migration_items (id, batch_id, owner_id, source_app, format, filename, fingerprint, parsed_json, selected, status, meeting_id, error, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, batchId, ownerId, parsed?.sourceApp ?? hint ?? 'otter', format ?? 'txt', f.name.slice(0, 255), fp, JSON.stringify(parsed ?? {}), status === 'ready' ? 1 : 0, status, meetingId, error, now, now],
    );
  }
  return batchView(batchId, ownerId);
}

export function getOwnedBatch(batchId: string, ownerId: string) {
  const b = db().get<BatchRow>('SELECT * FROM migration_batches WHERE id = ?', [batchId]);
  if (!b || b.owner_id !== ownerId) throw notFound('Migration batch not found');
  return b;
}

export function batchView(batchId: string, ownerId: string) {
  const b = getOwnedBatch(batchId, ownerId);
  const items = db().all<ItemRow>('SELECT * FROM migration_items WHERE batch_id = ? ORDER BY created_at, id', [batchId]);
  const parsedOf = (r: ItemRow) => (r.parsed_json ? (JSON.parse(r.parsed_json) as Partial<ParsedDoc>) : {});
  const suggestions = suggestGroups(
    items.filter((r) => r.status === 'ready').map((r) => ({ id: r.id, title: parsedOf(r).title ?? r.filename })),
    existingGroups(ownerId),
  );
  const counts = { ready: 0, duplicate: 0, imported: 0, failed: 0, skipped: 0 } as Record<ItemRow['status'], number>;
  for (const r of items) counts[r.status]++;
  return {
    id: b.id,
    status: b.status,
    jobId: b.job_id,
    total: b.total,
    counts,
    items: items.map((r) => {
      const p = parsedOf(r);
      const speakers = [...new Set((p.segments ?? []).map((s) => s.speaker).filter(Boolean))] as string[];
      return {
        id: r.id,
        filename: r.filename,
        sourceApp: r.source_app,
        format: r.format,
        title: p.title ?? r.filename,
        date: p.date ?? null,
        durationMs: p.durationMs ?? null,
        segmentCount: p.segments?.length ?? 0,
        speakerCount: speakers.length,
        hasNotes: !!p.notesMarkdown,
        warnings: p.warnings ?? [],
        selected: !!r.selected,
        status: r.status,
        meetingId: r.meeting_id,
        error: r.error,
        project: r.project,
        client: r.client,
        suggestion: suggestions.get(r.id) ?? null,
      };
    }),
  };
}

/** Start (or resume) the bulk import. `groups` carries the suggestions the user accepted or typed. */
export function commitMigration(input: { ownerId: string; batchId: string; itemIds: string[]; groups?: Record<string, { project?: string | null; client?: string | null }>; requestId: string }) {
  const b = getOwnedBatch(input.batchId, input.ownerId);
  const chosen = new Set(input.itemIds);
  db().tx(() => {
    for (const r of db().all<ItemRow>("SELECT * FROM migration_items WHERE batch_id = ? AND status IN ('ready','skipped')", [b.id])) {
      const sel = chosen.has(r.id);
      const g = input.groups?.[r.id];
      db().run('UPDATE migration_items SET selected = ?, status = ?, project = ?, client = ?, updated_at = ? WHERE id = ?', [
        sel ? 1 : 0,
        sel ? 'ready' : 'skipped',
        g?.project?.trim().slice(0, 80) || null,
        g?.client?.trim().slice(0, 80) || null,
        Date.now(),
        r.id,
      ]);
    }
  });
  const job = enqueue({ kind: MIGRATE_JOB, userId: input.ownerId, lane: 'media', payload: { batchId: b.id }, idempotencyKey: `migrate:${b.id}:${input.requestId}` });
  db().run("UPDATE migration_batches SET status = 'importing', job_id = ?, updated_at = ? WHERE id = ?", [job.id, Date.now(), b.id]);
  return { jobId: job.id };
}

const GENERIC_SPEAKER = /^(speaker\s*\d+|unknown|them|participant\s*\d*|guest\s*\d*)$/i;

function importItem(r: ItemRow) {
  const doc = JSON.parse(r.parsed_json) as ParsedDoc;
  const owner = getUserById(r.owner_id);
  return db().tx(() => {
    // Claim the fingerprint first: a second claim (another batch, a retry) becomes a duplicate.
    const claimed = db().run('INSERT OR IGNORE INTO migration_fingerprints (owner_id, fingerprint, meeting_id, source_app, created_at) VALUES (?, ?, ?, ?, ?)', [
      r.owner_id,
      r.fingerprint,
      'pending',
      r.source_app,
      Date.now(),
    ]);
    if (Number(claimed.changes) === 0) {
      const dup = db().get<{ meeting_id: string }>('SELECT meeting_id FROM migration_fingerprints WHERE owner_id = ? AND fingerprint = ?', [r.owner_id, r.fingerprint]);
      db().run("UPDATE migration_items SET status = 'duplicate', meeting_id = ?, updated_at = ? WHERE id = ?", [dup?.meeting_id ?? null, Date.now(), r.id]);
      return null;
    }
    const startedAt = doc.date ?? r.created_at;
    const m = createMeeting({
      ownerId: r.owner_id,
      source: 'migrated',
      title: doc.title,
      titleSource: 'user',
      sourceDetail: r.source_app === 'otter' ? 'Otter' : 'Granola',
      processingMode: 'on_device',
      startedAt,
      status: doc.segments.length ? 'transcript_ready' : 'ready',
      language: 'en',
    });
    const durationMs = doc.durationMs ?? 0;
    updateMeeting(m.id, {
      duration_ms: durationMs,
      ended_at: startedAt + durationMs,
      ...(r.project ? { project: r.project } : {}),
      ...(r.client ? { client: r.client } : {}),
    });
    db().run('UPDATE migration_fingerprints SET meeting_id = ? WHERE owner_id = ? AND fingerprint = ?', [m.id, r.owner_id, r.fingerprint]);

    let transcriptVersionId: string | null = null;
    const names = new Map<string, string>();
    if (doc.segments.length) {
      for (const s of doc.segments) if (s.speaker && !names.has(s.speaker)) names.set(s.speaker, ensureSpeaker(m.id, `import:${s.speaker}`).id);
      const art = ensureArtifact({ meetingId: m.id, ownerId: r.owner_id, kind: 'transcript', title: 'Transcript' });
      const content: TranscriptContent = {
        engine: `import:${r.source_app}`,
        language: 'en',
        segmentCount: doc.segments.length,
        durationMs,
        channels: [],
        kind: 'import',
        notes: [`Imported from ${r.source_app === 'otter' ? 'Otter' : 'Granola'} (${r.format.toUpperCase()}).`, ...doc.warnings],
      };
      const v = createVersion<TranscriptContent>({ artifactId: art.id, origin: 'import', content, createdBy: r.owner_id, engine: `import:${r.source_app}`, label: `Imported · ${r.source_app === 'otter' ? 'Otter' : 'Granola'}` });
      const width = Math.max(4, String(doc.segments.length).length);
      insertSegments(
        v.id,
        doc.segments.map((s, i) => ({
          segKey: `s${String(i + 1).padStart(width, '0')}`,
          channelId: null,
          speakerId: s.speaker ? (names.get(s.speaker) ?? null) : null,
          startMs: s.startMs ?? 0,
          endMs: s.endMs ?? s.startMs ?? 0,
          text: s.text,
          confidence: null,
        })),
      );
      transcriptVersionId = v.id;
      updateMeeting(m.id, { primary_transcript_version_id: v.id, transcription_engine: `import:${r.source_app}` });
    }
    if (doc.notesMarkdown) {
      const art = ensureArtifact({ meetingId: m.id, ownerId: r.owner_id, kind: 'notes', title: 'Notes' });
      const firstPara = doc.notesMarkdown.split(/\n{2,}/).map((p) => p.replace(/^[#>*\-\s]+/gm, '').trim()).find(Boolean) ?? '';
      const notes: NotesContent = {
        templateId: null,
        templateVersionId: null,
        templateName: r.source_app === 'granola' ? 'Imported from Granola' : 'Imported notes',
        summary: firstPara.slice(0, 400),
        sections: [{ key: 'imported', title: 'Imported notes', kind: 'paragraphs', markdown: doc.notesMarkdown }],
        sourceTranscriptVersionId: transcriptVersionId,
        engine: `import:${r.source_app}`,
        generatedAt: Date.now(),
      };
      const nv = createVersion<NotesContent>({ artifactId: art.id, origin: 'import', content: notes, createdBy: r.owner_id, engine: `import:${r.source_app}`, label: 'Imported notes' });
      if (getSettings(r.owner_id).notesAutoPublishFirst) {
        publishVersion(art.id, nv.id);
        updateMeeting(m.id, { published_notes_version_id: nv.id });
      }
    }
    db().run("UPDATE migration_items SET status = 'imported', meeting_id = ?, error = NULL, updated_at = ? WHERE id = ?", [m.id, Date.now(), r.id]);
    return { meetingId: m.id, transcriptVersionId, names, ownerName: owner?.display_name ?? null };
  });
}

/** Keep the export's speaker names through CS-08's rename service (ids stay stable). */
function applyNames(meetingId: string, ownerId: string, names: Map<string, string>, ownerName: string | null) {
  for (const [name, speakerId] of names) {
    if (GENERIC_SPEAKER.test(name.trim())) continue;
    const label = /^(me|you)$/i.test(name.trim()) ? ownerName : name;
    if (!label) continue;
    try {
      renameSpeaker({ meetingId, ownerId, actorId: ownerId, speakerId, label });
    } catch (err) {
      log.errorOf('migration.rename_failed', err, { meetingId });
    }
  }
}

export async function runMigrationJob(ctx: JobContext) {
  const batchId = String(ctx.payload.batchId ?? '');
  const b = db().get<BatchRow>('SELECT * FROM migration_batches WHERE id = ?', [batchId]);
  if (!b) return { skipped: true };
  const todo = db().all<ItemRow>("SELECT * FROM migration_items WHERE batch_id = ? AND status = 'ready' AND selected = 1 ORDER BY created_at, id", [batchId]);
  const doneBefore = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM migration_items WHERE batch_id = ? AND status IN ('imported','duplicate') AND selected = 1", [batchId])?.n ?? 0;
  const total = todo.length + doneBefore;
  let i = 0;
  for (const r of todo) {
    if (ctx.signal.aborted) throw Object.assign(new Error('aborted'), { name: 'AbortError' });
    ctx.progress({ progress: total ? (doneBefore + i) / total : null, stage: `Importing ${doneBefore + i + 1} of ${total}` });
    try {
      const res = importItem(r);
      if (res) {
        applyNames(res.meetingId, r.owner_id, res.names, res.ownerName);
        enqueue({ kind: JOB_KINDS.indexMeeting, userId: r.owner_id, meetingId: res.meetingId, lane: 'maintenance', payload: { meetingId: res.meetingId }, idempotencyKey: `index:migrated:${res.meetingId}` });
      }
    } catch (err) {
      log.errorOf('migration.item_failed', err, { itemId: r.id });
      db().run("UPDATE migration_items SET status = 'failed', error = ?, updated_at = ? WHERE id = ?", ['This file could not be imported.', Date.now(), r.id]);
    }
    i++;
    ctx.heartbeat();
  }
  const failed = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM migration_items WHERE batch_id = ? AND status = 'failed' AND selected = 1", [batchId])?.n ?? 0;
  db().run('UPDATE migration_batches SET status = ?, updated_at = ? WHERE id = ?', [failed ? 'partial' : 'completed', Date.now(), batchId]);
  return { imported: i, failed };
}
