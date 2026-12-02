import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { sha256 } from '@/server/lib/crypto';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { isSharePart } from './config';
import type { SharePart } from './policy';

/** Row shapes and low-level queries for CS-15 tables (0900_sharing.sql). */
export type GrantSource = 'invitation' | 'chat' | 'room';
export type GrantState = 'pending' | 'accepted' | 'revoked' | 'expired';

export interface GrantRow {
  id: string;
  meeting_id: string;
  owner_id: string;
  source: GrantSource;
  source_ref: string | null;
  batch_id: string;
  recipient_email: string;
  recipient_user_id: string | null;
  is_external: number;
  parts_json: string;
  can_download: number;
  can_copy: number;
  online_only: number;
  state: GrantState;
  token_hash: string | null;
  token_issued_at: number | null;
  password_hash: string | null;
  password_failed: number;
  password_locked_until: number | null;
  expires_at: number | null;
  accepted_at: number | null;
  revoked_at: number | null;
  revoke_reason: string | null;
  notes_purged_at: number | null;
  recipient_ack_at: number | null;
  last_viewed_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface LinkRow {
  id: string;
  meeting_id: string;
  owner_id: string;
  token_hash: string;
  token_ciphertext: string;
  token_iv: string;
  token_tag: string;
  state: 'active' | 'revoked';
  password_hash: string | null;
  password_version: number;
  password_failed: number;
  password_locked_until: number | null;
  expires_at: number | null;
  rotation_count: number;
  rotated_at: number | null;
  view_count: number;
  last_viewed_at: number | null;
  revoked_at: number | null;
  revoke_reason: string | null;
  created_at: number;
  updated_at: number;
}

export const LIVE_STATES: readonly GrantState[] = ['pending', 'accepted'];

export function grantParts(g: Pick<GrantRow, 'parts_json'>): SharePart[] {
  try {
    const raw = JSON.parse(g.parts_json) as unknown[];
    return Array.isArray(raw) ? raw.filter(isSharePart) : [];
  } catch {
    return [];
  }
}

export function getGrant(id: string) {
  return db().get<GrantRow>('SELECT * FROM share_grants WHERE id = ?', [id]);
}

export function getGrantByToken(token: string) {
  if (!token || token.length > 200) return undefined;
  return db().get<GrantRow>('SELECT * FROM share_grants WHERE token_hash = ?', [sha256(token)]);
}

export function grantsForMeeting(meetingId: string) {
  return db().all<GrantRow>('SELECT * FROM share_grants WHERE meeting_id = ? ORDER BY created_at', [meetingId]);
}

export function liveGrant(meetingId: string, source: GrantSource, sourceRef: string | null, email: string) {
  return db().get<GrantRow>(
    `SELECT * FROM share_grants WHERE meeting_id = ? AND source = ? AND COALESCE(source_ref, '') = ? AND recipient_email = ?
       AND state IN ('pending','accepted')`,
    [meetingId, source, sourceRef ?? '', email],
  );
}

export function getLink(id: string) {
  return db().get<LinkRow>('SELECT * FROM share_links WHERE id = ?', [id]);
}

export function getLinkByToken(token: string) {
  if (!token || token.length > 200) return undefined;
  return db().get<LinkRow>('SELECT * FROM share_links WHERE token_hash = ?', [sha256(token)]);
}

export function activeLinkForMeeting(meetingId: string) {
  return db().get<LinkRow>("SELECT * FROM share_links WHERE meeting_id = ? AND state = 'active'", [meetingId]);
}

/** Privacy-safe audit trail: ids and codes only (never emails, names or content). */
export function audit(action: string, input: { ownerId: string; actorId: string | null; targetKind: 'share_grant' | 'share_link' | 'meeting'; targetId: string; data?: Record<string, string | number | boolean | null | string[]> }) {
  db().run('INSERT INTO audit_log (id, user_id, actor_id, action, target_kind, target_id, data_json, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    newId(),
    input.ownerId,
    input.actorId,
    action,
    input.targetKind,
    input.targetId,
    input.data ? JSON.stringify(input.data) : null,
    Date.now(),
  ]);
}

/** True when the user still holds any accepted, unexpired grant for the meeting (any path). */
export function hasLiveAccess(userId: string, meetingId: string, now = Date.now()) {
  return !!db().get(
    `SELECT 1 FROM share_grants WHERE meeting_id = ? AND recipient_user_id = ? AND state = 'accepted'
       AND (expires_at IS NULL OR expires_at > ?) LIMIT 1`,
    [meetingId, userId, now],
  );
}

/**
 * APP07-F035.1: a recipient's private notes on a shared meeting are removed once revocation is confirmed
 * by the server (online) and no other grant still gives them access. Content is wiped, a tombstone stays.
 */
export function purgeRecipientNotesIfNoAccess(userId: string, meetingId: string, now = Date.now()): number {
  if (hasLiveAccess(userId, meetingId, now)) return 0;
  const res = db().run(
    `UPDATE personal_notes SET body = '', title = NULL, deleted_at = ?, updated_at = ?
      WHERE owner_id = ? AND meeting_id = ? AND kind = 'recipient_note' AND deleted_at IS NULL`,
    [now, now, userId, meetingId],
  );
  db().run(
    `UPDATE share_grants SET notes_purged_at = ? WHERE meeting_id = ? AND recipient_user_id = ? AND state IN ('revoked','expired') AND notes_purged_at IS NULL`,
    [now, meetingId, userId],
  );
  return Number(res.changes);
}

/**
 * Lazily move a live grant past its expiry to 'expired' (APP07-F033.1 optional expiry).
 * Returns the (possibly updated) row. Called by every read path so expiry is exact without a sweeper.
 */
export function expireIfDue(g: GrantRow, now = Date.now()): GrantRow {
  if (!g.expires_at || g.expires_at > now || !(LIVE_STATES as string[]).includes(g.state)) return g;
  db().tx(() => {
    recordTransition('invitation', g.id, g.state, 'expired', null, 'expiry');
    db().run("UPDATE share_grants SET state = 'expired', token_hash = NULL, updated_at = ? WHERE id = ?", [now, g.id]);
    if (g.recipient_user_id) purgeRecipientNotesIfNoAccess(g.recipient_user_id, g.meeting_id, now);
  });
  return getGrant(g.id)!;
}
