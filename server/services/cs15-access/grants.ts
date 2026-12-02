import 'server-only';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { hashPassword, sha256 } from '@/server/lib/crypto';
import { ApiError, badRequest, forbidden, notFound } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { log } from '@/server/lib/log';
import { publish } from '@/server/lib/events';
import { env } from '@/server/config/env';
import { flagEnabled } from '@/server/config/flags';
import { getMeeting, getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { link } from '@/server/services/cs02-core/lineage';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { emailDomain, getUserByEmail, getUserById, normaliseEmail, type SessionUser } from '@/server/services/cs01-identity/auth';
import { notify } from '@/server/services/cs20-notify/notifications';
import { queueEmail } from '@/server/services/cs20-notify/outbox';
import { isSharePart, SHAREABLE_PARTS, SHARING_LIMITS } from './config';
import { readyParts } from './content';
import { clearDraft, saveDraft } from './drafts';
import { invitationEmail, maskEmail } from './emails';
import { assertPasswordAcceptable, checkSharePassword } from './passwords';
import {
  audit,
  expireIfDue,
  getGrant,
  getGrantByToken,
  grantParts,
  grantsForMeeting,
  LIVE_STATES,
  liveGrant,
  purgeRecipientNotesIfNoAccess,
  type GrantRow,
  type GrantSource,
} from './repo';
import type { SharePart } from './policy';
import type { GrantDTO, PendingInvitationItem, RemovedAccessItem, ReviewRecipient, ShareDraft, SharedWithMeItem } from './types';

/**
 * Per-recipient grants: invitations (APP07-F033), chat shares and Meeting Rooms (X-11).
 * - 'internal' = same email domain as the owner; others are External Recipients (C-10, APP07-F033).
 * - External sharing is governed by the owner's personal setting until APP07-F030 ships.
 * - Invitees must register and sign in with the invited address; acceptance binds the grant to that account.
 * - Nothing is created or emailed unless the owner explicitly confirmed (APP07-F033, F033.2).
 */

export interface ShareOptions {
  expiresAt?: number | null;
  canDownload?: boolean;
  canCopy?: boolean;
  onlineOnly?: boolean;
  /** Invitation-link password (APP08-F002, flag `invitation_passwords`). */
  password?: string | null;
}

export interface ShareResult {
  grantIds: string[];
  created: string[];
  updated: string[];
  /** Selected parts that were not ready and therefore NOT shared (OQ-46: owner re-confirms). */
  deferredParts: SharePart[];
  batchId: string;
  emailsQueued: number;
}

const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]{2,}$/;

export function isValidEmail(email: string) {
  return email.length <= 254 && EMAIL_RE.test(email);
}

function orderParts(parts: Iterable<SharePart>): SharePart[] {
  const set = new Set(parts);
  return SHAREABLE_PARTS.filter((p) => set.has(p));
}

/** Validate untyped part names. 'ai_chat' and every private note kind are rejected (APP02-F022). */
export function validateParts(parts: unknown[] | undefined): SharePart[] {
  for (const p of parts ?? []) {
    if (!isSharePart(p)) throw new ApiError(400, 'part_not_shareable', 'That part of a meeting cannot be shared.');
  }
  return orderParts((parts ?? []) as SharePart[]);
}

function invitationUrl(token: string) {
  return `${env().APP_URL}/invite/${token}`;
}

function ownerRow(ownerId: string) {
  const o = getUserById(ownerId);
  if (!o) throw notFound('Account not found');
  return o;
}

interface Resolved {
  email: string;
  userId: string | null;
  isExternal: boolean;
  blocked: ReviewRecipient['blocked'];
  parts?: SharePart[];
}

function resolveRecipients(
  owner: { id: string; email: string; email_domain: string },
  recipients: { userId?: string; email?: string; parts?: SharePart[] }[],
  source: GrantSource,
  externalAllowed: boolean,
): Resolved[] {
  const out = new Map<string, Resolved>();
  for (const r of recipients) {
    let email = '';
    let userId: string | null = null;
    let blocked: Resolved['blocked'] = null;
    if (r.userId) {
      const u = getUserById(r.userId);
      if (!u || u.status === 'closed') {
        blocked = 'no_account';
        email = `unknown:${r.userId.slice(0, 40)}`;
      } else {
        email = normaliseEmail(u.email);
        userId = u.id;
      }
    } else {
      email = normaliseEmail(r.email ?? '');
      if (!isValidEmail(email)) blocked = 'invalid_email';
      else if (source !== 'invitation') {
        // Chat shares and Meeting Rooms are between existing accounts only.
        const u = getUserByEmail(email);
        if (!u || u.status === 'closed') blocked = 'no_account';
        else userId = u.id;
      }
    }
    // APP07-F033: internal = same email domain as the owner; everyone else is an External Recipient.
    const isExternal = blocked === 'invalid_email' ? false : emailDomain(email) !== owner.email_domain.toLowerCase();
    if (!blocked && email === normaliseEmail(owner.email)) blocked = 'self';
    if (!blocked && isExternal && !externalAllowed) blocked = 'external_disabled';
    const prev = out.get(email);
    const parts = r.parts ? validateParts(r.parts) : undefined;
    out.set(email, { email, userId, isExternal, blocked, parts: prev?.parts && parts ? orderParts([...prev.parts, ...parts]) : (parts ?? prev?.parts) });
  }
  return [...out.values()];
}

function normaliseOptions(o: ShareOptions | undefined, source: GrantSource) {
  const now = Date.now();
  const expiresAt = o?.expiresAt ?? null;
  if (expiresAt !== null && (!Number.isFinite(expiresAt) || expiresAt <= now + 60_000)) {
    throw badRequest('Choose an expiry time in the future.', { code: 'bad_expiry' });
  }
  const password = o?.password ? o.password : null;
  if (password) {
    if (source !== 'invitation') throw badRequest('Passwords apply to invitation links only.');
    if (!flagEnabled('invitation_passwords')) throw new ApiError(400, 'invitation_passwords_off', 'Passwords on invitation links are turned off.');
    assertPasswordAcceptable(password);
  }
  const onlineOnly = !!o?.onlineOnly;
  return { expiresAt, onlineOnly, canDownload: !!o?.canDownload && !onlineOnly, canCopy: o?.canCopy ?? true, password };
}

// ───────────── Review before sending (APP07-F033) ─────────────

export function previewShare(input: {
  ownerId: string;
  meetingId: string;
  recipients: { userId?: string; email?: string; parts?: SharePart[] }[];
  parts: SharePart[];
  source?: GrantSource;
  sourceRef?: string | null;
}): { recipients: ReviewRecipient[]; readyParts: SharePart[]; deferredParts: SharePart[] } {
  const m = getOwnedMeeting(input.meetingId, input.ownerId);
  const owner = ownerRow(input.ownerId);
  const source = input.source ?? 'invitation';
  const base = validateParts(input.parts);
  const ready = new Set(readyParts(m.id));
  const resolved = resolveRecipients(owner, input.recipients, source, getSettings(owner.id).externalSharingAllowed);
  const deferredAll = new Set<SharePart>();
  const rows: ReviewRecipient[] = resolved.map((r) => {
    const selected = r.parts ?? base;
    const willShareNew = selected.filter((p) => ready.has(p));
    const deferred = selected.filter((p) => !ready.has(p));
    deferred.forEach((p) => deferredAll.add(p));
    const ex = !r.blocked ? liveGrant(m.id, source, input.sourceRef ?? null, r.email) : undefined;
    const existing = ex ? expireIfDue(ex) : undefined;
    const live = existing && (LIVE_STATES as string[]).includes(existing.state) ? existing : undefined;
    return {
      email: r.email,
      isExternal: r.isExternal,
      blocked: r.blocked,
      existing: live ? { parts: grantParts(live), state: live.state } : null,
      willShare: orderParts([...(live ? grantParts(live) : []), ...willShareNew]),
      deferred,
    };
  });
  return { recipients: rows, readyParts: orderParts(ready), deferredParts: orderParts(deferredAll) };
}

// ───────────── Create (shareMeetingParts implementation) ─────────────

export function createShares(input: {
  ownerId: string;
  meetingId: string;
  recipients: { userId?: string; email?: string; parts?: SharePart[] }[];
  parts: SharePart[];
  source: GrantSource;
  confirmed: boolean;
  sourceRef?: string | null;
  options?: ShareOptions;
}): ShareResult {
  // APP07-F033 / F033.2: nothing is created or sent until Share is explicitly confirmed.
  if (input.confirmed !== true) throw new ApiError(400, 'confirmation_required', 'Nothing is shared until you confirm.');
  const m = getOwnedMeeting(input.meetingId, input.ownerId);
  if (m.local_only) throw new ApiError(409, 'local_only', 'Local Only meetings stay on your device and cannot be shared.');
  const owner = ownerRow(input.ownerId);
  if (input.source === 'invitation' && !owner.email_verified_at) {
    throw new ApiError(403, 'email_unverified', 'Confirm your email address before inviting people.');
  }
  const settings = getSettings(owner.id);
  const base = validateParts(input.parts);
  const opts = normaliseOptions(input.options, input.source);
  if (!input.recipients.length) throw badRequest('Add at least one person to share with.');
  if (input.recipients.length > SHARING_LIMITS.maxRecipientsPerShare) {
    throw badRequest(`You can share with up to ${SHARING_LIMITS.maxRecipientsPerShare} people at a time.`);
  }
  const resolved = resolveRecipients(owner, input.recipients, input.source, settings.externalSharingAllowed);
  const blocked = resolved.filter((r) => r.blocked);
  if (blocked.some((r) => r.blocked === 'external_disabled')) {
    throw new ApiError(403, 'external_sharing_disabled', 'Sharing outside your organisation is turned off in your sharing settings.', {
      emails: blocked.filter((r) => r.blocked === 'external_disabled').map((r) => r.email),
    });
  }
  if (blocked.some((r) => r.blocked === 'self')) throw new ApiError(400, 'cannot_share_with_self', 'You already own this meeting.');
  if (blocked.some((r) => r.blocked === 'invalid_email')) {
    throw new ApiError(400, 'invalid_email', 'Some email addresses are not valid.', { emails: blocked.filter((r) => r.blocked === 'invalid_email').map((r) => r.email) });
  }
  if (blocked.length) throw new ApiError(400, 'no_account', 'Some people do not have an account.');

  const ready = new Set(readyParts(m.id));
  const deferredAll = new Set<SharePart>();
  const plan = resolved.map((r) => {
    const selected = r.parts ?? base;
    if (!selected.length) throw badRequest('Choose at least one part to share.');
    const share = selected.filter((p) => ready.has(p));
    const deferred = selected.filter((p) => !ready.has(p));
    deferred.forEach((p) => deferredAll.add(p));
    return { ...r, share, deferred };
  });
  const toShare = plan.filter((r) => r.share.length);
  if (!toShare.length) {
    throw new ApiError(409, 'nothing_ready', 'None of the parts you chose are ready yet. Your choices are kept — share again when they are ready.', {
      deferredParts: orderParts(deferredAll),
    });
  }

  const sourceRef = input.sourceRef ?? null;
  const batchId = newId();
  const passwordHash = opts.password ? hashPassword(opts.password) : null;
  const now = Date.now();
  const created: { id: string; token: string | null; r: (typeof toShare)[number] }[] = [];
  const updated: { id: string; userId: string | null }[] = [];
  const grantIds: string[] = [];

  if (input.source === 'invitation') {
    for (const r of toShare) if (!liveGrant(m.id, 'invitation', sourceRef, r.email)) rateLimit(`share-invite:${owner.id}`, SHARING_LIMITS.invitesPerHour, 3600_000);
  }

  db().tx(() => {
    for (const r of toShare) {
      const ex = liveGrant(m.id, input.source, sourceRef, r.email);
      const existing = ex ? expireIfDue(ex, now) : undefined;
      if (existing && (LIVE_STATES as string[]).includes(existing.state)) {
        // Re-sharing to someone who already has access only ADDS the newly confirmed parts.
        const merged = orderParts([...grantParts(existing), ...r.share]);
        if (merged.length !== grantParts(existing).length) {
          db().run('UPDATE share_grants SET parts_json = ?, updated_at = ? WHERE id = ?', [JSON.stringify(merged), now, existing.id]);
          audit('share.parts_added', { ownerId: owner.id, actorId: owner.id, targetKind: 'share_grant', targetId: existing.id, data: { parts: merged } });
          updated.push({ id: existing.id, userId: existing.recipient_user_id });
        }
        grantIds.push(existing.id);
        continue;
      }
      const id = newId();
      const token = input.source === 'invitation' ? randomToken(32) : null;
      const state = input.source === 'invitation' ? 'pending' : 'accepted';
      db().run(
        `INSERT INTO share_grants (id, meeting_id, owner_id, source, source_ref, batch_id, recipient_email, recipient_user_id, is_external, parts_json,
                                   can_download, can_copy, online_only, state, token_hash, token_issued_at, password_hash, expires_at, accepted_at,
                                   created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          m.id,
          owner.id,
          input.source,
          sourceRef,
          batchId,
          r.email,
          state === 'accepted' ? r.userId : null,
          r.isExternal ? 1 : 0,
          JSON.stringify(r.share),
          opts.canDownload ? 1 : 0,
          opts.canCopy ? 1 : 0,
          opts.onlineOnly ? 1 : 0,
          state,
          token ? sha256(token) : null,
          token ? now : null,
          input.source === 'invitation' ? passwordHash : null,
          opts.expiresAt,
          state === 'accepted' ? now : null,
          now,
          now,
        ],
      );
      recordTransition('invitation', id, null, 'pending', owner.id, input.source);
      if (state === 'accepted') recordTransition('invitation', id, 'pending', 'accepted', owner.id, input.source);
      link({ kind: 'meeting', id: m.id }, { kind: 'share', id }, 'share_snapshot');
      audit('share.created', {
        ownerId: owner.id,
        actorId: owner.id,
        targetKind: 'share_grant',
        targetId: id,
        data: { meetingId: m.id, source: input.source, parts: r.share, external: r.isExternal, expires: !!opts.expiresAt, password: !!passwordHash },
      });
      created.push({ id, token, r });
      grantIds.push(id);
    }
  });

  // Side effects only after the transaction committed.
  let emailsQueued = 0;
  for (const c of created) {
    if (c.token) {
      queueEmail({
        ...invitationEmail({
          to: c.r.email,
          ownerName: owner.display_name,
          title: m.title,
          parts: c.r.share,
          url: invitationUrl(c.token),
          expiresAt: opts.expiresAt,
          hasPassword: !!passwordHash,
          timezone: settings.timezone,
        }),
        kind: 'share.invitation',
        userId: owner.id,
      });
      emailsQueued++;
      const existingAccount = getUserByEmail(c.r.email);
      if (existingAccount) {
        notify({ userId: existingAccount.id, kind: 'share.invited', title: `${owner.display_name} invited you to a meeting`, body: 'Open Shared with me to accept.', link: '/shared', dedupeKey: `share-invite:${c.id}` });
        publish(existingAccount.id, 'share.updated', {});
      }
    } else if (c.r.userId) {
      notify({ userId: c.r.userId, kind: 'share.received', title: `${owner.display_name} shared a meeting with you`, body: 'Open Shared with me to view it.', link: `/v/${c.id}`, dedupeKey: `share:${c.id}` });
      publish(c.r.userId, 'share.updated', {});
    }
  }
  for (const u of updated) {
    if (u.userId) {
      notify({ userId: u.userId, kind: 'share.updated', title: `${owner.display_name} shared more of a meeting with you`, link: `/v/${u.id}`, dedupeKey: `share-more:${u.id}`, dedupeWindowMs: 5 * 60_000 });
      publish(u.userId, 'share.updated', {});
    }
  }

  if (input.source === 'invitation') {
    const deferredRecipients = plan.filter((r) => r.deferred.length).map((r) => ({ email: r.email, parts: r.deferred }));
    if (deferredRecipients.length) {
      const draft: ShareDraft = {
        recipients: deferredRecipients,
        parts: orderParts(deferredAll),
        options: { expiresAt: opts.expiresAt, canDownload: opts.canDownload, canCopy: opts.canCopy, onlineOnly: opts.onlineOnly },
      };
      saveDraft(m.id, owner.id, 'deferred', draft);
    } else clearDraft(m.id, owner.id);
  }
  publish(owner.id, 'share.updated', { meetingId: m.id });
  log.info('share.created', { meetingId: m.id, source: input.source, created: created.length, updated: updated.length, deferred: deferredAll.size });
  return { grantIds, created: created.map((c) => c.id), updated: updated.map((u) => u.id), deferredParts: orderParts(deferredAll), batchId, emailsQueued };
}

// ───────────── Central access view + modify (APP07-F033.1) ─────────────

export function grantToDTO(g: GrantRow): GrantDTO {
  const name = g.recipient_user_id ? (db().get<{ display_name: string }>('SELECT display_name FROM users WHERE id = ?', [g.recipient_user_id])?.display_name ?? null) : null;
  return {
    id: g.id,
    email: g.recipient_email,
    name,
    hasAccount: !!g.recipient_user_id,
    isExternal: !!g.is_external,
    source: g.source,
    sourceRef: g.source_ref,
    batchId: g.batch_id,
    state: g.state,
    parts: grantParts(g),
    canDownload: !!g.can_download,
    canCopy: !!g.can_copy,
    onlineOnly: !!g.online_only,
    hasPassword: !!g.password_hash,
    expiresAt: g.expires_at,
    invitedAt: g.created_at,
    acceptedAt: g.accepted_at,
    revokedAt: g.revoked_at,
    revokeReason: g.revoke_reason,
    lastViewedAt: g.last_viewed_at,
  };
}

/** Owner-facing recipient list (callers must have verified ownership). Live grants first. */
export function listRecipients(meetingId: string): GrantDTO[] {
  const rows = grantsForMeeting(meetingId).map((g) => expireIfDue(g));
  const rank = (g: GrantRow) => ((LIVE_STATES as string[]).includes(g.state) ? 0 : 1);
  return rows.sort((a, b) => rank(a) - rank(b) || b.created_at - a.created_at).map(grantToDTO);
}

/** Recipient list as seen by a named invitee (APP07-F032.1). Pending people without accounts show no name. */
export function namedRecipients(meetingId: string): { name: string; email: string; external: boolean }[] {
  return grantsForMeeting(meetingId)
    .filter((g) => g.source === 'invitation' && (LIVE_STATES as string[]).includes(g.state))
    .map((g) => {
      const dto = grantToDTO(g);
      return { name: dto.name ?? 'Invited guest', email: dto.email, external: dto.isExternal };
    });
}

function ownedGrant(ownerId: string, grantId: string): GrantRow {
  const g = getGrant(grantId);
  if (!g || g.owner_id !== ownerId) throw notFound('Share not found');
  return expireIfDue(g);
}

export function updateGrant(
  ownerId: string,
  grantId: string,
  patch: { parts?: SharePart[]; canDownload?: boolean; canCopy?: boolean; onlineOnly?: boolean; expiresAt?: number | null; password?: string | null },
): GrantDTO {
  const g = ownedGrant(ownerId, grantId);
  if (!(LIVE_STATES as string[]).includes(g.state)) throw new ApiError(409, 'share_not_live', 'This access has already ended. Share again to give new access.');
  const m = getOwnedMeeting(g.meeting_id, ownerId);
  const sets: string[] = [];
  const params: (string | number | null)[] = [];
  const changed: string[] = [];
  if (patch.parts !== undefined) {
    const parts = validateParts(patch.parts);
    if (!parts.length) throw badRequest('Choose at least one part, or remove their access instead.');
    const old = new Set(grantParts(g));
    const added = parts.filter((p) => !old.has(p));
    if (added.length) {
      const ready = new Set(readyParts(m.id));
      if (added.some((p) => !ready.has(p))) throw new ApiError(409, 'part_not_ready', 'That part is not ready yet. Unfinished outputs are never shared.');
      if (g.is_external && !getSettings(ownerId).externalSharingAllowed) {
        throw new ApiError(403, 'external_sharing_disabled', 'Sharing outside your organisation is turned off in your sharing settings.');
      }
    }
    sets.push('parts_json = ?');
    params.push(JSON.stringify(parts));
    changed.push('parts');
  }
  const onlineOnly = patch.onlineOnly ?? !!g.online_only;
  if (patch.onlineOnly !== undefined) {
    sets.push('online_only = ?');
    params.push(onlineOnly ? 1 : 0);
    changed.push('online_only');
  }
  if (patch.canDownload !== undefined || patch.onlineOnly !== undefined) {
    sets.push('can_download = ?');
    params.push((patch.canDownload ?? !!g.can_download) && !onlineOnly ? 1 : 0);
    changed.push('download');
  }
  if (patch.canCopy !== undefined) {
    sets.push('can_copy = ?');
    params.push(patch.canCopy ? 1 : 0);
    changed.push('copy');
  }
  if (patch.expiresAt !== undefined) {
    if (patch.expiresAt !== null && (!Number.isFinite(patch.expiresAt) || patch.expiresAt <= Date.now() + 60_000)) {
      throw badRequest('Choose an expiry time in the future, or remove access now instead.', { code: 'bad_expiry' });
    }
    sets.push('expires_at = ?');
    params.push(patch.expiresAt);
    changed.push('expiry');
  }
  if (patch.password !== undefined) {
    if (g.source !== 'invitation' || g.state !== 'pending') throw badRequest('Passwords can only be changed on invitations that have not been accepted yet.');
    if (patch.password) {
      if (!flagEnabled('invitation_passwords')) throw new ApiError(400, 'invitation_passwords_off', 'Passwords on invitation links are turned off.');
      assertPasswordAcceptable(patch.password);
    }
    sets.push('password_hash = ?', 'password_failed = 0', 'password_locked_until = NULL');
    params.push(patch.password ? hashPassword(patch.password) : null);
    changed.push('password');
  }
  if (!sets.length) return grantToDTO(g);
  db().run(`UPDATE share_grants SET ${sets.join(', ')}, updated_at = ? WHERE id = ?`, [...params, Date.now(), g.id]);
  audit('share.modified', { ownerId, actorId: ownerId, targetKind: 'share_grant', targetId: g.id, data: { changed } });
  publish(ownerId, 'share.updated', { meetingId: g.meeting_id });
  if (g.recipient_user_id) publish(g.recipient_user_id, 'share.updated', {});
  return grantToDTO(getGrant(g.id)!);
}

// ───────────── Revocation (APP07-F033.1, APP07-F035.1) ─────────────

function revokeRows(rows: GrantRow[], actorId: string | null, reason: string): number {
  const now = Date.now();
  const touched: GrantRow[] = [];
  db().tx(() => {
    for (const g of rows) {
      if (!(LIVE_STATES as string[]).includes(g.state)) continue;
      recordTransition('invitation', g.id, g.state, 'revoked', actorId, reason);
      db().run("UPDATE share_grants SET state = 'revoked', token_hash = NULL, revoked_at = ?, revoke_reason = ?, updated_at = ? WHERE id = ?", [now, reason, now, g.id]);
      audit('share.revoked', { ownerId: g.owner_id, actorId, targetKind: 'share_grant', targetId: g.id, data: { reason } });
      touched.push(g);
    }
    // Online-confirmed revocation removes the recipient's private notes when no other access remains.
    for (const g of touched) if (g.recipient_user_id) purgeRecipientNotesIfNoAccess(g.recipient_user_id, g.meeting_id, now);
  });
  const owners = new Set<string>();
  for (const g of touched) {
    owners.add(`${g.owner_id}|${g.meeting_id}`);
    if (g.recipient_user_id) publish(g.recipient_user_id, 'share.updated', {});
  }
  for (const k of owners) {
    const [ownerId, meetingId] = k.split('|');
    publish(ownerId, 'share.updated', { meetingId });
  }
  if (touched.length) log.info('share.revoked', { count: touched.length, reason });
  return touched.length;
}

/** Revoke individuals (one or many). Every id must belong to the owner, otherwise nothing happens (IDOR-safe). */
export function revokeGrants(ownerId: string, grantIds: string[], reason = 'owner_revoked'): number {
  const rows = [...new Set(grantIds)].map((id) => ownedGrant(ownerId, id));
  return revokeRows(rows, ownerId, reason);
}

/** Revoke a group: everyone added in one share-sheet confirmation. */
export function revokeBatch(ownerId: string, batchId: string): number {
  const rows = db().all<GrantRow>("SELECT * FROM share_grants WHERE owner_id = ? AND batch_id = ? AND state IN ('pending','accepted')", [ownerId, batchId]);
  if (!rows.length) throw notFound('Group not found');
  return revokeRows(rows, ownerId, 'owner_revoked_group');
}

/** Revoke every External Recipient on one meeting. */
export function revokeExternal(ownerId: string, meetingId: string): number {
  getOwnedMeeting(meetingId, ownerId);
  const rows = db().all<GrantRow>("SELECT * FROM share_grants WHERE owner_id = ? AND meeting_id = ? AND is_external = 1 AND state IN ('pending','accepted')", [ownerId, meetingId]);
  return revokeRows(rows, ownerId, 'owner_revoked_external');
}

function revokeLinksWhere(where: string, params: string[], reason: string) {
  const now = Date.now();
  const links = db().all<{ id: string; owner_id: string; meeting_id: string }>(`SELECT id, owner_id, meeting_id FROM share_links WHERE state = 'active' AND ${where}`, params);
  for (const l of links) {
    db().run("UPDATE share_links SET state = 'revoked', revoked_at = ?, revoke_reason = ?, updated_at = ? WHERE id = ?", [now, reason, now, l.id]);
    audit('link.revoked', { ownerId: l.owner_id, actorId: null, targetKind: 'share_link', targetId: l.id, data: { reason } });
  }
  return links.length;
}

/**
 * Deletion, discard and account closure call this (APP07-F033.1 "deleting a meeting stops links").
 * Revokes every grant and public link for the meeting and removes recipients' private notes on it.
 * Restoring the meeting later never re-opens them (visibility is never widened automatically).
 */
export function revokeAllForMeeting(meetingId: string, reason: string): { grants: number; links: number } {
  const rows = db().all<GrantRow>("SELECT * FROM share_grants WHERE meeting_id = ? AND state IN ('pending','accepted')", [meetingId]);
  let links = 0;
  let grants = 0;
  db().tx(() => {
    grants = revokeRows(rows, null, reason);
    links = revokeLinksWhere('meeting_id = ?', [meetingId], reason);
    const now = Date.now();
    db().run(
      `UPDATE personal_notes SET body = '', title = NULL, deleted_at = ?, updated_at = ? WHERE meeting_id = ? AND kind = 'recipient_note' AND deleted_at IS NULL
         AND owner_id <> COALESCE((SELECT owner_id FROM meetings WHERE id = ?), '')`,
      [now, now, meetingId, meetingId],
    );
  });
  const m = getMeeting(meetingId);
  if (m) publish(m.owner_id, 'share.updated', { meetingId });
  return { grants, links };
}

/** Account closure: stop every share and public link the user owns. */
export function revokeAllForOwner(ownerId: string, reason = 'account_closed'): { grants: number; links: number } {
  const rows = db().all<GrantRow>("SELECT * FROM share_grants WHERE owner_id = ? AND state IN ('pending','accepted')", [ownerId]);
  let grants = 0;
  let links = 0;
  db().tx(() => {
    grants = revokeRows(rows, null, reason);
    links = revokeLinksWhere('owner_id = ?', [ownerId], reason);
  });
  return { grants, links };
}

/** Account closure (recipient side): end access the user received, and remove their recipient notes. */
export function revokeAllReceivedBy(userId: string, reason = 'recipient_account_closed'): number {
  const u = getUserById(userId);
  if (!u) return 0;
  const rows = db().all<GrantRow>(
    "SELECT * FROM share_grants WHERE (recipient_user_id = ? OR (recipient_email = ? AND state = 'pending')) AND state IN ('pending','accepted')",
    [userId, normaliseEmail(u.email)],
  );
  return revokeRows(rows, null, reason);
}

/** Chat / Meeting Room membership changes: revoke grants created through that path (optionally one member). */
export function revokeSourceShares(input: { source: 'chat' | 'room'; sourceRef: string; userId?: string }): number {
  const rows = db().all<GrantRow>(
    `SELECT * FROM share_grants WHERE source = ? AND source_ref = ? AND state IN ('pending','accepted') ${input.userId ? 'AND recipient_user_id = ?' : ''}`,
    input.userId ? [input.source, input.sourceRef, input.userId] : [input.source, input.sourceRef],
  );
  return revokeRows(rows, null, 'source_removed');
}

/** Resend = rotate the invitation link for the SAME recipient (never expands the audience); the old link stops working. */
export function resendInvitation(ownerId: string, grantId: string): GrantDTO {
  const g = ownedGrant(ownerId, grantId);
  if (g.source !== 'invitation' || g.state !== 'pending') throw new ApiError(409, 'not_pending', 'Only invitations that have not been accepted can be resent.');
  const m = getOwnedMeeting(g.meeting_id, ownerId);
  const owner = ownerRow(ownerId);
  rateLimit(`share-invite:${owner.id}`, SHARING_LIMITS.invitesPerHour, 3600_000);
  const token = randomToken(32);
  const now = Date.now();
  db().run('UPDATE share_grants SET token_hash = ?, token_issued_at = ?, updated_at = ? WHERE id = ?', [sha256(token), now, now, g.id]);
  queueEmail({
    ...invitationEmail({
      to: g.recipient_email,
      ownerName: owner.display_name,
      title: m.title,
      parts: grantParts(g),
      url: invitationUrl(token),
      expiresAt: g.expires_at,
      hasPassword: !!g.password_hash,
      timezone: getSettings(owner.id).timezone,
      resent: true,
    }),
    kind: 'share.invitation',
    userId: owner.id,
  });
  audit('share.invitation_resent', { ownerId, actorId: ownerId, targetKind: 'share_grant', targetId: g.id });
  publish(ownerId, 'share.updated', { meetingId: g.meeting_id });
  return grantToDTO(getGrant(g.id)!);
}

// ───────────── Acceptance (APP07-F033: register + sign in with the invited address) ─────────────

export interface InvitationInfo {
  status: 'valid' | 'accepted' | 'invalid';
  grantId: string | null;
  meetingId: string | null;
  ownerName: string | null;
  maskedEmail: string | null;
  hasPassword: boolean;
  /** Parts on the invitation — render only to the matching signed-in account. */
  parts: SharePart[];
  /** Exact invited address — compare server-side only; never render it to a non-matching viewer. */
  email: string | null;
}

export function invitationInfo(token: string): InvitationInfo {
  const none: InvitationInfo = { status: 'invalid', grantId: null, meetingId: null, ownerName: null, maskedEmail: null, hasPassword: false, parts: [], email: null };
  const raw = getGrantByToken(token);
  if (!raw || raw.source !== 'invitation') return none;
  const g = expireIfDue(raw);
  const m = getMeeting(g.meeting_id);
  if (!m || m.lifecycle_state !== 'active' || !(LIVE_STATES as string[]).includes(g.state)) return none;
  return {
    status: g.state === 'accepted' ? 'accepted' : 'valid',
    grantId: g.id,
    meetingId: g.meeting_id,
    ownerName: getUserById(g.owner_id)?.display_name ?? null,
    maskedEmail: maskEmail(g.recipient_email),
    hasPassword: !!g.password_hash,
    parts: grantParts(g),
    email: g.recipient_email,
  };
}

export function acceptInvitation(input: { user: SessionUser; token?: string | null; grantId?: string | null; password?: string | null }): { grantId: string; meetingId: string } {
  const { user } = input;
  rateLimit(`share-accept:${user.id}`, SHARING_LIMITS.acceptAttemptsPerMinute, 60_000);
  const raw = input.token ? getGrantByToken(input.token) : input.grantId ? getGrant(input.grantId) : undefined;
  if (!raw || raw.source !== 'invitation') throw notFound('This invitation is not valid. It may have been replaced by a newer one.');
  const g = expireIfDue(raw);
  if (g.state === 'accepted') {
    if (g.recipient_user_id === user.id) return { grantId: g.id, meetingId: g.meeting_id };
    throw notFound('This invitation is not valid.');
  }
  if (g.state === 'expired') throw new ApiError(410, 'invitation_expired', 'This invitation has expired. Ask the owner to share the meeting again.');
  if (g.state === 'revoked') throw new ApiError(410, 'invitation_revoked', 'The owner withdrew this invitation.');
  // Grant binds to the account email that was invited — nobody else can claim it.
  if (normaliseEmail(user.email) !== normaliseEmail(g.recipient_email)) {
    throw new ApiError(403, 'email_mismatch', 'This invitation was sent to a different email address. Sign in with that address to open it.');
  }
  // Without the emailed token, proof of the address comes from a confirmed email.
  if (!input.token && !user.emailVerified) {
    throw new ApiError(403, 'email_unverified', 'Open the link in your invitation email, or confirm your email address first.');
  }
  const m = getMeeting(g.meeting_id);
  if (!m || m.lifecycle_state !== 'active') throw new ApiError(410, 'meeting_unavailable', 'This meeting is no longer available.');
  if (g.password_hash) {
    if (!input.password) throw new ApiError(403, 'password_required', 'Enter the password the owner gave you.');
    checkSharePassword('share_grants', g, input.password);
  }
  const now = Date.now();
  db().tx(() => {
    recordTransition('invitation', g.id, 'pending', 'accepted', user.id, 'accepted');
    db().run("UPDATE share_grants SET state = 'accepted', recipient_user_id = ?, accepted_at = ?, updated_at = ? WHERE id = ? AND state = 'pending'", [user.id, now, now, g.id]);
  });
  audit('share.accepted', { ownerId: g.owner_id, actorId: user.id, targetKind: 'share_grant', targetId: g.id });
  notify({ userId: g.owner_id, kind: 'share.accepted', title: `${user.displayName} accepted your invitation`, link: `/meetings/${g.meeting_id}/share`, dedupeKey: `share-accepted:${g.id}` });
  publish(g.owner_id, 'share.updated', { meetingId: g.meeting_id });
  publish(user.id, 'share.updated', {});
  return { grantId: g.id, meetingId: g.meeting_id };
}

// ───────────── Shared with me (APP07-F035, C-10) ─────────────

export function listSharedWithMe(user: SessionUser): { shared: SharedWithMeItem[]; pending: PendingInvitationItem[]; removed: RemovedAccessItem[] } {
  const now = Date.now();
  const ownerName = (id: string) => getUserById(id)?.display_name ?? 'Someone';
  const accepted = db()
    .all<GrantRow>("SELECT * FROM share_grants WHERE recipient_user_id = ? AND state = 'accepted' ORDER BY created_at DESC", [user.id])
    .map((g) => expireIfDue(g, now))
    .filter((g) => g.state === 'accepted');
  const byMeeting = new Map<string, GrantRow[]>();
  for (const g of accepted) byMeeting.set(g.meeting_id, [...(byMeeting.get(g.meeting_id) ?? []), g]);
  const shared: SharedWithMeItem[] = [];
  for (const [meetingId, gs] of byMeeting) {
    const m = getMeeting(meetingId);
    if (!m || m.lifecycle_state !== 'active' || m.local_only) continue;
    const primary = gs.find((g) => g.source === 'invitation') ?? gs[0];
    shared.push({
      grantId: primary.id,
      meetingId,
      title: m.title,
      startedAt: m.started_at,
      ownerName: ownerName(m.owner_id),
      fromOutsideOrg: (getUserById(m.owner_id)?.email_domain ?? '') !== user.emailDomain,
      parts: orderParts(gs.flatMap(grantParts)),
      sharedAt: Math.min(...gs.map((g) => g.accepted_at ?? g.created_at)),
      expiresAt: gs.reduce<number | null>((min, g) => (g.expires_at && (min === null || g.expires_at < min) ? g.expires_at : min), null),
      onlineOnly: gs.some((g) => !!g.online_only),
    });
  }
  const pending: PendingInvitationItem[] = db()
    .all<GrantRow>("SELECT * FROM share_grants WHERE recipient_email = ? AND source = 'invitation' AND state = 'pending' ORDER BY created_at DESC", [normaliseEmail(user.email)])
    .map((g) => expireIfDue(g, now))
    .filter((g) => g.state === 'pending')
    .flatMap((g) => {
      const m = getMeeting(g.meeting_id);
      if (!m || m.lifecycle_state !== 'active') return [];
      return [
        {
          grantId: g.id,
          ownerName: ownerName(g.owner_id),
          // The title is shown only once the address is proven (confirmed email).
          title: user.emailVerified ? m.title : null,
          parts: grantParts(g),
          invitedAt: g.created_at,
          expiresAt: g.expires_at,
          canAcceptHere: user.emailVerified,
          hasPassword: !!g.password_hash,
        },
      ];
    });
  const liveMeetings = new Set(shared.map((s) => s.meetingId));
  const removed: RemovedAccessItem[] = db()
    .all<GrantRow>(
      "SELECT * FROM share_grants WHERE recipient_user_id = ? AND state IN ('revoked','expired') AND recipient_ack_at IS NULL AND updated_at > ? ORDER BY updated_at DESC LIMIT 50",
      [user.id, now - 30 * 86400_000],
    )
    .filter((g) => !liveMeetings.has(g.meeting_id) && !/^recipient_/.test(g.revoke_reason ?? ''))
    .map((g) => ({
      grantId: g.id,
      ownerName: ownerName(g.owner_id),
      reason: g.state === 'expired' ? ('expired' as const) : /^meeting_|account_closed/.test(g.revoke_reason ?? '') ? ('meeting_removed' as const) : ('revoked' as const),
      at: g.revoked_at ?? g.updated_at,
      notesRemoved: !!g.notes_purged_at,
    }));
  return { shared, pending, removed };
}

export function acknowledgeRemoved(userId: string, grantId: string) {
  const res = db().run(
    "UPDATE share_grants SET recipient_ack_at = ? WHERE id = ? AND recipient_user_id = ? AND state IN ('revoked','expired') AND recipient_ack_at IS NULL",
    [Date.now(), grantId, userId],
  );
  if (!Number(res.changes)) throw notFound('Notice not found');
}

export function markViewed(grantIds: string[]) {
  const now = Date.now();
  for (const id of grantIds) db().run('UPDATE share_grants SET last_viewed_at = ? WHERE id = ?', [now, id]);
}

export function assertOwnerCanShare(ownerId: string) {
  const o = ownerRow(ownerId);
  if (!o.email_verified_at) throw forbidden('Confirm your email address before sharing.');
}
