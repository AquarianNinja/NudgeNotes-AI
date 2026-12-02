import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { ApiError, conflict, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { getMeeting, updateMeeting, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { descendants, removeEdgesFor, type Ref } from '@/server/services/cs02-core/lineage';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { absolutePath, deleteAssetFile, mediaRoot, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { indexThought, removeThought } from '@/server/services/cs11-knowledge/index-writer';
import * as accessPolicy from '@/server/services/cs15-access/policy';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { publish } from '@/server/lib/events';
import { hasColumn, optimiseFts, releaseForeignKeys, revokeShareRowsForMeeting, sweepMeetingReferences, tableExists, tablesWithColumn, type RevokeReport } from './defensive';
import { AI_CHAT_TABLE_RE, SWEEP_EXCLUDE, VOICE_TABLE_RE, independentCopies, meetingInventory } from './inventory';
import { reindexMeeting, removeFromSearch } from './search-sync';
import { audit } from './audit';

/**
 * Meeting deletion lifecycle (APP01-F060, F060.1, F060.2) on the `deletion` state machine (X-05):
 *   active → recently_discarded → (restored → active) | permanent_removal_pending → permanently_deleted
 *   legal hold → removal_restricted.
 * Discard: mandatory confirmation (UI), removed from search / AI retrieval / Action Center, shares
 * revoked immediately. Restore: private, revoked access is never reinstated. Purge (`lifecycle.purge`)
 * walks the lineage graph (X-13) and deletes files and rows; `PRAGMA secure_delete` is ON.
 */
export const PURGE_JOB = 'lifecycle.purge';
export const SWEEP_JOB = 'lifecycle.sweep';
const DAY = 86_400_000;

export type DeletionState = 'active' | 'recently_discarded' | 'restored' | 'permanent_removal_pending' | 'permanently_deleted' | 'removal_restricted';

function now() {
  return Date.now();
}

function upsertRecord(meetingId: string, ownerId: string, patch: Record<string, string | number | null>) {
  const exists = db().get('SELECT 1 FROM lifecycle_records WHERE meeting_id = ?', [meetingId]);
  if (!exists) {
    db().run('INSERT INTO lifecycle_records (meeting_id, owner_id, state, updated_at) VALUES (?, ?, ?, ?)', [meetingId, ownerId, String(patch.state ?? 'active'), now()]);
  }
  const keys = Object.keys(patch);
  if (keys.length) {
    db().run(`UPDATE lifecycle_records SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE meeting_id = ?`, [...keys.map((k) => patch[k]), now(), meetingId]);
  }
}

export function lifecycleRecord(meetingId: string) {
  return db().get<{
    meeting_id: string;
    owner_id: string;
    state: DeletionState;
    include_thoughts: number;
    discarded_at: number | null;
    purge_after: number | null;
    restored_at: number | null;
    purge_requested_at: number | null;
    purged_at: number | null;
    revoked_json: string | null;
    summary_json: string | null;
    restriction: string | null;
  }>('SELECT * FROM lifecycle_records WHERE meeting_id = ?', [meetingId]);
}

/** Validate + record + apply a deletion-machine transition (X-05). */
function transition(m: MeetingRow, to: DeletionState, actor: string | null, reason: string, extra: Partial<Pick<MeetingRow, 'discarded_at' | 'purge_after'>> = {}) {
  const from = (m.lifecycle_state || 'active') as DeletionState;
  recordTransition('deletion', m.id, from, to, actor, reason);
  const stored = to === 'restored' ? 'active' : to; // "Restored" is a momentary status; the row returns to active.
  const updated = updateMeeting(m.id, { lifecycle_state: stored, ...extra });
  upsertRecord(m.id, m.owner_id, { state: to });
  return updated;
}

function ownedAnyState(userId: string, meetingId: string) {
  const m = getMeeting(meetingId);
  if (!m || m.owner_id !== userId) throw notFound('Meeting not found');
  return m;
}

/**
 * Revoke every access path: the CS-15 policy (`revokeAllForMeeting` — grants, public links,
 * recipients' notes) plus any other grant table found defensively. Never reinstated by restore.
 */
export function revokeAllAccess(meetingId: string, reason: string): { policy: boolean; rows: number; tables: RevokeReport[] } {
  let viaPolicy = false;
  let rows = 0;
  const fn = (accessPolicy as unknown as Record<string, unknown>).revokeAllForMeeting;
  if (typeof fn === 'function') {
    try {
      const r = (fn as (id: string, reason: string) => { grants?: number; links?: number } | undefined)(meetingId, reason);
      rows += (r?.grants ?? 0) + (r?.links ?? 0);
      viaPolicy = true;
    } catch (err) {
      log.errorOf('lifecycle.policy_revoke_failed', err, { meetingId });
    }
  }
  const tables = revokeShareRowsForMeeting(meetingId, Date.now(), { skipPolicyTables: viaPolicy });
  rows += tables.reduce((s, t) => s + t.rows, 0);
  return { policy: viaPolicy, rows, tables };
}

function activeRecording(meetingId: string) {
  return !!db().get("SELECT 1 FROM recording_sessions WHERE meeting_id = ? AND state IN ('recording','paused','interrupted') LIMIT 1", [meetingId]);
}

// ───────────── Discard (APP01-F060, F060.1) ─────────────
export function discardMeeting(userId: string, meetingId: string, opts: { includeThoughts?: boolean; reason?: 'user' | 'short_recording' | 'bulk' } = {}) {
  const m = ownedAnyState(userId, meetingId);
  if (m.lifecycle_state === 'recently_discarded') return { state: 'recently_discarded' as const, purgeAfter: m.purge_after, revoked: 0 };
  if (m.lifecycle_state !== 'active') throw conflict('This meeting is already being removed.');
  if (activeRecording(m.id)) throw new ApiError(409, 'recording_active', 'Stop the recording before discarding this meeting.');
  const days = getSettings(userId).recentlyDiscardedDays;
  const at = now();
  const purgeAfter = at + days * DAY;
  const revoked = db().tx(() => {
    transition(m, 'recently_discarded', userId, opts.reason ?? 'user', { discarded_at: at, purge_after: purgeAfter });
    // Removed from search and AI retrieval, and hidden from the Action Center (APP01-F060.2).
    removeFromSearch(m.id);
    db().run('UPDATE action_items SET lifecycle_hidden_at = ? WHERE meeting_id = ? AND lifecycle_hidden_at IS NULL', [at, m.id]);
    // Shared links revoked on entering Recently Discarded; never reinstated by restore.
    const r = revokeAllAccess(m.id, 'meeting_discarded');
    const total = r.rows;
    upsertRecord(m.id, userId, {
      include_thoughts: opts.includeThoughts ? 1 : 0,
      discarded_at: at,
      purge_after: purgeAfter,
      restored_at: null,
      revoked_json: JSON.stringify({ viaPolicy: r.policy, rows: total, tables: r.tables.map((t) => ({ table: t.table, rows: t.rows })) }),
    });
    return total;
  });
  enqueue({ kind: PURGE_JOB, userId, meetingId: m.id, lane: 'maintenance', runAfter: purgeAfter, payload: { meetingId: m.id }, idempotencyKey: `purge:${m.id}:${at}` });
  audit({ userId, action: 'meeting.discarded', targetKind: 'meeting', targetId: m.id, data: { days, revokedShares: revoked, reason: opts.reason ?? 'user' } });
  return { state: 'recently_discarded' as const, purgeAfter, revoked };
}

// ───────────── Restore (APP01-F060.2) ─────────────
export function restoreMeeting(userId: string, meetingId: string) {
  const m = ownedAnyState(userId, meetingId);
  if (m.lifecycle_state === 'active') return { state: 'active' as const };
  if (m.lifecycle_state !== 'recently_discarded' && m.lifecycle_state !== 'removal_restricted') throw conflict('This meeting can no longer be restored.');
  db().tx(() => {
    if (m.lifecycle_state === 'recently_discarded') {
      transition(m, 'restored', userId, 'restore', { discarded_at: null, purge_after: null });
      recordTransition('deletion', m.id, 'restored', 'active', userId, 'restore');
    } else {
      transition(m, 'active', userId, 'restore', { discarded_at: null, purge_after: null });
    }
    upsertRecord(m.id, userId, { state: 'active', restored_at: now(), discarded_at: null, purge_after: null });
    db().run('UPDATE action_items SET lifecycle_hidden_at = NULL WHERE meeting_id = ?', [m.id]);
    // Returns PRIVATE: revoked grants stay revoked; any sharing flag on the meeting is reset.
    if (hasColumn('meetings', 'visibility')) db().run("UPDATE meetings SET visibility = 'private' WHERE id = ?", [m.id]);
    if (hasColumn('meetings', 'is_shared')) db().run('UPDATE meetings SET is_shared = 0 WHERE id = ?', [m.id]);
    db().run(`UPDATE jobs SET status = 'cancelled', updated_at = ? WHERE kind = ? AND meeting_id = ? AND status IN ('pending','waiting')`, [now(), PURGE_JOB, m.id]);
  });
  reindexMeeting(m.id);
  audit({ userId, action: 'meeting.restored', targetKind: 'meeting', targetId: m.id, data: { private: true } });
  return { state: 'active' as const };
}

// ───────────── Permanent deletion (second confirmation in UI) ─────────────
export function requestPermanentDeletion(userId: string, meetingIds: string[], opts: { includeThoughts?: boolean } = {}) {
  const queued: string[] = [];
  const restricted: string[] = [];
  for (const id of meetingIds) {
    const m = ownedAnyState(userId, id);
    if (m.legal_hold) {
      // Legal holds are respected (APP01-F060.2): Removal Restricted, nothing deleted.
      if (m.lifecycle_state !== 'removal_restricted') {
        db().tx(() => {
          const cur = m.lifecycle_state === 'active' ? transition(m, 'recently_discarded', userId, 'permanent_request', { discarded_at: now(), purge_after: null }) : m;
          transition(cur, 'removal_restricted', userId, 'legal_hold');
          upsertRecord(id, userId, { restriction: 'legal_hold' });
        });
        if (m.lifecycle_state === 'active') {
          removeFromSearch(id);
          revokeAllAccess(id, 'permanent_deletion_requested');
        }
      }
      restricted.push(id);
      continue;
    }
    if (m.lifecycle_state === 'permanent_removal_pending') {
      queued.push(id);
      continue;
    }
    if (m.lifecycle_state !== 'active' && m.lifecycle_state !== 'recently_discarded' && m.lifecycle_state !== 'removal_restricted') continue;
    db().tx(() => {
      let cur = m;
      if (cur.lifecycle_state === 'removal_restricted') cur = transition(cur, 'recently_discarded', userId, 'hold_lifted');
      transition(cur, 'permanent_removal_pending', userId, 'user_permanent');
      upsertRecord(id, userId, { include_thoughts: opts.includeThoughts ? 1 : 0, purge_requested_at: now(), restriction: null });
      db().run('UPDATE action_items SET lifecycle_hidden_at = COALESCE(lifecycle_hidden_at, ?) WHERE meeting_id = ?', [now(), id]);
    });
    if (m.lifecycle_state === 'active') {
      removeFromSearch(id);
      revokeAllAccess(id, 'permanent_deletion_requested');
    }
    enqueue({ kind: PURGE_JOB, userId, meetingId: id, lane: 'maintenance', payload: { meetingId: id, requested: true }, idempotencyKey: `purge:${id}:now:${now()}` });
    audit({ userId, action: 'meeting.permanent_deletion_requested', targetKind: 'meeting', targetId: id, data: { includeThoughts: !!opts.includeThoughts } });
    queued.push(id);
  }
  return { queued, restricted };
}

// ───────────── Purge (walks the lineage graph, X-13) ─────────────
export interface PurgeSummary {
  files: number;
  bytes: number;
  rows: Record<string, number>;
  lineageRefs: number;
  thoughts: 'kept_unlinked' | 'deleted';
  thoughtsCount: number;
  independentCopiesKept: number;
  unlinkedRefs: number;
}

export function purgeMeeting(meetingId: string, opts: { includeThoughts: boolean; actor: string | null; currentJobId?: string; onProgress?: (p: number, stage: string) => void }): PurgeSummary | null {
  const m = getMeeting(meetingId);
  if (!m) return null;
  const progress = opts.onProgress ?? (() => {});
  const refs = descendants({ kind: 'meeting', id: m.id });
  progress(0.1, 'Walking lineage');

  // Which descendants belong to this meeting (deleted) vs. independent copies (kept, unlinked).
  const ownArtifacts = new Set(db().all<{ id: string }>('SELECT id FROM artifacts WHERE meeting_id = ?', [m.id]).map((r) => r.id));
  const ownVersions = new Set(
    db().all<{ id: string }>('SELECT v.id FROM artifact_versions v JOIN artifacts a ON a.id = v.artifact_id WHERE a.meeting_id = ?', [m.id]).map((r) => r.id),
  );
  const copies = independentCopies(m.id);
  const assets = db().all<MediaAssetRow>('SELECT * FROM media_assets WHERE meeting_id = ?', [m.id]);
  const assetIds = new Set(assets.map((a) => a.id));
  for (const r of refs) {
    if (r.kind === 'media_asset' && !assetIds.has(r.id)) {
      const a = db().get<MediaAssetRow>('SELECT * FROM media_assets WHERE id = ?', [r.id]);
      if (a && (a.meeting_id === m.id || a.meeting_id === null)) {
        assets.push(a);
        assetIds.add(a.id);
      }
    }
  }
  const deletedRefs: Ref[] = [{ kind: 'meeting', id: m.id }];
  const unlinkedRefs: Ref[] = [];
  for (const r of refs) {
    const own =
      (r.kind === 'artifact' && (ownArtifacts.has(r.id) || !db().get('SELECT 1 FROM artifacts WHERE id = ?', [r.id]))) ||
      (r.kind === 'artifact_version' && (ownVersions.has(r.id) || !db().get('SELECT 1 FROM artifact_versions WHERE id = ?', [r.id]))) ||
      (r.kind === 'media_asset' && assetIds.has(r.id)) ||
      ['anchor', 'segment', 'action_item', 'voice_example', 'export', 'share'].includes(r.kind);
    (own ? deletedRefs : unlinkedRefs).push(r);
  }

  // 1. Files (media + version content files + peaks).
  let files = 0;
  let bytes = 0;
  for (const a of assets) {
    try {
      bytes += fs.statSync(absolutePath(a.path)).size;
    } catch {
      /* gone */
    }
    deleteAssetFile(a);
    files++;
  }
  for (const v of db().all<{ content_path: string | null }>(
    'SELECT v.content_path FROM artifact_versions v JOIN artifacts a ON a.id = v.artifact_id WHERE a.meeting_id = ? AND v.content_path IS NOT NULL',
    [m.id],
  )) {
    try {
      fs.rmSync(absolutePath(v.content_path!), { force: true });
      files++;
    } catch {
      /* outside media root or gone */
    }
  }
  progress(0.4, 'Deleting files');

  const rows: Record<string, number> = {};
  const count = (k: string, nRows: number | bigint) => {
    if (Number(nRows)) rows[k] = (rows[k] ?? 0) + Number(nRows);
  };
  let thoughtsCount = 0;

  db().tx(() => {
    // 2. My Thoughts: kept + unlinked by default; deleted only by owner choice (APP01-F060.2).
    const notes = db().all<{ id: string; owner_id: string; title: string | null; body: string }>(
      'SELECT id, owner_id, title, body FROM personal_notes WHERE meeting_id = ?',
      [m.id],
    );
    thoughtsCount = notes.length;
    if (opts.includeThoughts) {
      for (const n of notes) removeThought(n.id);
      count('personal_notes', db().run('DELETE FROM personal_notes WHERE meeting_id = ?', [m.id]).changes);
    } else {
      count('personal_notes_unlinked', db().run('UPDATE personal_notes SET meeting_id = NULL, linked_kind = NULL, linked_id = NULL, t_ms = NULL, updated_at = ? WHERE meeting_id = ?', [now(), m.id]).changes);
      for (const n of notes) indexThought({ id: n.id, ownerId: n.owner_id, meetingId: null, title: n.title, body: n.body });
    }
    for (const r of refs.filter((x) => x.kind === 'personal_note')) {
      if (opts.includeThoughts) continue;
      db().run('UPDATE personal_notes SET linked_kind = NULL, linked_id = NULL WHERE id = ? AND linked_id IS NOT NULL', [r.id]);
    }

    // 3. Voice examples derived from this meeting (APP01-F060.2).
    const voiceIds = refs.filter((r) => r.kind === 'voice_example').map((r) => r.id);
    for (const t of tablesWithColumn('meeting_id', VOICE_TABLE_RE)) {
      try {
        count(t, db().run(`DELETE FROM ${t} WHERE meeting_id = ?`, [m.id]).changes);
      } catch {
        /* FK ordering handled by sweep */
      }
    }
    if (voiceIds.length) {
      for (const t of ['voice_examples', 'voice_samples', 'voice_profile_samples'].filter(tableExists)) {
        for (const id of voiceIds) count(t, db().run(`DELETE FROM ${t} WHERE id = ?`, [id]).changes);
      }
    }

    // 4. Shares (again — belt and braces), exports records, redaction records, AI chats.
    revokeAllAccess(m.id, 'meeting_deleted');
    count('exports', db().run('DELETE FROM exports WHERE meeting_id = ?', [m.id]).changes);
    count('redactions', db().run('DELETE FROM redactions WHERE meeting_id = ?', [m.id]).changes);
    for (const t of tablesWithColumn('meeting_id', AI_CHAT_TABLE_RE)) {
      try {
        count(t, db().run(`DELETE FROM ${t} WHERE meeting_id = ?`, [m.id]).changes);
      } catch {
        /* swept below */
      }
    }

    // 5. Search + AI retrieval, notifications that link to the meeting, transient event payloads.
    removeFromSearch(m.id);
    count('notifications', db().run("DELETE FROM notifications WHERE user_id = ? AND link LIKE '%' || ? || '%'", [m.owner_id, m.id]).changes);
    count('event_log', db().run("DELETE FROM event_log WHERE user_id = ? AND payload_json LIKE '%' || ? || '%'", [m.owner_id, m.id]).changes);
    const jobIds = db().all<{ id: string }>("SELECT id FROM jobs WHERE meeting_id = ? AND id <> ? AND status <> 'running'", [m.id, opts.currentJobId ?? '']).map((r) => r.id);
    for (const id of jobIds) db().run('DELETE FROM job_events WHERE job_id = ?', [id]);
    count('jobs', db().run("DELETE FROM jobs WHERE meeting_id = ? AND id <> ? AND status <> 'running'", [m.id, opts.currentJobId ?? '']).changes);

    // 6. Release FKs from other modules' tables, then delete this meeting's own rows explicitly
    //    (nullable meeting_id columns would otherwise only be unlinked by the generic sweep).
    const ids = (sql: string) => db().all<{ id: string }>(sql, [m.id]).map((r) => r.id);
    const versionIds = [...ownVersions];
    const segmentIds = versionIds.length ? ids('SELECT s.id FROM transcript_segments s JOIN artifact_versions v ON v.id = s.version_id JOIN artifacts a ON a.id = v.artifact_id WHERE a.meeting_id = ?') : [];
    releaseForeignKeys('transcript_segments', segmentIds);
    releaseForeignKeys('artifact_versions', versionIds);
    releaseForeignKeys('artifacts', [...ownArtifacts]);
    releaseForeignKeys('media_assets', [...assetIds]);
    releaseForeignKeys('anchors', ids('SELECT id FROM anchors WHERE meeting_id = ?'));
    releaseForeignKeys('action_items', ids('SELECT id FROM action_items WHERE meeting_id = ?'));
    releaseForeignKeys('speakers', ids('SELECT id FROM speakers WHERE meeting_id = ?'));
    count('anchors', db().run('DELETE FROM anchors WHERE meeting_id = ?', [m.id]).changes);
    count('action_items', db().run('DELETE FROM action_items WHERE meeting_id = ?', [m.id]).changes);
    count('artifacts', db().run('DELETE FROM artifacts WHERE meeting_id = ?', [m.id]).changes);
    for (const id of assetIds) count('media_assets', db().run('DELETE FROM media_assets WHERE id = ?', [id]).changes);
    count('upload_sessions', db().run('DELETE FROM upload_sessions WHERE meeting_id = ?', [m.id]).changes);

    // 7. Other modules' rows (defensive: delete required refs, unlink optional refs).
    for (const r of sweepMeetingReferences(m.id, SWEEP_EXCLUDE)) count(`${r.table}${r.mode === 'unlinked' ? '_unlinked' : ''}`, r.rows);
    releaseForeignKeys('meetings', [m.id]);

    // 8. Lineage: drop every edge touching a deleted node; independent copies stay, unlinked.
    for (const r of deletedRefs) removeEdgesFor(r);

    // 9. The meeting row itself → FK cascades (sessions, channels, gaps, speakers, speaker keys).
    count('meetings', db().run('DELETE FROM meetings WHERE id = ?', [m.id]).changes);
  });
  progress(0.85, 'Removing records');

  // 10. Remove the meeting's media folder entirely.
  try {
    const dir = path.join(mediaRoot(), m.owner_id, m.id);
    if (dir.startsWith(path.resolve(mediaRoot()) + path.sep)) fs.rmSync(dir, { recursive: true, force: true });
  } catch (err) {
    log.errorOf('lifecycle.media_dir_remove_failed', err, { meetingId: m.id });
  }
  optimiseFts();

  return {
    files,
    bytes,
    rows,
    lineageRefs: refs.length,
    thoughts: opts.includeThoughts ? 'deleted' : 'kept_unlinked',
    thoughtsCount,
    independentCopiesKept: copies.length,
    unlinkedRefs: unlinkedRefs.length,
  };
}

/** Job body for `lifecycle.purge` — idempotent: stale jobs for restored or not-yet-due meetings skip. */
export function runPurge(meetingId: string, ctx: { jobId?: string; onProgress?: (p: number, stage: string) => void } = {}) {
  const m = getMeeting(meetingId);
  if (!m) return { result: 'already_deleted' as const };
  const rec = lifecycleRecord(meetingId);
  if (m.lifecycle_state === 'active') return { result: 'skipped_active' as const };
  if (m.lifecycle_state === 'recently_discarded' && (m.purge_after ?? 0) > now()) {
    enqueue({ kind: PURGE_JOB, userId: m.owner_id, meetingId, lane: 'maintenance', runAfter: m.purge_after!, payload: { meetingId }, idempotencyKey: `purge:${meetingId}:${m.purge_after}` });
    return { result: 'not_due' as const };
  }
  if (m.legal_hold) {
    if (m.lifecycle_state !== 'removal_restricted') {
      db().tx(() => {
        transition(m, 'removal_restricted', null, 'legal_hold');
        upsertRecord(m.id, m.owner_id, { restriction: 'legal_hold' });
      });
    }
    audit({ userId: m.owner_id, actorId: null, action: 'meeting.removal_restricted', targetKind: 'meeting', targetId: m.id, data: { reason: 'legal_hold' } });
    return { result: 'restricted' as const };
  }
  let cur = m;
  if (cur.lifecycle_state === 'removal_restricted') cur = transition(cur, 'recently_discarded', null, 'hold_lifted');
  if (cur.lifecycle_state !== 'permanent_removal_pending') cur = transition(cur, 'permanent_removal_pending', null, 'retention_elapsed');
  const summary = purgeMeeting(meetingId, { includeThoughts: !!rec?.include_thoughts, actor: null, currentJobId: ctx.jobId, onProgress: ctx.onProgress });
  recordTransition('deletion', meetingId, 'permanent_removal_pending', 'permanently_deleted', null, 'purged');
  upsertRecord(meetingId, m.owner_id, { state: 'permanently_deleted', purged_at: now(), summary_json: JSON.stringify(summary) });
  audit({
    userId: m.owner_id,
    actorId: null,
    action: 'meeting.permanently_deleted',
    targetKind: 'meeting',
    targetId: meetingId,
    data: { files: summary?.files ?? 0, bytes: summary?.bytes ?? 0, lineageRefs: summary?.lineageRefs ?? 0, thoughts: summary?.thoughts ?? 'kept_unlinked' },
  });
  publish(m.owner_id, 'meeting.updated', { meetingId, fields: ['lifecycle_state'], deleted: true });
  return { result: 'purged' as const, summary };
}

/**
 * Scheduled sweep (`lifecycle.sweep`): due purges, held meetings released, stray index docs removed.
 * APP01-F025 / APP01-F025.1 protected content: the ONLY meetings ever selected are ones the owner discarded
 * or asked to delete. No age, history or retention setting selects meeting recordings, imports, transcripts
 * or notes; personal-history retention (chat retention, F064-style settings) never reaches this table.
 */
export function sweepDue() {
  const t = now();
  const due = db().all<{ id: string; owner_id: string }>(
    "SELECT id, owner_id FROM meetings WHERE (lifecycle_state = 'recently_discarded' AND purge_after <= ?) OR lifecycle_state = 'permanent_removal_pending' OR (lifecycle_state = 'removal_restricted' AND legal_hold = 0)",
    [t],
  );
  for (const m of due) enqueue({ kind: PURGE_JOB, userId: m.owner_id, meetingId: m.id, lane: 'maintenance', payload: { meetingId: m.id }, idempotencyKey: `purge:${m.id}:sweep:${Math.floor(t / 3_600_000)}` });
  // Indexers from other modules may run after a discard; keep discarded meetings out of search.
  for (const m of db().all<{ id: string }>("SELECT id FROM meetings WHERE lifecycle_state <> 'active'")) removeFromSearch(m.id);
  return due.length;
}

export function scheduleSweep(at = now() + 6 * 3_600_000) {
  const slot = Math.floor(at / 3_600_000);
  enqueue({ kind: SWEEP_JOB, lane: 'maintenance', runAfter: at, payload: {}, idempotencyKey: `${SWEEP_JOB}:${slot}`, maxAttempts: 3 });
}

// ───────────── Listing + inventory for the UI ─────────────
export function listDiscarded(userId: string) {
  const rows = db().all<MeetingRow>(
    "SELECT * FROM meetings WHERE owner_id = ? AND lifecycle_state IN ('recently_discarded','removal_restricted','permanent_removal_pending') ORDER BY COALESCE(discarded_at, updated_at) DESC",
    [userId],
  );
  return rows.map((m) => {
    const media = db().get<{ n: number; b: number | null }>("SELECT COUNT(*) AS n, SUM(bytes) AS b FROM media_assets WHERE meeting_id = ? AND role IN ('original','canonical','enhanced','section','extracted','redacted','photo','attachment')", [m.id]);
    return {
      id: m.id,
      title: m.title,
      startedAt: m.started_at,
      durationMs: m.duration_ms,
      state: m.lifecycle_state as DeletionState,
      discardedAt: m.discarded_at,
      purgeAfter: m.purge_after,
      legalHold: !!m.legal_hold,
      mediaBytes: media?.b ?? 0,
      mediaFiles: media?.n ?? 0,
    };
  });
}

export function inventoryFor(userId: string, meetingId: string, opts: { includeThoughts?: boolean } = {}) {
  const m = ownedAnyState(userId, meetingId);
  return { meetingId: m.id, title: m.title, legalHold: !!m.legal_hold, state: m.lifecycle_state, items: meetingInventory(m.id, opts) };
}
