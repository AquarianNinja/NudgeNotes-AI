import 'server-only';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, conflict, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { seal, unseal, verifyPassword } from '@/server/lib/crypto';
import { rateLimit } from '@/server/lib/rate-limit';
import { publish } from '@/server/lib/events';
import type { Segment, TranscriptContent } from '@/lib/contracts';
import { getMeeting, getOwnedMeeting, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { copySegments, getSegments } from '@/server/services/cs02-core/segments';
import { descendants } from '@/server/services/cs02-core/lineage';
import { createVersion, getArtifact, getVersion, publishVersion, versionContent } from '@/server/services/cs02-core/versioning';
import { absolutePath } from '@/server/services/cs03-storage/media-store';
import { indexThought, removeMeetingDocs } from '@/server/services/cs11-knowledge/index-writer';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { countShareRowsForMeeting, hasColumn, optimiseFts, scrubRows, tableExists, tablesWithColumn, textColumns, userTables } from '@/server/services/cs16-lifecycle/defensive';
import { reindexMeeting } from '@/server/services/cs16-lifecycle/search-sync';
import { audit } from '@/server/services/cs16-lifecycle/audit';
import { buildMatcher, countMatches, countStored, mergeRanges, REDACTED, scrubStored, scrubText, scrubWords, wordRangeFor, type Matcher, type RangeMs } from './scrub';
import { localRanges, meetingAudioAssets, silenceAsset, verifyAssetSilence } from './audio';

/**
 * Sensitive Content Redaction Studio (APP05-F003) — permanent removal of passages WITHOUT deleting
 * the meeting; separate from editing (versions) and from meeting deletion.
 *
 * Flow: Select → Refine audio range → Review impact → Authorise (password re-entry; never a swipe,
 * never triggered by transcript text, chat or AI) → Review status. Nothing is stored or applied
 * before Authorise, so closing the studio applies nothing.
 *
 * Authorise = immediate protection (all stored text scrubbed in place, search/AI retrieval entries
 * dropped) → job `redaction.apply`: new "redaction" versions, silence on every audio asset
 * (originals included), voice examples, re-index, verification → Verified Redaction.
 *
 * EXPLICIT EXCEPTION (documented): old version rows are scrubbed IN PLACE, overriding the
 * preserve-originals / immutable-version rules (APP01-F021, APP07-F043, X-09) — that is the point
 * of an authorised redaction, and it guarantees that restoring a version or a meeting can never
 * bring a redacted passage back.
 *
 * Privacy-safe audit: ids, ranges (ms) and counts only. The removal targets exist only sealed
 * (AES-GCM, bound to the redaction id) while the job runs and are erased once verified.
 */
export const REDACTION_JOB = 'redaction.apply';

export const REASONS = ['credentials', 'personal_id', 'financial', 'health', 'personal_contact', 'confidential_business', 'legal_privilege', 'other'] as const;
export type Reason = (typeof REASONS)[number];

export const RedactionItem = z.object({
  segKey: z.string().max(64).nullable().default(null),
  text: z.string().trim().min(1).max(2000),
  wholeSegment: z.boolean().default(false),
  startMs: z.number().int().min(0).nullable().default(null),
  endMs: z.number().int().min(0).nullable().default(null),
  source: z.enum(['manual', 'pattern', 'ai']).default('manual'),
});
export type RedactionItem = z.infer<typeof RedactionItem>;

export const RedactionDraft = z.object({
  items: z.array(RedactionItem).min(1).max(200),
  reason: z.enum(REASONS),
});
export type RedactionDraft = z.infer<typeof RedactionDraft>;

export const AuthoriseBody = RedactionDraft.extend({
  password: z.string().min(1).max(200),
  acknowledged: z.literal(true),
});

export type RedactionStatus = 'protected_cleanup_pending' | 'redaction_in_progress' | 'review_required' | 'verified_redaction' | 'restricted_by_retention_policy' | 'external_copy_not_recalled';

export interface RedactionRow {
  id: string;
  owner_id: string;
  meeting_id: string;
  status: RedactionStatus;
  reason: Reason;
  ranges_json: string;
  item_count: number;
  sealed_json: string | null;
  impact_json: string | null;
  verification_json: string | null;
  job_id: string | null;
  authorised_by: string | null;
  auth_method: string | null;
  created_at: number;
  updated_at: number;
  completed_at: number | null;
}

interface Prepared {
  matcher: Matcher;
  wholeKeys: Set<string>;
  ranges: RangeMs[];
}

const aad = (id: string) => `nudge:redaction:${id}`;

/** Tables changed by this module explicitly; everything else with a meeting_id is scrubbed generically. */
const EXPLICIT = new Set([
  'meetings',
  'transcript_segments',
  'artifact_versions',
  'artifacts',
  'anchors',
  'action_items',
  'personal_notes',
  'media_assets',
  'redactions',
  'lifecycle_records',
  'exports',
  'consent_records',
  'credit_ledger',
  'credit_reservations',
  'usage_events',
  'pending_charges',
  'speakers',
  'speaker_keys',
  'channels',
  'recording_sessions',
  'recording_gaps',
  'upload_sessions',
]);

function transcriptSegmentsOfMeeting(meetingId: string) {
  return db().all<{ id: string; version_id: string; seg_key: string; start_ms: number; end_ms: number; text: string; words_json: string | null; flags_json: string | null }>(
    `SELECT s.id, s.version_id, s.seg_key, s.start_ms, s.end_ms, s.text, s.words_json, s.flags_json
       FROM transcript_segments s JOIN artifact_versions v ON v.id = s.version_id JOIN artifacts a ON a.id = v.artifact_id
      WHERE a.meeting_id = ? AND a.kind = 'transcript'`,
    [meetingId],
  );
}

function meetingVersions(meetingId: string) {
  return db().all<{ id: string; artifact_id: string; kind: string; content_json: string | null; content_path: string | null }>(
    'SELECT v.id, v.artifact_id, a.kind, v.content_json, v.content_path FROM artifact_versions v JOIN artifacts a ON a.id = v.artifact_id WHERE a.meeting_id = ?',
    [meetingId],
  );
}

function currentTranscriptSegments(m: MeetingRow): Segment[] {
  const vid =
    m.primary_transcript_version_id ??
    db().get<{ current_version_id: string | null }>("SELECT current_version_id FROM artifacts WHERE meeting_id = ? AND kind = 'transcript' AND deleted_at IS NULL ORDER BY created_at LIMIT 1", [m.id])?.current_version_id ??
    null;
  return vid ? getSegments(vid) : [];
}

/** Targets = selected text + the full text of whole-line selections; ranges = refined audio ranges. */
function prepare(m: MeetingRow, draft: Pick<RedactionDraft, 'items'>): Prepared & { targets: string[] } {
  const segs = new Map(currentTranscriptSegments(m).map((s) => [s.segKey, s]));
  const targets: string[] = [];
  const wholeKeys = new Set<string>();
  const ranges: RangeMs[] = [];
  for (const it of draft.items) {
    if (it.segKey && it.wholeSegment) {
      wholeKeys.add(it.segKey);
      const seg = segs.get(it.segKey);
      if (seg?.text && seg.text !== REDACTED) targets.push(seg.text);
    }
    targets.push(it.text);
    if (it.startMs != null && it.endMs != null) ranges.push({ startMs: it.startMs, endMs: it.endMs });
  }
  const maxMs = m.duration_ms > 0 ? m.duration_ms + 5_000 : null;
  return { targets, matcher: buildMatcher(targets), wholeKeys, ranges: mergeRanges(ranges, maxMs) };
}

function rowsMatching(table: string, where: string, params: (string | number)[], m: Matcher) {
  const cols = textColumns(table);
  if (!cols.length) return 0;
  let n = 0;
  try {
    for (const row of db().all<Record<string, unknown>>(`SELECT ${cols.join(', ')} FROM ${table} WHERE ${where}`, params)) {
      if (cols.some((c) => typeof row[c] === 'string' && countStored(row[c] as string, m) > 0)) n++;
    }
  } catch {
    return 0;
  }
  return n;
}

function otherMeetingTables() {
  return userTables().filter((t) => !EXPLICIT.has(t) && hasColumn(t, 'meeting_id') && t !== 'jobs');
}

/** Voice examples (CS-08 `speaker_profile_examples`): by time range when stored, else by the speakers heard in the ranges. */
const VOICE_RE = /(voice|speaker_profile)/i;

function speakersInRanges(meetingId: string, ranges: RangeMs[]) {
  const ids = new Set<string>();
  if (!ranges.length) return ids;
  const cond = ranges.map(() => '(s.start_ms < ? AND s.end_ms > ?)').join(' OR ');
  for (const r of db().all<{ speaker_id: string | null }>(
    `SELECT DISTINCT s.speaker_id FROM transcript_segments s JOIN artifact_versions v ON v.id = s.version_id JOIN artifacts a ON a.id = v.artifact_id
      WHERE a.meeting_id = ? AND a.kind = 'transcript' AND s.speaker_id IS NOT NULL AND (${cond})`,
    [meetingId, ...ranges.flatMap((r) => [r.endMs, r.startMs])],
  )) {
    if (r.speaker_id) ids.add(r.speaker_id);
  }
  return ids;
}

function voiceRowsInRanges(meetingId: string, ranges: RangeMs[]) {
  const out: { table: string; where: string; params: (string | number)[] }[] = [];
  if (!ranges.length) return out;
  const speakers = [...speakersInRanges(meetingId, ranges)];
  for (const t of tablesWithColumn('meeting_id', VOICE_RE)) {
    if (hasColumn(t, 'start_ms') && hasColumn(t, 'end_ms')) {
      const cond = ranges.map(() => '(start_ms < ? AND end_ms > ?)').join(' OR ');
      out.push({ table: t, where: `meeting_id = ? AND (${cond})`, params: [meetingId, ...ranges.flatMap((r) => [r.endMs, r.startMs])] });
    } else if (hasColumn(t, 'speaker_id') && speakers.length) {
      out.push({ table: t, where: `meeting_id = ? AND speaker_id IN (${speakers.map(() => '?').join(',')})`, params: [meetingId, ...speakers] });
    }
  }
  return out;
}

// ───────────── Stage 3: Review Impact (read-only) ─────────────
export interface ImpactPlace {
  key: string;
  label: string;
  count: number;
  outcome: 'redacted' | 'silenced' | 'removed' | 'updated' | 'not_recalled' | 'not_applicable';
  note?: string;
}

export function computeImpact(userId: string, meetingId: string, draft: RedactionDraft) {
  const m = getOwnedMeeting(meetingId, userId, { includeDiscarded: true });
  const p = prepare(m, draft);
  const segs = transcriptSegmentsOfMeeting(m.id);
  const hitSegs = segs.filter((s) => p.wholeKeys.has(s.seg_key) || countMatches(s.text, p.matcher) > 0);
  const versionsHit = new Set(hitSegs.map((s) => s.version_id));
  const byKind = new Map<string, number>();
  for (const v of meetingVersions(m.id)) {
    if (v.kind === 'transcript') continue;
    if (countStored(v.content_json, p.matcher) > 0) byKind.set(v.kind, (byKind.get(v.kind) ?? 0) + 1);
  }
  const audio = meetingAudioAssets(m.id).filter((a) => localRanges(a, p.ranges).length > 0);
  const roles = [...new Set(audio.map((a) => a.role))];
  const anchors = rowsMatching('anchors', 'meeting_id = ?', [m.id], p.matcher);
  const photoOcr = rowsMatching('anchors', "meeting_id = ? AND type = 'photo_moment'", [m.id], p.matcher);
  const actions = rowsMatching('action_items', 'meeting_id = ?', [m.id], p.matcher);
  const thoughts = rowsMatching('personal_notes', 'meeting_id = ?', [m.id], p.matcher);
  const search = db()
    .all<{ title: string; body: string }>('SELECT title, body FROM search_index WHERE meeting_id = ?', [m.id])
    .filter((r) => countMatches(r.body, p.matcher) + countMatches(r.title, p.matcher) > 0).length;
  let chats = 0;
  let other = 0;
  for (const t of otherMeetingTables()) {
    const n = rowsMatching(t, 'meeting_id = ?', [m.id], p.matcher);
    if (/(chat|ask|conversation|copilot)/i.test(t)) chats += n;
    else other += n;
  }
  let voice = 0;
  for (const v of voiceRowsInRanges(m.id, p.ranges)) voice += db().get<{ n: number }>(`SELECT COUNT(*) AS n FROM ${v.table} WHERE ${v.where}`, v.params)?.n ?? 0;
  const shares = countShareRowsForMeeting(m.id);
  const exportsMade = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM exports WHERE meeting_id = ?', [m.id])?.n ?? 0;

  const places: ImpactPlace[] = [
    { key: 'transcripts', label: 'Transcript versions (all)', count: versionsHit.size, outcome: 'redacted', note: hitSegs.length ? `${hitSegs.length} line(s) across every version, including originals.` : undefined },
    { key: 'audio', label: 'Audio files', count: audio.length, outcome: 'silenced', note: roles.length ? `Silence replaces ${p.ranges.length} range(s) in: ${roles.join(', ')}. The timeline length is kept.` : p.ranges.length ? 'No audio file covers these ranges.' : 'No audio range selected — text only.' },
    { key: 'notes', label: 'AI notes versions', count: byKind.get('notes') ?? 0, outcome: 'redacted' },
    { key: 'mindnote', label: 'MindNote versions', count: byKind.get('mindnote') ?? 0, outcome: 'redacted' },
    { key: 'other_ai', label: 'Other AI outputs', count: [...byKind].filter(([k]) => !['notes', 'mindnote'].includes(k)).reduce((s, [, n]) => s + n, 0), outcome: 'redacted' },
    { key: 'search', label: 'Search and AI retrieval entries', count: search, outcome: 'removed', note: 'Removed immediately, then rebuilt from the redacted content.' },
    { key: 'anchors', label: 'Bookmarks, saved passages, pins', count: anchors - photoOcr, outcome: 'redacted' },
    { key: 'photo_ocr', label: 'Photo text (OCR)', count: photoOcr, outcome: 'redacted' },
    { key: 'actions', label: 'Action Center items', count: actions, outcome: 'redacted' },
    { key: 'thoughts', label: 'Your My Thoughts on this meeting', count: thoughts, outcome: 'redacted' },
    { key: 'ai_chats', label: 'AI chats', count: chats, outcome: 'redacted' },
    { key: 'other', label: 'Other linked records', count: other, outcome: 'redacted' },
    { key: 'voice', label: 'Voice examples in these ranges', count: voice, outcome: 'removed' },
    { key: 'recipients', label: 'People and links with access', count: shares, outcome: 'updated', note: 'They will only see the redacted version. Anything they already downloaded cannot be recalled.' },
    { key: 'exports', label: 'Exports and copies already made', count: exportsMade, outcome: 'not_recalled', note: 'External Copy Not Recalled — files outside the app keep the original content.' },
    { key: 'sync', label: 'Other devices', count: 0, outcome: 'not_applicable', note: 'Web app: there are no offline copies to sync.' },
  ];
  const byKey = new Map(currentTranscriptSegments(m).map((s) => [s.segKey, s]));
  const preview = draft.items
    .filter((i) => i.segKey && byKey.has(i.segKey))
    .slice(0, 30)
    .map((i) => {
      const s = byKey.get(i.segKey!)!;
      return { segKey: s.segKey, startMs: s.startMs, before: s.text, after: p.wholeKeys.has(s.segKey) ? REDACTED : scrubText(s.text, p.matcher) };
    });
  return { legalHold: !!m.legal_hold, ranges: p.ranges, places, preview, externalCopies: exportsMade };
}

// ───────────── Text scrubbing (immediate protection + job re-run) ─────────────
function scrubMeetingText(m: MeetingRow, p: Prepared, ownerId: string) {
  const counts: Record<string, number> = {};
  const add = (k: string, n: number) => {
    if (n) counts[k] = (counts[k] ?? 0) + n;
  };
  const affectedArtifacts = new Set<string>();
  db().tx(() => {
    // Every transcript version, including originals (explicit exception).
    for (const s of transcriptSegmentsOfMeeting(m.id)) {
      const whole = p.wholeKeys.has(s.seg_key);
      const text = whole ? REDACTED : scrubText(s.text, p.matcher);
      const words = s.words_json ? (JSON.parse(s.words_json) as Segment['words']) : undefined;
      // Word timings of the selected text go too, even for text-only selections.
      const textRanges = words?.length ? p.matcher.targets.map((t) => wordRangeFor(words, t, 0)).filter((x): x is RangeMs => !!x) : [];
      const newWords = whole ? (words?.length ? [{ w: REDACTED, s: s.start_ms, e: s.end_ms }] : undefined) : scrubWords(words, [...p.ranges, ...textRanges], p.matcher);
      const wordsJson = newWords ? JSON.stringify(newWords) : null;
      if (text !== s.text || wordsJson !== s.words_json) {
        const flags = { ...(s.flags_json ? (JSON.parse(s.flags_json) as Record<string, unknown>) : {}), redacted: true };
        db().run('UPDATE transcript_segments SET text = ?, words_json = ?, flags_json = ? WHERE id = ?', [text, wordsJson, JSON.stringify(flags), s.id]);
        const art = db().get<{ artifact_id: string }>('SELECT artifact_id FROM artifact_versions WHERE id = ?', [s.version_id]);
        if (art) affectedArtifacts.add(art.artifact_id);
        add('segments', 1);
      }
    }
    // Every version of every artifact (notes, MindNote, personal summaries, reports…).
    for (const v of meetingVersions(m.id)) {
      if (v.content_json) {
        const next = scrubStored(v.content_json, p.matcher);
        if (next !== v.content_json) {
          db().run('UPDATE artifact_versions SET content_json = ?, content_hash = ? WHERE id = ?', [next, crypto.createHash('sha256').update(next).digest('hex'), v.id]);
          affectedArtifacts.add(v.artifact_id);
          add(`versions_${v.kind}`, 1);
        }
      }
      if (v.content_path) {
        try {
          const abs = absolutePath(v.content_path);
          const raw = fs.readFileSync(abs, 'utf8');
          const next = scrubStored(raw, p.matcher);
          if (next !== raw) {
            fs.writeFileSync(abs, next);
            affectedArtifacts.add(v.artifact_id);
            add(`files_${v.kind}`, 1);
          }
        } catch {
          /* binary or missing content file */
        }
      }
    }
    const scrub = (s: string) => scrubStored(s, p.matcher);
    add('anchors', scrubRows('anchors', 'meeting_id = ?', [m.id], scrub));
    add('action_items', scrubRows('action_items', 'meeting_id = ?', [m.id], scrub));
    const thoughtsChanged = scrubRows('personal_notes', 'meeting_id = ?', [m.id], scrub);
    add('personal_notes', thoughtsChanged);
    if (thoughtsChanged) {
      for (const n of db().all<{ id: string; owner_id: string; meeting_id: string | null; title: string | null; body: string; kind: string }>(
        'SELECT id, owner_id, meeting_id, title, body, kind FROM personal_notes WHERE meeting_id = ? AND deleted_at IS NULL',
        [m.id],
      )) {
        if (n.kind === 'my_thought') indexThought({ id: n.id, ownerId: n.owner_id, meetingId: n.meeting_id, title: n.title, body: n.body });
      }
    }
    const title = scrubText(m.title, p.matcher);
    if (title !== m.title) {
      db().run('UPDATE meetings SET title = ?, updated_at = ?, row_version = row_version + 1 WHERE id = ?', [title, Date.now(), m.id]);
      add('meeting_title', 1);
    }
    // Other modules' meeting-linked rows (defensive), lineage-linked chat messages / report runs.
    for (const t of otherMeetingTables()) add(t, scrubRows(t, 'meeting_id = ?', [m.id], scrub));
    for (const r of descendants({ kind: 'meeting', id: m.id })) {
      if (r.kind !== 'chat_message' && r.kind !== 'report_run') continue;
      const t = `${r.kind}s`;
      if (tableExists(t) && hasColumn(t, 'id')) add(t, scrubRows(t, 'id = ?', [r.id], scrub));
    }
    // Operational copies: job payloads/results, notifications, outbox, live-event log.
    add('jobs', scrubRows('jobs', 'meeting_id = ?', [m.id], scrub));
    add('notifications', scrubRows('notifications', 'user_id = ?', [ownerId], scrub));
    add('email_outbox', scrubRows('email_outbox', 'related_user_id = ?', [ownerId], scrub));
    add('event_log', scrubRows('event_log', 'user_id = ?', [ownerId], scrub));
    // Search + AI retrieval: dropped now, rebuilt from redacted content by the job.
    removeMeetingDocs(m.id);
  });
  optimiseFts();
  return { counts, affectedArtifacts: [...affectedArtifacts] };
}

// ───────────── Stage 4: Authorise ─────────────
function getRow(id: string) {
  return db().get<RedactionRow>('SELECT * FROM redactions WHERE id = ?', [id]);
}

function setStatus(r: RedactionRow, to: RedactionStatus, actor: string | null, reason: string, extra: Partial<Pick<RedactionRow, 'sealed_json' | 'verification_json' | 'impact_json' | 'completed_at' | 'job_id'>> = {}) {
  recordTransition('redaction', r.id, r.status, to, actor, reason);
  const fields: Record<string, string | number | null> = { status: to, updated_at: Date.now(), ...extra };
  const keys = Object.keys(fields);
  db().run(`UPDATE redactions SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [...keys.map((k) => fields[k]), r.id]);
  publish(r.owner_id, 'artifact.updated', { meetingId: r.meeting_id, redactionId: r.id, status: to });
  return getRow(r.id)!;
}

export function authoriseRedaction(userId: string, meetingId: string, body: z.infer<typeof AuthoriseBody>) {
  rateLimit(`redaction-auth:${userId}`, 8, 15 * 60_000);
  const m = getOwnedMeeting(meetingId, userId, { includeDiscarded: true });
  const user = db().get<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = ?', [userId]);
  // Step-up: password re-entry is required — never a swipe alone (APP05-F003).
  if (!user || !verifyPassword(body.password, user.password_hash)) throw new ApiError(403, 'step_up_failed', 'That password is not correct. Nothing was changed.');
  const busy = db().get<{ id: string }>("SELECT id FROM redactions WHERE meeting_id = ? AND status IN ('protected_cleanup_pending','redaction_in_progress')", [m.id]);
  if (busy) throw conflict('Another redaction for this meeting is still running. Wait for it to finish.');
  const p = prepare(m, body);
  if (!p.matcher.re && !p.wholeKeys.size && !p.ranges.length) throw new ApiError(400, 'nothing_selected', 'Select something to redact.');

  const id = newId();
  const t = Date.now();
  const sealed = seal(JSON.stringify({ targets: p.targets, wholeKeys: [...p.wholeKeys] }), aad(id));
  db().run(
    `INSERT INTO redactions (id, owner_id, meeting_id, status, reason, ranges_json, item_count, sealed_json, authorised_by, auth_method, created_at, updated_at)
     VALUES (?, ?, ?, 'protected_cleanup_pending', ?, ?, ?, ?, ?, 'password', ?, ?)`,
    [id, userId, m.id, body.reason, JSON.stringify(p.ranges), body.items.length, JSON.stringify(sealed), userId, t, t],
  );
  recordTransition('redaction', id, null, 'protected_cleanup_pending', userId, 'authorised');
  const sources = body.items.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.source]: (acc[i.source] ?? 0) + 1 }), {});
  audit({
    userId,
    action: 'redaction.authorised',
    targetKind: 'meeting',
    targetId: m.id,
    data: { redactionId: id, reason: body.reason, items: body.items.length, ranges: p.ranges.map((r) => [r.startMs, r.endMs]), method: 'password', sources },
  });

  const row = getRow(id)!;
  if (m.legal_hold) {
    // A legal hold preserves content: nothing is changed (Restricted by Retention Policy).
    setStatus(row, 'restricted_by_retention_policy', userId, 'legal_hold', { sealed_json: null, completed_at: t });
    return { redaction: publicView(getRow(id)!), restricted: true };
  }
  // Immediate protection: every stored text copy is scrubbed now; search entries dropped.
  const protection = scrubMeetingText(m, p, userId);
  db().run('UPDATE redactions SET impact_json = ? WHERE id = ?', [JSON.stringify({ protection: protection.counts, affectedArtifacts: protection.affectedArtifacts, versionsCreated: false }), id]);
  const job = enqueue({ kind: REDACTION_JOB, userId, meetingId: m.id, lane: 'media', priorityBoost: 30, payload: { redactionId: id }, idempotencyKey: `redaction:${id}` });
  db().run('UPDATE redactions SET job_id = ? WHERE id = ?', [job.id, id]);
  return { redaction: publicView(getRow(id)!), restricted: false };
}

export function retryRedaction(userId: string, redactionId: string) {
  const r = getRow(redactionId);
  if (!r || r.owner_id !== userId) throw notFound('Redaction not found');
  if (r.status !== 'review_required') throw conflict('Only a redaction that needs review can be retried.');
  if (!r.sealed_json) throw conflict('This redaction can no longer be retried. Start a new one.');
  const job = enqueue({ kind: REDACTION_JOB, userId, meetingId: r.meeting_id, lane: 'media', priorityBoost: 30, payload: { redactionId: r.id }, idempotencyKey: `redaction:${r.id}:retry:${Date.now()}` });
  db().run('UPDATE redactions SET job_id = ? WHERE id = ?', [job.id, r.id]);
  return publicView(getRow(r.id)!);
}

// ───────────── Job: full redaction + verification ─────────────
function createRedactionVersions(m: MeetingRow, artifactIds: string[], userId: string) {
  let created = 0;
  for (const aid of artifactIds) {
    const art = getArtifact(aid);
    if (!art?.current_version_id) continue;
    const cur = getVersion(art.current_version_id);
    if (!cur) continue;
    const content = versionContent<Record<string, unknown>>(cur) ?? {};
    const next =
      art.kind === 'transcript'
        ? { ...(content as unknown as TranscriptContent), kind: 'redaction', notes: [...(((content as unknown as TranscriptContent).notes ?? []) as string[]), 'Sensitive content redacted'] }
        : content;
    const v = createVersion({ artifactId: art.id, origin: 'redaction', content: next, createdBy: userId, engine: cur.engine, templateVersionId: cur.template_version_id, label: 'Redaction applied', sources: [] });
    if (art.kind === 'transcript') {
      copySegments(cur.id, v.id);
      if (m.primary_transcript_version_id === cur.id) db().run('UPDATE meetings SET primary_transcript_version_id = ?, updated_at = ? WHERE id = ?', [v.id, Date.now(), m.id]);
    }
    if (art.published_version_id === cur.id) publishVersion(art.id, v.id);
    if (art.kind === 'notes' && m.published_notes_version_id === cur.id) db().run('UPDATE meetings SET published_notes_version_id = ? WHERE id = ?', [v.id, m.id]);
    created++;
  }
  return created;
}

export function verifyText(m: MeetingRow, p: Prepared) {
  let remaining = 0;
  const where: Record<string, number> = {};
  const add = (k: string, n: number) => {
    if (n) {
      remaining += n;
      where[k] = (where[k] ?? 0) + n;
    }
  };
  for (const s of transcriptSegmentsOfMeeting(m.id)) {
    if (p.wholeKeys.has(s.seg_key) && s.text !== REDACTED) add('transcript_segments', 1);
    add('transcript_segments', countMatches(s.text, p.matcher) + countStored(s.words_json, p.matcher));
  }
  for (const v of meetingVersions(m.id)) add(`versions_${v.kind}`, countStored(v.content_json, p.matcher));
  add('anchors', rowsMatching('anchors', 'meeting_id = ?', [m.id], p.matcher));
  add('action_items', rowsMatching('action_items', 'meeting_id = ?', [m.id], p.matcher));
  add('personal_notes', rowsMatching('personal_notes', 'meeting_id = ?', [m.id], p.matcher));
  add('meeting_title', countMatches(getMeeting(m.id)?.title, p.matcher));
  for (const table of ['search_index', 'search_exact']) {
    for (const r of db().all<{ title: string; body: string }>(`SELECT title, body FROM ${table} WHERE meeting_id = ?`, [m.id])) add(table, countMatches(r.body, p.matcher) + countMatches(r.title, p.matcher));
  }
  for (const r of db().all<{ title: string; body: string }>('SELECT title, body FROM thoughts_index WHERE meeting_id = ?', [m.id])) add('thoughts_index', countMatches(r.body, p.matcher) + countMatches(r.title, p.matcher));
  for (const t of otherMeetingTables()) add(t, rowsMatching(t, 'meeting_id = ?', [m.id], p.matcher));
  return { remaining, where };
}

export async function runRedactionJob(redactionId: string, ctx: { progress?: (p: number, stage: string) => void; signal?: AbortSignal } = {}) {
  const progress = ctx.progress ?? (() => {});
  let r = getRow(redactionId);
  if (!r) return { result: 'missing' as const };
  if (['verified_redaction', 'external_copy_not_recalled', 'restricted_by_retention_policy'].includes(r.status)) return { result: 'done' as const };
  const m = getMeeting(r.meeting_id);
  if (!m) return { result: 'meeting_deleted' as const };
  const sealedJson = r.sealed_json;
  if (!sealedJson) throw new Error('redaction_targets_missing');
  r = setStatus(r, 'redaction_in_progress', null, 'job_started');
  const secret = JSON.parse(unseal(JSON.parse(sealedJson), aad(r.id))) as { targets: string[]; wholeKeys: string[] };
  const p: Prepared = { matcher: buildMatcher(secret.targets), wholeKeys: new Set(secret.wholeKeys), ranges: JSON.parse(r.ranges_json) as RangeMs[] };
  const impact = (r.impact_json ? JSON.parse(r.impact_json) : {}) as { protection?: Record<string, number>; affectedArtifacts?: string[]; versionsCreated?: boolean };

  // 1. Re-run text scrubbing (idempotent; catches anything written since authorisation).
  progress(0.05, 'Redacting every text version');
  const again = scrubMeetingText(m, p, r.owner_id);
  const affected = [...new Set([...(impact.affectedArtifacts ?? []), ...again.affectedArtifacts])];
  // 2. New "redaction" versions so history shows the change (once per redaction).
  let versionsCreated = 0;
  if (!impact.versionsCreated) {
    versionsCreated = createRedactionVersions(getMeeting(m.id)!, affected, r.owner_id);
    impact.versionsCreated = true;
    impact.affectedArtifacts = affected;
    db().run('UPDATE redactions SET impact_json = ? WHERE id = ?', [JSON.stringify(impact), r.id]);
  }

  // 3. Audio: silence on every audio asset, originals included.
  const assets = meetingAudioAssets(m.id);
  let silenced = 0;
  const audioErrors: string[] = [];
  for (let i = 0; i < assets.length && p.ranges.length; i++) {
    progress(0.15 + (0.55 * i) / Math.max(1, assets.length), 'Silencing audio');
    const a = assets[i];
    const already = (() => {
      try {
        return ((JSON.parse(a.data_json ?? '{}') as { redactionIds?: string[] }).redactionIds ?? []).includes(r!.id);
      } catch {
        return false;
      }
    })();
    if (already) continue;
    try {
      const res = await silenceAsset(a, p.ranges, r.id, ctx.signal);
      if (res.changed) silenced++;
    } catch (err) {
      log.errorOf('redaction.audio_failed', err, { redactionId: r.id, assetId: a.id });
      audioErrors.push(a.id);
    }
  }

  // 4. Meeting-derived voice examples inside the ranges.
  let voiceRemoved = 0;
  for (const v of voiceRowsInRanges(m.id, p.ranges)) voiceRemoved += Number(db().run(`DELETE FROM ${v.table} WHERE ${v.where}`, v.params).changes);

  // 5. Search + AI retrieval rebuilt from redacted content.
  progress(0.75, 'Rebuilding search');
  reindexMeeting(m.id);
  optimiseFts();

  // 6. Verification: re-scan text for removed strings; re-check audio RMS inside the ranges.
  progress(0.85, 'Verifying');
  const text = verifyText(getMeeting(m.id)!, p);
  let audioChecked = 0;
  let audioFailed = audioErrors.length;
  let worstDb = -Infinity;
  for (const a of meetingAudioAssets(m.id)) {
    if (!localRanges(a, p.ranges).length) continue;
    try {
      const v = await verifyAssetSilence(a, p.ranges);
      audioChecked += v.checked;
      audioFailed += v.failed;
      worstDb = Math.max(worstDb, v.worstDb);
    } catch {
      audioFailed++;
    }
  }
  const externalCopies = (db().get<{ n: number }>('SELECT COUNT(*) AS n FROM exports WHERE meeting_id = ? AND created_at <= ?', [m.id, r.created_at])?.n ?? 0) + countShareRowsForMeeting(m.id);
  const verification = {
    textRemaining: text.remaining,
    textRemainingWhere: Object.keys(text.where),
    audioAssets: assets.length,
    audioSilenced: silenced,
    audioChecked,
    audioFailed,
    worstDb: Number.isFinite(worstDb) ? Math.round(worstDb) : null,
    versionsCreated,
    voiceRemoved,
    externalCopies,
    textChanges: { ...(impact.protection ?? {}) },
  };
  r = getRow(r.id)!;
  if (text.remaining === 0 && audioFailed === 0) {
    // Verified: the sealed targets are erased — nothing of the removed content remains anywhere.
    r = setStatus(r, 'verified_redaction', null, 'verified', { verification_json: JSON.stringify(verification), sealed_json: null, completed_at: Date.now() });
    if (externalCopies > 0) r = setStatus(r, 'external_copy_not_recalled', null, 'external_copies_exist');
  } else {
    r = setStatus(r, 'review_required', null, 'verification_failed', { verification_json: JSON.stringify(verification) });
  }
  audit({
    userId: r.owner_id,
    actorId: null,
    action: 'redaction.completed',
    targetKind: 'meeting',
    targetId: m.id,
    data: { redactionId: r.id, status: r.status, textRemaining: text.remaining, audioSilenced: silenced, audioFailed, versionsCreated, voiceRemoved, externalCopies },
  });
  progress(1, 'Done');
  return { result: r.status, verification };
}

// ───────────── Stage 5: status views (never the removed content) ─────────────
export function publicView(r: RedactionRow) {
  const job = r.job_id ? db().get<{ status: string; progress: number | null; stage: string | null; last_error_hint: string | null }>('SELECT status, progress, stage, last_error_hint FROM jobs WHERE id = ?', [r.job_id]) : null;
  return {
    id: r.id,
    meetingId: r.meeting_id,
    status: r.status,
    reason: r.reason,
    ranges: JSON.parse(r.ranges_json) as RangeMs[],
    itemCount: r.item_count,
    verification: r.verification_json ? (JSON.parse(r.verification_json) as Record<string, unknown>) : null,
    canRetry: r.status === 'review_required' && !!r.sealed_json,
    job: job ? { status: job.status, progress: job.progress, stage: job.stage, hint: job.last_error_hint } : null,
    createdAt: r.created_at,
    completedAt: r.completed_at,
  };
}

export function listRedactions(userId: string, meetingId: string) {
  getOwnedMeeting(meetingId, userId, { includeDiscarded: true });
  return db().all<RedactionRow>('SELECT * FROM redactions WHERE meeting_id = ? AND owner_id = ? ORDER BY created_at DESC', [meetingId, userId]).map(publicView);
}

export function getRedaction(userId: string, redactionId: string) {
  const r = getRow(redactionId);
  if (!r || r.owner_id !== userId) throw notFound('Redaction not found');
  return publicView(r);
}


/** After an unexpected job failure: content stays protected (text already scrubbed); owner can retry. */
export function markReviewRequired(redactionId: string, code: string) {
  const r = getRow(redactionId);
  if (!r || r.status !== 'redaction_in_progress') return;
  setStatus(r, 'review_required', null, code, { verification_json: JSON.stringify({ error: code }) });
}
