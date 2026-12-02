import 'server-only';
import { db } from '@/server/db';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { isSharePart, PUBLIC_LINK_PARTS, SHAREABLE_PARTS } from './config';
import { expireIfDue, getLinkByToken, grantParts, type GrantRow, type LinkRow } from './repo';
import { verifyUnlock } from './passwords';
import { createShares, type ShareOptions, type ShareResult } from './grants';

/**
 * INTERFACE (owned by CS-15): one Access Policy engine for every sharing path (X-11).
 * Parts: audio | transcript | summary | notes | actions. Recipients see published versions only.
 *
 * Paths that MUST call evaluateAccess before returning meeting content to anyone but the owner:
 * invitations / recipient viewer (APP07-F035), public links (APP07-F031), chat shares and Meeting Rooms
 * (shareMeetingParts source 'chat' | 'room'), exports of shared content.
 *
 * APP02-F022: there is no 'ai_chat' SharePart — the owner's AI chats (and every private note kind) can never
 * be granted through any path; untyped callers passing such a string are denied by the runtime guard.
 */
export type SharePart = 'audio' | 'transcript' | 'summary' | 'notes' | 'actions';

export type AccessDenyReason =
  | 'not_found'
  | 'part_not_shareable'
  | 'part_not_shared'
  | 'meeting_unavailable'
  | 'local_only'
  | 'owner_unavailable'
  | 'sign_in_required'
  | 'no_access'
  | 'link_invalid'
  | 'link_revoked'
  | 'link_expired'
  | 'links_disabled'
  | 'password_required';

export interface AccessDecision {
  allowed: boolean;
  parts: SharePart[];
  rights: { view: boolean; download: boolean; copy: boolean };
  via: 'owner' | 'invitation' | 'public_link' | 'chat' | 'room' | 'none';
  /** Additive detail (CS-15). */
  reason?: AccessDenyReason;
  /** APP07-F035.1 "view online only, no offline copy": no downloads, no-store responses. */
  onlineOnly?: boolean;
  /** Grants that produced this decision (recipient paths). */
  grantIds?: string[];
  /** Public link that produced this decision. */
  linkId?: string;
  /** Public link is password-protected and this request has not unlocked it (APP08-F002). */
  requiresPassword?: boolean;
  /** Earliest expiry among the grants/link in play. */
  expiresAt?: number | null;
}

const NO_RIGHTS = { view: false, download: false, copy: false };

function deny(reason: AccessDenyReason, extra: Partial<AccessDecision> = {}): AccessDecision {
  return { allowed: false, parts: [], rights: { ...NO_RIGHTS }, via: 'none', reason, ...extra };
}

const VIA_PRIORITY: GrantRow['source'][] = ['invitation', 'room', 'chat'];

/**
 * Combine a recipient's live grants. Parts are the union of what was explicitly granted; rights for a
 * specific part come only from grants that include that part (no cross-part leakage of download rights);
 * "online only" is the strictest of the relevant grants.
 */
export function decisionFromGrants(grants: GrantRow[], part?: SharePart): AccessDecision {
  const live = grants.filter((g) => g.state === 'accepted');
  if (!live.length) return deny('no_access');
  const parts = SHAREABLE_PARTS.filter((p) => live.some((g) => grantParts(g).includes(p)));
  const relevant = part ? live.filter((g) => grantParts(g).includes(part)) : live;
  const via = VIA_PRIORITY.find((s) => live.some((g) => g.source === s)) ?? 'invitation';
  const base = {
    parts,
    via,
    grantIds: live.map((g) => g.id),
    expiresAt: live.reduce<number | null>((min, g) => (g.expires_at && (min === null || g.expires_at < min) ? g.expires_at : min), null),
  };
  if (!relevant.length) return { ...deny('part_not_shared'), ...base };
  const onlineOnly = relevant.some((g) => !!g.online_only);
  return {
    ...base,
    allowed: true,
    onlineOnly,
    rights: { view: true, download: !onlineOnly && relevant.some((g) => !!g.can_download), copy: relevant.some((g) => !!g.can_copy) },
    reason: undefined,
  };
}

function ownerDecision(): AccessDecision {
  return { allowed: true, parts: [...SHAREABLE_PARTS], rights: { view: true, download: true, copy: true }, via: 'owner', onlineOnly: false };
}

function revokeLinkBySettings(link: LinkRow) {
  const now = Date.now();
  db().run("UPDATE share_links SET state = 'revoked', revoked_at = ?, revoke_reason = 'settings_disabled', updated_at = ? WHERE id = ? AND state = 'active'", [now, now, link.id]);
}

function evaluateLink(meetingId: string, ownerId: string, token: string, unlock: string | null | undefined, part?: SharePart): AccessDecision {
  const link = getLinkByToken(token);
  if (!link || link.meeting_id !== meetingId) return deny('link_invalid');
  if (link.state !== 'active') return deny('link_revoked');
  if (link.expires_at && link.expires_at <= Date.now()) return deny('link_expired');
  // APP07-F031: public links can be disabled in personal settings. Disabling revokes them for good, so
  // turning the setting back on never silently re-opens old links (visibility never widened automatically).
  if (!getSettings(ownerId).publicLinksAllowed) {
    revokeLinkBySettings(link);
    return deny('links_disabled');
  }
  const extra = { via: 'public_link' as const, linkId: link.id, expiresAt: link.expires_at };
  // A public link NEVER exposes anything but the summary — with or without a password (APP07-F032, APP08-F002).
  if (part && !PUBLIC_LINK_PARTS.includes(part)) return deny('part_not_shared', extra);
  if (link.password_hash && !verifyUnlock(link, unlock)) return deny('password_required', { ...extra, requiresPassword: true });
  return { allowed: true, parts: [...PUBLIC_LINK_PARTS], rights: { view: true, download: false, copy: true }, onlineOnly: false, ...extra };
}

/** Accepted, unexpired grants for one recipient on one meeting (expiry applied lazily). */
export function liveGrantsFor(meetingId: string, userId: string): GrantRow[] {
  return db()
    .all<GrantRow>("SELECT * FROM share_grants WHERE meeting_id = ? AND recipient_user_id = ? AND state = 'accepted'", [meetingId, userId])
    .map((g) => expireIfDue(g))
    .filter((g) => g.state === 'accepted');
}

export function evaluateAccess(input: {
  userId: string | null;
  meetingId: string;
  part?: SharePart;
  linkToken?: string | null;
  /** Signed unlock proof for a password-protected public link (APP08-F002). */
  linkUnlock?: string | null;
}): AccessDecision {
  if (input.part !== undefined && !isSharePart(input.part)) return deny('part_not_shareable'); // APP02-F022 guard
  const m = getMeeting(input.meetingId);
  if (!m) return deny('not_found');
  if (input.userId && input.userId === m.owner_id) return ownerDecision();
  // Deleting / discarding a meeting stops every link and grant immediately (APP07-F033.1).
  if (m.lifecycle_state !== 'active') return deny('meeting_unavailable');
  // Local Only meetings are never exposed remotely.
  if (m.local_only) return deny('local_only');
  const owner = db().get<{ status: string }>('SELECT status FROM users WHERE id = ?', [m.owner_id]);
  if (!owner || owner.status === 'closed') return deny('owner_unavailable');

  if (input.linkToken) return evaluateLink(m.id, m.owner_id, input.linkToken, input.linkUnlock, input.part);
  // Invited recipients always sign in (APP07-F033, APP07-F035); a password never replaces that.
  if (!input.userId) return deny('sign_in_required');
  return decisionFromGrants(liveGrantsFor(m.id, input.userId), input.part);
}

/**
 * Share selected parts with specific people (used by invitations, chat shares and Meeting Rooms).
 * Nothing is created or sent unless `confirmed` is true (APP07-F033). Parts that are not ready yet are
 * NOT shared (unfinished outputs are never shared as complete); they come back in `deferredParts` (OQ-46).
 */
export function shareMeetingParts(input: {
  ownerId: string;
  meetingId: string;
  recipients: { userId?: string; email?: string; parts?: SharePart[] }[];
  parts: SharePart[];
  source: 'invitation' | 'chat' | 'room';
  confirmed: boolean;
  /** Chat thread / room id so membership changes can revoke exactly these grants. */
  sourceRef?: string | null;
  options?: ShareOptions;
}): ShareResult {
  return createShares(input);
}

export type { ShareOptions, ShareResult };
export {
  listRecipients,
  revokeAllForMeeting,
  revokeAllForOwner,
  revokeAllReceivedBy,
  revokeSourceShares,
} from './grants';
