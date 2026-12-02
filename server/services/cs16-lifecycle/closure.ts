import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { ApiError, conflict, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { hashPassword, verifyPassword } from '@/server/lib/crypto';
import { env } from '@/server/config/env';
import { mediaRoot } from '@/server/services/cs03-storage/media-store';
import { queueEmail } from '@/server/services/cs20-notify/outbox';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { optimiseFts, ownerColumn, revokeShareRowsForOwner, sweepOwnerRows, userTables } from './defensive';
import { purgeMeeting, revokeAllAccess } from './deletion';
import { revokeAllForOwner, revokeAllReceivedBy } from '@/server/services/cs15-access/grants';
import { revokeAllDeveloperAccess } from '@/server/services/cs11-knowledge/mcp/oauth';
import { purgeAllPersonalNotes } from '@/server/services/cs17-personal/notes';
import { purgeAllChatData } from '@/server/services/cs18-chat/retention';
import { deleteArchivesFor } from './archive';
import { audit } from './audit';

/**
 * Account closure and data deletion (APP02-F036).
 * - Cancelling a plan never deletes data (plan changes live in CS-01; nothing here is triggered by them).
 * - Export-everything prompt first (APP01-F023.3) — the UI offers the archive before confirming.
 * - 30-day grace with restore; signing in during grace offers restore.
 * - Shared links, MCP tokens and calendar connections are revoked immediately; voice profiles are
 *   deleted immediately. None of these are reinstated by restore.
 * - Permanent deletion including files happens when grace ends (scheduled job), within the stated
 *   period (legal review placeholder), followed by a completion confirmation email.
 */
export const GRACE_DAYS = 30;
/** Stated deletion period after grace — PLACEHOLDER pending legal review (backups included). */
export const DELETION_PERIOD_DAYS = 30;
export const ACCOUNT_PURGE_JOB = 'account.purge';
const DAY = 86_400_000;

const MCP_TABLE_RE = /(mcp|api_token|access_token|cli_token|personal_token|device_token|developer_token)/i;
const CALENDAR_CONN_RE = /(calendar_(connection|account|token|credential|subscription|link)|oauth|integration_connection|connected_account|conferencing_connection)/i;
const VOICE_PROFILE_RE = /(voice|^speaker_profiles$)/i;

type ClosureRow = {
  user_id: string;
  status: 'closing' | 'restored' | 'purged' | 'restricted';
  requested_at: number;
  grace_until: number;
  restored_at: number | null;
  purged_at: number | null;
  revoked_json: string | null;
  summary_json: string | null;
};

function deleteOwnerRowsIn(re: RegExp, userId: string) {
  const out: { table: string; rows: number }[] = [];
  for (const t of userTables().filter((n) => re.test(n))) {
    const col = ownerColumn(t);
    if (!col) continue;
    try {
      const r = db().run(`DELETE FROM ${t} WHERE ${col} = ?`, [userId]);
      out.push({ table: t, rows: Number(r.changes) });
    } catch (err) {
      log.errorOf('closure.delete_rows_failed', err, { table: t });
    }
  }
  return out;
}

export function closureStatus(userId: string) {
  const u = db().get<{ status: string; closure_requested_at: number | null; grace_until: number | null }>('SELECT status, closure_requested_at, grace_until FROM users WHERE id = ?', [userId]);
  if (!u) throw notFound('Account not found');
  const rec = db().get<ClosureRow>('SELECT * FROM account_closures WHERE user_id = ?', [userId]);
  return {
    status: u.status as 'active' | 'closing' | 'closed',
    requestedAt: u.closure_requested_at,
    graceUntil: u.grace_until,
    canRestore: u.status === 'closing' && (u.grace_until ?? 0) > Date.now(),
    graceDays: GRACE_DAYS,
    deletionPeriodDays: DELETION_PERIOD_DAYS,
    revoked: rec?.revoked_json ? (JSON.parse(rec.revoked_json) as Record<string, number>) : null,
  };
}

export function requestClosure(userId: string, password: string) {
  const u = db().get<{ id: string; email: string; password_hash: string; status: string }>('SELECT id, email, password_hash, status FROM users WHERE id = ?', [userId]);
  if (!u) throw notFound('Account not found');
  if (!verifyPassword(password, u.password_hash)) throw new ApiError(403, 'password_incorrect', 'That password is not correct.');
  if (u.status === 'closing') return closureStatus(userId);
  if (u.status !== 'active') throw conflict('This account is already closed.');
  const t = Date.now();
  const graceUntil = t + GRACE_DAYS * DAY;
  const revoked = db().tx(() => {
    // Immediate revocations (APP02-F036): shares/links (given and received), MCP + CLI credentials,
    // calendar connections, voice profiles. CS-15 and CS-11 own the revocation of their records.
    const owned = revokeAllForOwner(userId, 'account_closed');
    let shares = owned.grants + owned.links + revokeAllReceivedBy(userId, 'recipient_account_closed');
    for (const m of db().all<{ id: string }>('SELECT id FROM meetings WHERE owner_id = ?', [userId])) shares += revokeAllAccess(m.id, 'account_closing').rows;
    shares += revokeShareRowsForOwner(userId, t, { skipPolicyTables: true }).reduce((s, r) => s + r.rows, 0);
    let mcp = 0;
    try {
      revokeAllDeveloperAccess(userId);
      mcp = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM mcp_personal_tokens WHERE user_id = ? AND revoked_at >= ?', [userId, t])?.n ?? 0;
    } catch (err) {
      log.errorOf('closure.developer_revoke_failed', err, { userId });
      mcp = deleteOwnerRowsIn(MCP_TABLE_RE, userId).reduce((s, r) => s + r.rows, 0);
    }
    const calendar = deleteOwnerRowsIn(CALENDAR_CONN_RE, userId).reduce((s, r) => s + r.rows, 0);
    const voice = deleteOwnerRowsIn(VOICE_PROFILE_RE, userId).reduce((s, r) => s + r.rows, 0);
    const push = Number(db().run('DELETE FROM push_subscriptions WHERE user_id = ?', [userId]).changes);
    const schedules = db().all<{ id: string }>('SELECT id FROM schedules WHERE user_id = ? AND enabled = 1', [userId]).map((r) => r.id);
    db().run('UPDATE schedules SET enabled = 0, updated_at = ? WHERE user_id = ?', [t, userId]);
    db().run("UPDATE users SET status = 'closing', closure_requested_at = ?, grace_until = ?, updated_at = ? WHERE id = ?", [t, graceUntil, t, userId]);
    db().run('DELETE FROM sessions WHERE user_id = ?', [userId]);
    const summary = { shares, mcpTokens: mcp, calendarConnections: calendar, voiceProfiles: voice, pushSubscriptions: push, schedulesPaused: schedules.length };
    db().run(
      `INSERT INTO account_closures (user_id, status, requested_at, grace_until, revoked_json, summary_json, updated_at) VALUES (?, 'closing', ?, ?, ?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET status = 'closing', requested_at = excluded.requested_at, grace_until = excluded.grace_until,
         revoked_json = excluded.revoked_json, summary_json = excluded.summary_json, restored_at = NULL, updated_at = excluded.updated_at`,
      [userId, t, graceUntil, JSON.stringify(summary), JSON.stringify({ pausedScheduleIds: schedules }), t],
    );
    return summary;
  });
  enqueue({ kind: ACCOUNT_PURGE_JOB, userId, lane: 'maintenance', runAfter: graceUntil, payload: { userId }, idempotencyKey: `account.purge:${userId}:${t}`, maxAttempts: 5 });
  const until = new Date(graceUntil).toUTCString();
  queueEmail({
    to: u.email,
    subject: 'Your Nudge Notes account is scheduled for deletion',
    text: `We received your request to close your account.\n\nYour data will be permanently deleted after ${until}. Until then you can restore your account by signing in at ${env().APP_URL}/sign-in and choosing Restore.\n\nShared links, developer tokens and calendar connections were revoked straight away, and voice profiles were deleted. These are not reinstated if you restore.\n\nIf you did not ask for this, sign in and restore your account now.`,
    kind: 'account_closure_requested',
    userId,
  });
  audit({ userId, action: 'account.closure_requested', targetKind: 'user', targetId: userId, data: { graceDays: GRACE_DAYS, ...revoked } });
  return closureStatus(userId);
}

export function restoreAccount(userId: string) {
  const u = db().get<{ status: string; grace_until: number | null; email: string }>('SELECT status, grace_until, email FROM users WHERE id = ?', [userId]);
  if (!u) throw notFound('Account not found');
  if (u.status === 'active') return closureStatus(userId);
  if (u.status !== 'closing' || (u.grace_until ?? 0) <= Date.now()) throw new ApiError(410, 'grace_ended', 'The restore period has ended.');
  const rec = db().get<ClosureRow>('SELECT * FROM account_closures WHERE user_id = ?', [userId]);
  const paused = rec?.summary_json ? ((JSON.parse(rec.summary_json) as { pausedScheduleIds?: string[] }).pausedScheduleIds ?? []) : [];
  const t = Date.now();
  db().tx(() => {
    db().run("UPDATE users SET status = 'active', closure_requested_at = NULL, grace_until = NULL, updated_at = ? WHERE id = ?", [t, userId]);
    for (const id of paused) db().run('UPDATE schedules SET enabled = 1, updated_at = ? WHERE id = ? AND user_id = ?', [t, id, userId]);
    db().run("UPDATE account_closures SET status = 'restored', restored_at = ?, updated_at = ? WHERE user_id = ?", [t, t, userId]);
    db().run("UPDATE jobs SET status = 'cancelled', updated_at = ? WHERE kind = ? AND user_id = ? AND status IN ('pending','waiting')", [t, ACCOUNT_PURGE_JOB, userId]);
  });
  queueEmail({
    to: u.email,
    subject: 'Your Nudge Notes account was restored',
    text: 'Your account is active again and nothing was deleted. Shared links, developer tokens, calendar connections and voice profiles that were removed when you asked to close the account stay removed — reconnect them if you need them.',
    kind: 'account_restored',
    userId,
  });
  audit({ userId, action: 'account.restored', targetKind: 'user', targetId: userId });
  return closureStatus(userId);
}

/** Final deletion after grace (`account.purge`). Legal holds keep held meetings and an anonymised shell. */
export function purgeAccount(userId: string, progress: (p: number, stage: string) => void = () => {}) {
  const u = db().get<{ id: string; email: string; status: string; grace_until: number | null }>('SELECT id, email, status, grace_until FROM users WHERE id = ?', [userId]);
  if (!u) return { result: 'already_deleted' as const };
  if (u.status !== 'closing') return { result: 'skipped' as const };
  if ((u.grace_until ?? 0) > Date.now()) return { result: 'not_due' as const };
  const email = u.email;
  const meetings = db().all<{ id: string; legal_hold: number }>('SELECT id, legal_hold FROM meetings WHERE owner_id = ?', [userId]);
  const held = meetings.filter((m) => m.legal_hold);
  let purged = 0;
  meetings
    .filter((m) => !m.legal_hold)
    .forEach((m, i) => {
      progress((0.7 * i) / Math.max(1, meetings.length), 'Deleting meetings');
      purgeMeeting(m.id, { includeThoughts: true, actor: null });
      purged++;
    });
  progress(0.75, 'Deleting account data');
  deleteArchivesFor(userId);
  // Module-owned purges: Office Diary (CS-17) and Team Chat messages/files the user sent (CS-18).
  for (const [name, fn] of [
    ['personal_notes', () => purgeAllPersonalNotes(userId)],
    ['chat', () => purgeAllChatData(userId)],
  ] as const) {
    try {
      fn();
    } catch (err) {
      log.errorOf('closure.module_purge_failed', err, { userId, module: name });
    }
  }
  db().tx(() => {
    db().run('DELETE FROM thoughts_index WHERE owner_id = ?', [userId]);
    db().run('DELETE FROM search_index WHERE owner_id = ?', [userId]);
    db().run('DELETE FROM search_exact WHERE owner_id = ?', [userId]);
    db().run('DELETE FROM personal_notes WHERE owner_id = ?', [userId]);
    db().run('DELETE FROM event_log WHERE user_id = ?', [userId]);
    db().run("DELETE FROM jobs WHERE user_id = ? AND status <> 'running'", [userId]);
    db().run('DELETE FROM email_outbox WHERE related_user_id = ?', [userId]);
  });
  // Remaining media (unfiled uploads etc.), except folders of held meetings.
  try {
    const root = path.join(mediaRoot(), userId);
    if (fs.existsSync(root)) {
      for (const entry of fs.readdirSync(root)) if (!held.some((h) => h.id === entry)) fs.rmSync(path.join(root, entry), { recursive: true, force: true });
      if (!held.length) fs.rmSync(root, { recursive: true, force: true });
    }
  } catch (err) {
    log.errorOf('closure.media_remove_failed', err, { userId });
  }
  const t = Date.now();
  if (held.length) {
    // Removal Restricted: keep held meetings, anonymise everything else about the account.
    db().tx(() => {
      sweepOwnerRows(userId, new Set(['users', 'jobs', 'meetings', 'media_assets', 'artifacts', 'anchors', 'speakers', 'consent_records', 'account_closures', 'lifecycle_records', 'audit_log']));
      db().run("UPDATE users SET status = 'closed', email = ?, email_domain = 'invalid', display_name = 'Closed account', password_hash = ?, updated_at = ? WHERE id = ?", [
        `closed-${userId}@invalid.local`,
        hashPassword(crypto.randomBytes(24).toString('base64')),
        t,
        userId,
      ]);
      db().run("UPDATE account_closures SET status = 'restricted', purged_at = ?, summary_json = ?, updated_at = ? WHERE user_id = ?", [t, JSON.stringify({ purgedMeetings: purged, heldMeetings: held.length }), t, userId]);
    });
  } else {
    db().tx(() => {
      sweepOwnerRows(userId, new Set(['users', 'jobs', 'account_closures', 'lifecycle_records', 'audit_log']));
      db().run('DELETE FROM users WHERE id = ?', [userId]);
      db().run("UPDATE account_closures SET status = 'purged', purged_at = ?, summary_json = ?, updated_at = ? WHERE user_id = ?", [t, JSON.stringify({ purgedMeetings: purged }), t, userId]);
      // The audit trail keeps ids and codes only; drop the per-user rows except the closure record itself.
      db().run("DELETE FROM audit_log WHERE user_id = ? AND action NOT LIKE 'account.%'", [userId]);
    });
  }
  optimiseFts();
  // Completion confirmation (APP02-F036).
  queueEmail({
    to: email,
    subject: held.length ? 'Your Nudge Notes account was closed' : 'Your Nudge Notes data has been deleted',
    text: held.length
      ? `Your account is closed and your data was deleted, except ${held.length} meeting(s) that are under a legal hold. Those are kept only for as long as the hold applies.`
      : `Your account and its data have been permanently deleted. Copies in backups are removed within ${DELETION_PERIOD_DAYS} days (placeholder period pending legal review).`,
    kind: 'account_deleted',
  });
  log.info('closure.purged', { userId, meetings: purged, held: held.length });
  return { result: held.length ? ('restricted' as const) : ('purged' as const), meetings: purged, held: held.length };
}

export function dueClosures() {
  return db().all<{ id: string }>("SELECT id FROM users WHERE status = 'closing' AND grace_until <= ?", [Date.now()]).map((r) => r.id);
}
