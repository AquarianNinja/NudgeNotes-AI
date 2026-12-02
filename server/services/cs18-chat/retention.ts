import 'server-only';
import { db } from '@/server/db';
import { log } from '@/server/lib/log';
import { getSettings, updateSettings } from '@/server/services/cs01-identity/settings';
import { createSchedule, deleteSchedule, listSchedules } from '@/server/services/cs20-notify/scheduler';
import { purgeMessage } from './messages';
import type { MessageRow } from './store';

/**
 * Message and file retention (UF-02; OQ-54 open). Placeholder default: keep indefinitely.
 * Each person controls their own sent messages and files: when a limit is set, a daily sweep on the
 * one scheduler (X-03) removes anything they sent that is older than the limit (tombstones remain).
 */
export const RETENTION_JOB = 'chat.retention';
const SWEEP_RULE = 'daily@03:00';

export function getRetentionDays(userId: string): number | null {
  return getSettings(userId).chatMessageRetentionDays ?? null;
}

export function setRetentionDays(userId: string, days: number | null) {
  const s = updateSettings(userId, { chatMessageRetentionDays: days });
  for (const sch of listSchedules(userId, RETENTION_JOB)) deleteSchedule(sch.id, userId);
  if (days !== null) createSchedule({ userId, kind: RETENTION_JOB, rule: SWEEP_RULE, timezone: s.timezone, payload: {} });
  return s.chatMessageRetentionDays ?? null;
}

/**
 * Account closure hook (APP02-F036): remove everything the user sent (text, files, share cards) and their
 * memberships, connections, blocks, invitations and activity. Others keep tombstones ("Message deleted").
 */
export function purgeAllChatData(userId: string) {
  const rows = db().all<MessageRow>("SELECT * FROM chat_messages WHERE sender_id = ? AND deleted_at IS NULL AND kind != 'system'", [userId]);
  for (const r of rows) purgeMessage(r);
  db().tx(() => {
    db().run('UPDATE chat_members SET left_at = COALESCE(left_at, ?) WHERE user_id = ?', [Date.now(), userId]);
    db().run('DELETE FROM chat_connections WHERE user_a = ? OR user_b = ?', [userId, userId]);
    db().run('DELETE FROM chat_blocks WHERE blocker_id = ? OR blocked_id = ?', [userId, userId]);
    db().run("UPDATE chat_invitations SET status = 'revoked', updated_at = ? WHERE inviter_id = ? AND status = 'pending'", [Date.now(), userId]);
    db().run('DELETE FROM chat_activity WHERE user_id = ?', [userId]);
    db().run('DELETE FROM schedules WHERE user_id = ? AND kind = ?', [userId, RETENTION_JOB]);
  });
  return { purged: rows.length };
}

/** Remove the user's own messages (and their files) older than their retention limit. Idempotent. */
export function sweepRetention(userId: string, now = Date.now()) {
  const days = getRetentionDays(userId);
  if (days === null) return { purged: 0 };
  const cutoff = now - days * 86_400_000;
  const rows = db().all<MessageRow>(
    "SELECT * FROM chat_messages WHERE sender_id = ? AND deleted_at IS NULL AND kind != 'system' AND created_at < ? LIMIT 5000",
    [userId, cutoff],
  );
  for (const r of rows) purgeMessage(r);
  if (rows.length) log.info('chat.retention_swept', { userId, purged: rows.length, days });
  return { purged: rows.length };
}
