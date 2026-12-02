import 'server-only';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { hashPassword, seal, sha256, unseal } from '@/server/lib/crypto';
import { ApiError, notFound } from '@/server/lib/http';
import { publish } from '@/server/lib/events';
import { log } from '@/server/lib/log';
import { env } from '@/server/config/env';
import { getMeeting, getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { link as lineageLink } from '@/server/services/cs02-core/lineage';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { getUserById } from '@/server/services/cs01-identity/auth';
import { buildPublicSummary, partReadiness } from './content';
import { assertPasswordAcceptable, checkSharePassword, issueUnlock, lockedUntil } from './passwords';
import { activeLinkForMeeting, audit, getLink, getLinkByToken, type LinkRow } from './repo';
import { evaluateAccess } from './policy';
import type { LinkDTO, PublicSummaryView } from './types';

/**
 * Public links (APP07-F031): default visibility is "Only people invited"; a public link is an explicit
 * opt-in, anonymous, SUMMARY ONLY, can be disabled in personal settings, and is never widened
 * automatically. Password (APP08-F002), expiry and rotation all keep that audience — never larger.
 */

const aad = (linkId: string) => `cs15:share_link:${linkId}`;

export function publicUrl(token: string) {
  return `${env().APP_URL}/p/${token}`;
}

function toDTO(l: LinkRow): LinkDTO {
  const token = unseal({ ciphertext: l.token_ciphertext, iv: l.token_iv, tag: l.token_tag }, aad(l.id));
  return {
    id: l.id,
    url: publicUrl(token),
    hasPassword: !!l.password_hash,
    expiresAt: l.expires_at,
    expired: !!l.expires_at && l.expires_at <= Date.now(),
    lockedUntil: lockedUntil(l),
    rotationCount: l.rotation_count,
    viewCount: l.view_count,
    lastViewedAt: l.last_viewed_at,
    createdAt: l.created_at,
  };
}

function ownedLink(ownerId: string, linkId: string): LinkRow {
  const l = getLink(linkId);
  if (!l || l.owner_id !== ownerId) throw notFound('Link not found');
  return l;
}

function assertExpiry(expiresAt: number | null | undefined) {
  if (expiresAt === null || expiresAt === undefined) return;
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now() + 60_000) {
    throw new ApiError(400, 'bad_expiry', 'Choose an expiry time in the future.');
  }
}

export function getOwnerLink(ownerId: string, meetingId: string): LinkDTO | null {
  getOwnedMeeting(meetingId, ownerId);
  const l = activeLinkForMeeting(meetingId);
  return l ? toDTO(l) : null;
}

export function createPublicLink(ownerId: string, meetingId: string, opts: { password?: string | null; expiresAt?: number | null } = {}): LinkDTO {
  const m = getOwnedMeeting(meetingId, ownerId);
  if (m.local_only) throw new ApiError(409, 'local_only', 'Local Only meetings stay on your device and cannot be shared.');
  const owner = getUserById(ownerId);
  if (!owner?.email_verified_at) throw new ApiError(403, 'email_unverified', 'Confirm your email address before creating a public link.');
  if (!getSettings(ownerId).publicLinksAllowed) {
    throw new ApiError(403, 'public_links_disabled', 'Public links are turned off in your sharing settings.');
  }
  // Unfinished outputs are never shared as complete (APP07-F033.2).
  if (!partReadiness(m.id).summary.ready) throw new ApiError(409, 'summary_not_ready', 'A public link can be created once the summary is published.');
  if (activeLinkForMeeting(m.id)) throw new ApiError(409, 'link_exists', 'This meeting already has a public link. Rotate it to get a new address.');
  assertExpiry(opts.expiresAt);
  if (opts.password) assertPasswordAcceptable(opts.password);
  const id = newId();
  const token = randomToken(24);
  const sealed = seal(token, aad(id));
  const now = Date.now();
  db().run(
    `INSERT INTO share_links (id, meeting_id, owner_id, token_hash, token_ciphertext, token_iv, token_tag, state, password_hash, password_version, expires_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?, ?)`,
    [id, m.id, ownerId, sha256(token), sealed.ciphertext, sealed.iv, sealed.tag, opts.password ? hashPassword(opts.password) : null, opts.password ? 1 : 0, opts.expiresAt ?? null, now, now],
  );
  lineageLink({ kind: 'meeting', id: m.id }, { kind: 'share', id }, 'share_snapshot');
  audit('link.created', { ownerId, actorId: ownerId, targetKind: 'share_link', targetId: id, data: { password: !!opts.password, expires: !!opts.expiresAt } });
  publish(ownerId, 'share.updated', { meetingId: m.id });
  log.info('link.created', { meetingId: m.id, linkId: id });
  return toDTO(getLink(id)!);
}

/** Rotation: new address, same audience (anonymous, summary only), same password and expiry. Old address stops working. */
export function rotatePublicLink(ownerId: string, linkId: string): LinkDTO {
  const l = ownedLink(ownerId, linkId);
  if (l.state !== 'active') throw new ApiError(409, 'link_not_active', 'This link is turned off. Create a new one instead.');
  getOwnedMeeting(l.meeting_id, ownerId);
  const token = randomToken(24);
  const sealed = seal(token, aad(l.id));
  const now = Date.now();
  db().run(
    `UPDATE share_links SET token_hash = ?, token_ciphertext = ?, token_iv = ?, token_tag = ?, rotation_count = rotation_count + 1, rotated_at = ?,
            password_failed = 0, password_locked_until = NULL, updated_at = ? WHERE id = ?`,
    [sha256(token), sealed.ciphertext, sealed.iv, sealed.tag, now, now, l.id],
  );
  audit('link.rotated', { ownerId, actorId: ownerId, targetKind: 'share_link', targetId: l.id });
  publish(ownerId, 'share.updated', { meetingId: l.meeting_id });
  return toDTO(getLink(l.id)!);
}

export function updatePublicLink(ownerId: string, linkId: string, patch: { password?: string | null; expiresAt?: number | null }): LinkDTO {
  const l = ownedLink(ownerId, linkId);
  if (l.state !== 'active') throw new ApiError(409, 'link_not_active', 'This link is turned off.');
  getOwnedMeeting(l.meeting_id, ownerId);
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  if (patch.password !== undefined) {
    if (patch.password) assertPasswordAcceptable(patch.password);
    // A new version invalidates every browser that unlocked with the previous password.
    sets.push('password_hash = ?', 'password_version = password_version + 1', 'password_failed = 0', 'password_locked_until = NULL');
    params.push(patch.password ? hashPassword(patch.password) : null);
  }
  if (patch.expiresAt !== undefined) {
    assertExpiry(patch.expiresAt);
    sets.push('expires_at = ?');
    params.push(patch.expiresAt);
  }
  if (!sets.length) return toDTO(l);
  db().run(`UPDATE share_links SET ${sets.join(', ')}, updated_at = ? WHERE id = ?`, [...params, Date.now(), l.id]);
  audit('link.modified', { ownerId, actorId: ownerId, targetKind: 'share_link', targetId: l.id, data: { password: patch.password !== undefined, expiry: patch.expiresAt !== undefined } });
  publish(ownerId, 'share.updated', { meetingId: l.meeting_id });
  return toDTO(getLink(l.id)!);
}

/** Turn a public link off for good. Invitees keep their access (stricter visibility keeps invitees). */
export function revokePublicLink(ownerId: string, linkId: string, reason = 'owner_disabled') {
  const l = ownedLink(ownerId, linkId);
  if (l.state !== 'active') return;
  const now = Date.now();
  db().run("UPDATE share_links SET state = 'revoked', revoked_at = ?, revoke_reason = ?, updated_at = ? WHERE id = ?", [now, reason, now, l.id]);
  audit('link.revoked', { ownerId, actorId: ownerId, targetKind: 'share_link', targetId: l.id, data: { reason } });
  publish(ownerId, 'share.updated', { meetingId: l.meeting_id });
}

/** Personal setting turned off: revoke every public link the owner has (APP07-F031). */
export function revokeAllPublicLinksForOwner(ownerId: string, reason = 'settings_disabled'): number {
  const now = Date.now();
  const res = db().run("UPDATE share_links SET state = 'revoked', revoked_at = ?, revoke_reason = ?, updated_at = ? WHERE owner_id = ? AND state = 'active'", [now, reason, now, ownerId]);
  if (Number(res.changes)) publish(ownerId, 'share.updated', {});
  return Number(res.changes);
}

// ───────────── Anonymous side ─────────────

export type PublicLinkState =
  | { state: 'ok'; view: PublicSummaryView }
  | { state: 'password_required'; lockedUntil: number | null }
  | { state: 'unavailable'; message: string };

const UNAVAILABLE = 'This link is not available. It may have been turned off, replaced or expired.';

/** Resolve a public link through the ONE policy engine. Never returns anything but the summary. */
export function resolvePublicLink(token: string, unlock: string | null | undefined, opts: { countView?: boolean } = {}): PublicLinkState {
  const l = getLinkByToken(token);
  if (!l) return { state: 'unavailable', message: UNAVAILABLE };
  const decision = evaluateAccess({ userId: null, meetingId: l.meeting_id, part: 'summary', linkToken: token, linkUnlock: unlock });
  if (decision.requiresPassword) return { state: 'password_required', lockedUntil: lockedUntil(l) };
  if (!decision.allowed || decision.via !== 'public_link') return { state: 'unavailable', message: UNAVAILABLE };
  const m = getMeeting(l.meeting_id)!;
  const view = buildPublicSummary(m);
  if (!view) return { state: 'unavailable', message: 'The summary for this meeting is not available right now.' };
  if (opts.countView) db().run('UPDATE share_links SET view_count = view_count + 1, last_viewed_at = ? WHERE id = ?', [Date.now(), l.id]);
  return { state: 'ok', view };
}

/** Check a public-link password with attempt limits; returns a signed unlock proof for a cookie. */
export function unlockPublicLink(token: string, password: string): { value: string; maxAgeSec: number } {
  const l = getLinkByToken(token);
  const decision = l ? evaluateAccess({ userId: null, meetingId: l.meeting_id, part: 'summary', linkToken: token }) : null;
  if (!l || !decision || (!decision.allowed && !decision.requiresPassword)) throw new ApiError(404, 'link_unavailable', UNAVAILABLE);
  if (!l.password_hash) return issueUnlock(l);
  checkSharePassword('share_links', l, password);
  return issueUnlock(getLink(l.id)!);
}
