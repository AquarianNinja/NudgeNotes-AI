import 'server-only';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { getMeeting, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { findArtifact, getVersion, versionContent } from '@/server/services/cs02-core/versioning';
import type { NotesContent, Evidence } from '@/lib/contracts';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { indexDocs, removeDocs, removeMeetingDocs, type DocKind, type IndexDoc } from './index-writer';

/**
 * Meeting indexer (CS-11, APP07-F047). Builds the keyword index for one meeting:
 * title, segments of the primary transcript version (fallback: current), current notes (summary +
 * sections), published notes for recipients when they differ, photo OCR anchors, saved passages
 * and action items. A reindex replaces every doc this module owns for the meeting.
 * Local Only meetings are never indexed server-side (they are searched on their device only).
 * Keyword indexing and search are free — no AI credits.
 */
export const OWNED_KINDS: DocKind[] = ['meeting_title', 'notes', 'segment', 'photo_ocr', 'saved_passage', 'action'];

type Audience = 'owner' | 'all' | 'recipient';
interface Meta {
  audience: Audience;
  part: string | null;
  speakerId?: string | null;
  versionId?: string | null;
  segKey?: string | null;
  endMs?: number | null;
}
type Doc = IndexDoc & { meta: Meta };

const MAX_BODY = 20_000;
const clip = (s: string) => (s.length > MAX_BODY ? s.slice(0, MAX_BODY) : s);

/** The transcript version search and evidence use: the meeting's primary version, else the artifact's current one. */
export function effectiveTranscriptVersionId(m: Pick<MeetingRow, 'id' | 'primary_transcript_version_id'>): string | null {
  if (m.primary_transcript_version_id && getVersion(m.primary_transcript_version_id)) return m.primary_transcript_version_id;
  const art = findArtifact(m.id, 'transcript');
  return art?.current_version_id ?? null;
}

function notesVersionIds(meetingId: string) {
  const art = findArtifact(meetingId, 'notes');
  return { current: art?.current_version_id ?? null, published: art?.published_version_id ?? null };
}

function notesDocs(m: MeetingRow, versionId: string, audience: Audience): Doc[] {
  const content = versionContent<NotesContent>(getVersion(versionId));
  if (!content) return [];
  const prefix = audience === 'recipient' ? `${m.id}:pub` : m.id;
  const docs: Doc[] = [];
  if (content.summary?.trim()) {
    docs.push({
      kind: 'notes',
      id: `${prefix}:summary`,
      meetingId: m.id,
      ownerId: m.owner_id,
      title: 'Summary',
      body: clip(content.summary),
      meta: { audience, part: 'summary', versionId },
    });
  }
  for (const s of content.sections ?? []) {
    const body = s.markdown?.trim() ? s.markdown : (s.items ?? []).map((i) => i.text).join('\n');
    if (!body.trim()) continue;
    const firstEvidence = (s.items ?? []).flatMap((i) => i.evidence ?? [])[0];
    docs.push({
      kind: 'notes',
      id: `${prefix}:section:${s.key}`,
      meetingId: m.id,
      ownerId: m.owner_id,
      title: s.title,
      body: clip(body),
      tMs: firstEvidence ? firstEvidence.startMs : null,
      meta: { audience, part: s.kind === 'summary' ? 'summary' : 'notes', versionId },
    });
  }
  return docs;
}

interface AnchorLite {
  id: string;
  type: string;
  t_ms: number | null;
  end_ms: number | null;
  label: string | null;
  note: string | null;
  ocr_text: string | null;
  data_json: string | null;
  owner_id: string;
}

function passageText(a: Pick<AnchorLite, 'data_json' | 'note' | 'label'>) {
  let text = '';
  try {
    const d = a.data_json ? (JSON.parse(a.data_json) as { text?: string }) : {};
    text = typeof d.text === 'string' ? d.text : '';
  } catch {
    /* ignore malformed data */
  }
  return [text, a.note ?? ''].filter(Boolean).join('\n');
}

export function passageDoc(a: AnchorLite & { meeting_id: string | null }): Doc {
  return {
    kind: 'saved_passage',
    id: a.id,
    meetingId: a.meeting_id,
    ownerId: a.owner_id,
    title: a.label ?? '',
    body: clip(passageText(a)),
    tMs: a.t_ms,
    meta: { audience: 'owner', part: 'transcript', endMs: a.end_ms },
  };
}

interface ActionLite {
  id: string;
  owner_id: string;
  meeting_id: string | null;
  title: string;
  detail: string | null;
  evidence_json: string;
}

export function actionDoc(a: ActionLite): Doc {
  let ev: Evidence[] = [];
  try {
    ev = JSON.parse(a.evidence_json) as Evidence[];
  } catch {
    ev = [];
  }
  return {
    kind: 'action',
    id: a.id,
    meetingId: a.meeting_id,
    ownerId: a.owner_id,
    title: a.title,
    body: clip([a.title, a.detail ?? ''].filter(Boolean).join('\n')),
    tMs: ev[0]?.startMs ?? null,
    meta: { audience: 'owner', part: 'actions', speakerId: ev[0]?.speakerId ?? null, segKey: ev[0]?.segKey ?? null },
  };
}

function writeMeta(docs: Doc[]) {
  for (const d of docs) {
    db().run(
      `INSERT INTO search_doc_meta (doc_kind, doc_id, meeting_id, owner_id, speaker_id, version_id, seg_key, end_ms, audience, part)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(doc_kind, doc_id) DO UPDATE SET meeting_id = excluded.meeting_id, owner_id = excluded.owner_id, speaker_id = excluded.speaker_id,
         version_id = excluded.version_id, seg_key = excluded.seg_key, end_ms = excluded.end_ms, audience = excluded.audience, part = excluded.part`,
      [
        d.kind,
        d.id,
        d.meetingId,
        d.ownerId,
        d.meta.speakerId ?? null,
        d.meta.versionId ?? null,
        d.meta.segKey ?? null,
        d.meta.endMs ?? null,
        d.meta.audience,
        d.meta.part,
      ],
    );
  }
}

function writeDocs(docs: Doc[]) {
  if (!docs.length) return;
  indexDocs(docs.map((d) => ({ kind: d.kind, id: d.id, meetingId: d.meetingId, ownerId: d.ownerId, title: d.title, body: d.body, tMs: d.tMs })));
  writeMeta(docs);
}

function purgeMeeting(meetingId: string) {
  removeMeetingDocs(meetingId, OWNED_KINDS);
  db().run(`DELETE FROM search_doc_meta WHERE meeting_id = ? AND doc_kind IN (${OWNED_KINDS.map(() => '?').join(',')})`, [meetingId, ...OWNED_KINDS]);
}

function anchorsAt(meetingId: string) {
  return db().get<{ t: number | null }>("SELECT MAX(updated_at) AS t FROM anchors WHERE meeting_id = ? AND type IN ('photo_moment','saved_passage')", [meetingId])?.t ?? null;
}
function actionsAt(meetingId: string) {
  return db().get<{ t: number | null }>('SELECT MAX(updated_at) AS t FROM action_items WHERE meeting_id = ?', [meetingId])?.t ?? null;
}

function writeState(m: MeetingRow, status: 'indexed' | 'skipped_local_only' | 'skipped_inactive', transcriptVersionId: string | null, notesVersionId: string | null, docCount: number) {
  db().run(
    `INSERT INTO search_index_state (meeting_id, owner_id, transcript_version_id, notes_version_id, anchors_at, actions_at, doc_count, status, indexed_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(meeting_id) DO UPDATE SET owner_id = excluded.owner_id, transcript_version_id = excluded.transcript_version_id,
       notes_version_id = excluded.notes_version_id, anchors_at = excluded.anchors_at, actions_at = excluded.actions_at,
       doc_count = excluded.doc_count, status = excluded.status, indexed_at = excluded.indexed_at`,
    [m.id, m.owner_id, transcriptVersionId, notesVersionId, anchorsAt(m.id), actionsAt(m.id), docCount, status, Date.now()],
  );
}

export interface IndexResult {
  status: 'indexed' | 'skipped_local_only' | 'skipped_inactive' | 'missing';
  docs: number;
}

/** Full (re)index of one meeting. Idempotent; replaces old docs (job `knowledge.index_meeting`). */
export function indexMeeting(meetingId: string): IndexResult {
  const m = getMeeting(meetingId);
  if (!m) {
    db().tx(() => purgeMeeting(meetingId));
    return { status: 'missing', docs: 0 };
  }
  const tv = effectiveTranscriptVersionId(m);
  const nv = notesVersionIds(m.id);
  // APP07-F047: Local Only meetings are never indexed server-side.
  if (m.local_only) {
    db().tx(() => {
      purgeMeeting(m.id);
      writeState(m, 'skipped_local_only', tv, nv.current, 0);
    });
    return { status: 'skipped_local_only', docs: 0 };
  }
  // APP01-F060.2: discarded meetings disappear from search.
  if (m.lifecycle_state !== 'active') {
    db().tx(() => {
      purgeMeeting(m.id);
      writeState(m, 'skipped_inactive', tv, nv.current, 0);
    });
    return { status: 'skipped_inactive', docs: 0 };
  }

  const docs: Doc[] = [
    { kind: 'meeting_title', id: m.id, meetingId: m.id, ownerId: m.owner_id, title: m.title, body: m.title, meta: { audience: 'all', part: null } },
  ];

  if (tv) {
    for (const s of getSegments(tv)) {
      if (!s.text.trim() || s.flags?.redacted) continue;
      docs.push({
        kind: 'segment',
        id: s.id,
        meetingId: m.id,
        ownerId: m.owner_id,
        title: '',
        body: clip(s.text),
        tMs: s.startMs,
        meta: { audience: 'all', part: 'transcript', speakerId: s.speakerId, versionId: tv, segKey: s.segKey, endMs: s.endMs },
      });
    }
  }

  if (nv.current) {
    const samePublished = nv.published === nv.current;
    docs.push(...notesDocs(m, nv.current, samePublished ? 'all' : 'owner'));
    // Recipients only ever see the published version (X-11, APP07-F043).
    if (nv.published && !samePublished) docs.push(...notesDocs(m, nv.published, 'recipient'));
  }

  const anchors = db().all<AnchorLite & { meeting_id: string | null }>(
    "SELECT * FROM anchors WHERE meeting_id = ? AND owner_id = ? AND type IN ('photo_moment','saved_passage')",
    [m.id, m.owner_id],
  );
  for (const a of anchors) {
    if (a.type === 'saved_passage') {
      const d = passageDoc(a);
      if (d.body.trim() || d.title) docs.push(d);
    } else if (a.ocr_text?.trim()) {
      docs.push({
        kind: 'photo_ocr',
        id: a.id,
        meetingId: m.id,
        ownerId: m.owner_id,
        title: a.label ?? 'Photo',
        body: clip(a.ocr_text),
        tMs: a.t_ms,
        meta: { audience: 'owner', part: null },
      });
    }
  }

  for (const a of db().all<ActionLite>('SELECT id, owner_id, meeting_id, title, detail, evidence_json FROM action_items WHERE meeting_id = ? AND owner_id = ? AND lifecycle_hidden_at IS NULL', [m.id, m.owner_id])) {
    docs.push(actionDoc(a));
  }

  db().tx(() => {
    purgeMeeting(m.id);
    writeDocs(docs);
    writeState(m, 'indexed', tv, nv.current, docs.length);
  });
  return { status: 'indexed', docs: docs.length };
}

function meetingIndexable(meetingId: string | null): boolean {
  if (!meetingId) return true;
  const m = getMeeting(meetingId);
  return !!m && !m.local_only && m.lifecycle_state === 'active';
}

/** Incremental: (re)index one action item (CS-12 calls this after create/edit). */
export function indexActionItem(actionId: string) {
  const a = db().get<ActionLite>('SELECT id, owner_id, meeting_id, title, detail, evidence_json FROM action_items WHERE id = ? AND lifecycle_hidden_at IS NULL', [actionId]);
  if (!a) return removeIndexedDoc('action', actionId);
  if (!meetingIndexable(a.meeting_id)) return removeIndexedDoc('action', actionId);
  db().tx(() => writeDocs([actionDoc(a)]));
}

/** Incremental: (re)index one saved passage anchor. */
export function indexPassage(anchorId: string) {
  const a = db().get<AnchorLite & { meeting_id: string | null }>("SELECT * FROM anchors WHERE id = ? AND type = 'saved_passage'", [anchorId]);
  if (!a) return removeIndexedDoc('saved_passage', anchorId);
  if (!meetingIndexable(a.meeting_id)) return removeIndexedDoc('saved_passage', anchorId);
  db().tx(() => writeDocs([passageDoc(a)]));
}

export function removeIndexedDoc(kind: DocKind, id: string) {
  db().tx(() => {
    removeDocs(kind, [id]);
    db().run('DELETE FROM search_doc_meta WHERE doc_kind = ? AND doc_id = ?', [kind, id]);
  });
}

/** Ask the background queue to (re)index a meeting (idempotent per content fingerprint). */
export function scheduleReindex(meetingId: string, reason = 'manual') {
  const m = getMeeting(meetingId);
  if (!m) return null;
  const fp = fingerprint(m.id, effectiveTranscriptVersionId(m), notesVersionIds(m.id).current, anchorsAt(m.id), actionsAt(m.id));
  return enqueue({
    kind: JOB_KINDS.indexMeeting,
    userId: m.owner_id,
    meetingId: m.id,
    lane: 'maintenance',
    payload: { meetingId: m.id, reason },
    idempotencyKey: `index:${reason === 'manual' ? `manual:${Date.now()}` : 'fp'}:${m.id}:${fp}`,
  });
}

function fingerprint(...parts: (string | number | null)[]) {
  return crypto.createHash('sha256').update(parts.map((p) => String(p ?? '')).join('|')).digest('hex').slice(0, 16);
}

/**
 * Meetings whose indexed content no longer matches their current transcript / notes / anchors / actions
 * (e.g. notes generated after the transcript was indexed). Local Only and discarded meetings are excluded.
 */
export function staleMeetings(userId: string, limit = 25) {
  return db().all<{ id: string; tv: string | null; nv: string | null; aa: number | null; ac: number | null }>(
    `SELECT m.id,
            COALESCE(m.primary_transcript_version_id,
              (SELECT current_version_id FROM artifacts WHERE meeting_id = m.id AND kind = 'transcript' AND deleted_at IS NULL ORDER BY created_at LIMIT 1)) AS tv,
            (SELECT current_version_id FROM artifacts WHERE meeting_id = m.id AND kind = 'notes' AND deleted_at IS NULL ORDER BY created_at LIMIT 1) AS nv,
            (SELECT MAX(updated_at) FROM anchors WHERE meeting_id = m.id AND type IN ('photo_moment','saved_passage')) AS aa,
            (SELECT MAX(updated_at) FROM action_items WHERE meeting_id = m.id) AS ac,
            s.meeting_id AS sid, s.transcript_version_id AS stv, s.notes_version_id AS snv, s.anchors_at AS saa, s.actions_at AS sac
       FROM meetings m
       LEFT JOIN search_index_state s ON s.meeting_id = m.id
      WHERE m.owner_id = ? AND m.lifecycle_state = 'active' AND m.local_only = 0`,
    [userId],
  )
    .filter((r) => {
      const s = r as unknown as { sid: string | null; stv: string | null; snv: string | null; saa: number | null; sac: number | null };
      return !s.sid || (r.tv ?? '') !== (s.stv ?? '') || (r.nv ?? '') !== (s.snv ?? '') || (r.aa ?? 0) !== (s.saa ?? 0) || (r.ac ?? 0) !== (s.sac ?? 0);
    })
    .slice(0, limit);
}

/** Queue reindex jobs for stale meetings; returns how many are updating (shown as an honest "updating" state). */
export function enqueueStaleReindexes(userId: string): number {
  let updating = 0;
  for (const r of staleMeetings(userId)) {
    const job = enqueue({
      kind: JOB_KINDS.indexMeeting,
      userId,
      meetingId: r.id,
      lane: 'maintenance',
      payload: { meetingId: r.id, reason: 'stale' },
      idempotencyKey: `index:fp:${r.id}:${fingerprint(r.id, r.tv, r.nv, r.aa, r.ac)}`,
    });
    if (job.status === 'pending' || job.status === 'running' || job.status === 'waiting') updating++;
  }
  return updating;
}

export function indexState(meetingId: string) {
  return db().get<{ status: string; indexed_at: number; doc_count: number }>('SELECT status, indexed_at, doc_count FROM search_index_state WHERE meeting_id = ?', [meetingId]) ?? null;
}
