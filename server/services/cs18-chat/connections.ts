import 'server-only';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { sha256 } from '@/server/lib/crypto';
import { env } from '@/server/config/env';
import { ApiError, badRequest, conflict, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { publish } from '@/server/lib/events';
import { PRODUCT_NAME } from '@/lib/brand';
import { getUserByEmail, normaliseEmail } from '@/server/services/cs01-identity/auth';
import { queueEmail } from '@/server/services/cs20-notify/outbox';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { addActivity } from './activity';
import { getOrCreateDirect } from './conversations';
import type { InvitationDto } from './dto';
import { areConnected, blockedEitherWay, hasBlocked, maskEmail, pair, people } from './people';

/**
 * Email-based connections and invitations (UF-02 R1). Invite by email → tokenised link by email;
 * people without accounts register first (APP07-F033 / OQ-45). Accept or decline. Block/report basics
 * are OQ-53 placeholders. Invitation statuses use the registry machine (X-05) where it has the state;
 * 'declined' is not in the registry yet (see docs/open-questions/diary-chat.md).
 */
/** OQ-53 placeholder: invitation link lifetime. */
export const INVITATION_TTL_MS = 14 * 86_400_000;

interface InvitationRow {
  id: string;
  inviter_id: string;
  email: string;
  invitee_id: string | null;
  token_hash: string;
  status: InvitationDto['status'];
  expires_at: number;
  responded_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface Actor {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
}

function effectiveStatus(r: InvitationRow): InvitationDto['status'] {
  return r.status === 'pending' && r.expires_at < Date.now() ? 'expired' : r.status;
}

function expireIfNeeded(r: InvitationRow) {
  if (r.status === 'pending' && r.expires_at < Date.now()) {
    recordTransition('invitation', r.id, 'pending', 'expired', null, 'ttl');
    db().run("UPDATE chat_invitations SET status = 'expired', updated_at = ? WHERE id = ?", [Date.now(), r.id]);
    return true;
  }
  return false;
}

function connect(a: string, b: string, invitationId: string | null) {
  const [x, y] = pair(a, b);
  db().run('INSERT OR IGNORE INTO chat_connections (user_a, user_b, invitation_id, created_at) VALUES (?, ?, ?, ?)', [x, y, invitationId, Date.now()]);
}

function inviteLink(token: string) {
  return `${env().APP_URL.replace(/\/$/, '')}/connect/${token}`;
}

function sendInviteEmail(inviter: Actor, email: string, token: string) {
  const url = inviteLink(token);
  const days = Math.round(INVITATION_TTL_MS / 86_400_000);
  // Plain text only. The inviter's verified email is shown so recipients can judge the sender (OQ-53).
  return queueEmail({
    to: email,
    subject: `${inviter.displayName} invited you to Team Chat on ${PRODUCT_NAME}`,
    text:
      `${inviter.displayName} (${inviter.email}) would like to connect with you on ${PRODUCT_NAME} Team Chat.\n\n` +
      `Accept or decline: ${url}\n\n` +
      `If you don't have an account yet, you'll be asked to create one with this email address first. ` +
      `The link expires in ${days} days.\n\nIf you weren't expecting this, you can ignore this email.`,
    kind: 'chat_invitation',
    userId: inviter.id,
  });
}

/**
 * Invite someone by email. Never reveals whether the address has an account or has blocked the inviter:
 * the response is the same in every case.
 */
export function createInvitation(inviter: Actor, emailInput: string): { invitationId: string; status: 'sent' | 'connected' } {
  const email = normaliseEmail(emailInput);
  if (email === normaliseEmail(inviter.email)) throw badRequest('You can’t invite yourself.');
  const target = getUserByEmail(email);
  if (target && areConnected(inviter.id, target.id)) throw conflict('You’re already connected with this person.', { code: 'already_connected' });
  if (target && hasBlocked(inviter.id, target.id)) throw badRequest('You’ve blocked this person. Unblock them first.');

  // They already invited me → treat my invitation as acceptance of theirs.
  if (target && !hasBlocked(target.id, inviter.id)) {
    const reverse = db().get<InvitationRow>("SELECT * FROM chat_invitations WHERE inviter_id = ? AND email = ? AND status = 'pending' AND expires_at > ?", [
      target.id,
      normaliseEmail(inviter.email),
      Date.now(),
    ]);
    if (reverse && inviter.emailVerified) {
      acceptRow(reverse, inviter);
      return { invitationId: reverse.id, status: 'connected' };
    }
  }

  const token = randomToken(32);
  const now = Date.now();
  const silent = !!target && hasBlocked(target.id, inviter.id);
  const existing = db().get<InvitationRow>("SELECT * FROM chat_invitations WHERE inviter_id = ? AND email = ? AND status = 'pending'", [inviter.id, email]);
  let id: string;
  const resend = !!existing && !expireIfNeeded(existing);
  if (existing && resend) {
    // Resend: rotate the token so only the newest email works.
    id = existing.id;
    db().run('UPDATE chat_invitations SET token_hash = ?, expires_at = ?, updated_at = ? WHERE id = ?', [sha256(token), now + INVITATION_TTL_MS, now, id]);
  } else {
    id = newId();
    recordTransition('invitation', id, null, 'pending', inviter.id);
    db().run(
      `INSERT INTO chat_invitations (id, inviter_id, email, token_hash, status, expires_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'pending', ?, ?, ?)`,
      [id, inviter.id, email, sha256(token), now + INVITATION_TTL_MS, now, now],
    );
  }
  // OQ-53 placeholder: a person who blocked the inviter never receives the email or an activity item.
  if (!silent) {
    sendInviteEmail(inviter, email, token);
    if (target && !resend) addActivity({ userId: target.id, kind: 'invitation', actorId: inviter.id, invitationId: id });
  }
  log.info('chat.invitation_created', { invitationId: id, resend });
  return { invitationId: id, status: 'sent' };
}

function acceptRow(inv: InvitationRow, user: Actor) {
  if (blockedEitherWay(inv.inviter_id, user.id)) throw new ApiError(403, 'cannot_connect', 'This invitation can’t be accepted.');
  const conversationId = db().tx(() => {
    recordTransition('invitation', inv.id, 'pending', 'accepted', user.id);
    db().run("UPDATE chat_invitations SET status = 'accepted', invitee_id = ?, responded_at = ?, updated_at = ? WHERE id = ?", [user.id, Date.now(), Date.now(), inv.id]);
    connect(inv.inviter_id, user.id, inv.id);
    // Any other pending invitations between the two are now moot.
    const others = db().all<{ id: string }>(
      "SELECT id FROM chat_invitations WHERE status = 'pending' AND id != ? AND ((inviter_id = ? AND email = ?) OR (inviter_id = ? AND email = ?))",
      [inv.id, inv.inviter_id, normaliseEmail(user.email), user.id, inv.email],
    );
    for (const o of others) {
      recordTransition('invitation', o.id, 'pending', 'accepted', user.id, 'connected');
      db().run("UPDATE chat_invitations SET status = 'accepted', responded_at = ?, updated_at = ? WHERE id = ?", [Date.now(), Date.now(), o.id]);
    }
    return getOrCreateDirect(user.id, inv.inviter_id).id;
  });
  addActivity({ userId: inv.inviter_id, kind: 'connection', actorId: user.id, conversationId, invitationId: inv.id });
  publish(user.id, 'chat.updated', { connection: true });
  return conversationId;
}

function loadForInvitee(where: { id?: string; token?: string }, user: Actor) {
  const row = where.token
    ? db().get<InvitationRow>('SELECT * FROM chat_invitations WHERE token_hash = ?', [sha256(where.token)])
    : db().get<InvitationRow>('SELECT * FROM chat_invitations WHERE id = ?', [where.id ?? '']);
  // The invitation belongs to an email address: only the account with that address can answer it.
  if (!row || normaliseEmail(row.email) !== normaliseEmail(user.email)) throw notFound('Invitation not found');
  // Without the emailed token, the account must have proven it owns the address.
  if (!where.token && !user.emailVerified) throw new ApiError(403, 'email_unverified', 'Confirm your email address first, or use the link in the invitation email.');
  return row;
}

export function respondToInvitation(input: { user: Actor; action: 'accept' | 'decline'; invitationId?: string; token?: string }) {
  const inv = loadForInvitee({ id: input.invitationId, token: input.token }, input.user);
  if (expireIfNeeded(inv)) throw new ApiError(410, 'expired', 'This invitation has expired. Ask for a new one.');
  if (inv.status !== 'pending') throw conflict(`This invitation was already ${inv.status}.`, { status: inv.status });
  if (input.action === 'accept') return { status: 'accepted' as const, conversationId: acceptRow(inv, input.user) };
  // 'declined' is outside the registry's invitation machine today (OQ-42 vocabulary); no transition row.
  db().run("UPDATE chat_invitations SET status = 'declined', invitee_id = ?, responded_at = ?, updated_at = ? WHERE id = ?", [input.user.id, Date.now(), Date.now(), inv.id]);
  publish(inv.inviter_id, 'chat.updated', { invitation: true });
  return { status: 'declined' as const, conversationId: null };
}

export function revokeInvitation(inviterId: string, invitationId: string) {
  const inv = db().get<InvitationRow>('SELECT * FROM chat_invitations WHERE id = ? AND inviter_id = ?', [invitationId, inviterId]);
  if (!inv) throw notFound('Invitation not found');
  if (inv.status !== 'pending') throw conflict(`This invitation was already ${effectiveStatus(inv)}.`);
  recordTransition('invitation', inv.id, 'pending', 'revoked', inviterId);
  db().run("UPDATE chat_invitations SET status = 'revoked', updated_at = ? WHERE id = ?", [Date.now(), inv.id]);
}

/** Read-only lookup for the /connect/[token] page. Exposes only what the link holder needs. */
export function lookupInvitationByToken(token: string) {
  if (!token || token.length > 128) return null;
  const row = db().get<InvitationRow>('SELECT * FROM chat_invitations WHERE token_hash = ?', [sha256(token)]);
  if (!row) return null;
  const inviter = db().get<{ display_name: string; email: string; status: string }>('SELECT display_name, email, status FROM users WHERE id = ?', [row.inviter_id]);
  return {
    id: row.id,
    status: inviter?.status === 'closed' ? ('revoked' as const) : effectiveStatus(row),
    email: row.email,
    emailMasked: maskEmail(row.email),
    inviterName: inviter?.display_name ?? 'Someone',
    inviterEmail: inviter?.email ?? '',
    expiresAt: row.expires_at,
  };
}

export function listInvitations(user: Actor): { received: InvitationDto[]; sent: InvitationDto[] } {
  const received = db().all<InvitationRow>(
    "SELECT * FROM chat_invitations WHERE email = ? AND status = 'pending' AND expires_at > ? ORDER BY created_at DESC LIMIT 100",
    [normaliseEmail(user.email), Date.now()],
  ).filter((r) => !hasBlocked(user.id, r.inviter_id));
  const sent = db().all<InvitationRow>(
    "SELECT * FROM chat_invitations WHERE inviter_id = ? AND status IN ('pending','declined','expired') ORDER BY created_at DESC LIMIT 100",
    [user.id],
  );
  const ppl = people(
    received.map((r) => r.inviter_id),
    user.id,
  );
  const inviterEmails = new Map(
    received.length
      ? db()
          .all<{ id: string; email: string }>(`SELECT id, email FROM users WHERE id IN (${received.map(() => '?').join(',')})`, received.map((r) => r.inviter_id))
          .map((r) => [r.id, r.email])
      : [],
  );
  return {
    // An invitee sees the inviter's (verified) email so they can tell who is asking.
    received: received.map((r) => ({
      id: r.id,
      status: effectiveStatus(r),
      email: r.email,
      inviter: { ...(ppl.get(r.inviter_id) ?? { id: r.inviter_id, displayName: 'Someone' }), email: inviterEmails.get(r.inviter_id) },
      createdAt: r.created_at,
      expiresAt: r.expires_at,
    })),
    sent: sent.map((r) => ({ id: r.id, status: effectiveStatus(r), email: r.email, inviter: null, createdAt: r.created_at, expiresAt: r.expires_at })),
  };
}

export function listConnections(userId: string) {
  const rows = db().all<{ other: string; created_at: number }>(
    'SELECT CASE WHEN user_a = ? THEN user_b ELSE user_a END AS other, created_at FROM chat_connections WHERE user_a = ? OR user_b = ? ORDER BY created_at DESC',
    [userId, userId, userId],
  );
  const ppl = people(
    rows.map((r) => r.other),
    userId,
  );
  return rows
    .map((r) => {
      const directKey = pair(userId, r.other).join(':');
      const dm = db().get<{ id: string }>('SELECT id FROM chat_conversations WHERE direct_key = ?', [directKey]);
      const p = ppl.get(r.other);
      return p ? { ...p, connectedAt: r.created_at, directConversationId: dm?.id ?? null } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export function removeConnection(userId: string, otherId: string) {
  const [x, y] = pair(userId, otherId);
  const r = db().run('DELETE FROM chat_connections WHERE user_a = ? AND user_b = ?', [x, y]);
  if (!Number(r.changes)) throw notFound('Connection not found');
  publish(userId, 'chat.updated', { connection: true });
  publish(otherId, 'chat.updated', { connection: true });
}

/** Someone the user can plausibly block/report: connected, shares a conversation, or invited them. */
function knows(userId: string, otherId: string) {
  if (areConnected(userId, otherId)) return true;
  if (
    db().get(
      'SELECT 1 AS ok FROM chat_members a JOIN chat_members b ON b.conversation_id = a.conversation_id WHERE a.user_id = ? AND b.user_id = ? LIMIT 1',
      [userId, otherId],
    )
  )
    return true;
  const me = db().get<{ email: string }>('SELECT email FROM users WHERE id = ?', [userId]);
  return !!(me && db().get('SELECT 1 AS ok FROM chat_invitations WHERE inviter_id = ? AND email = ? LIMIT 1', [otherId, me.email]));
}

/** Block (OQ-53 basics): removes the connection, stops DMs both ways, hides their group messages, drops their pending invitations. */
export function blockUser(userId: string, otherId: string) {
  if (userId === otherId) throw badRequest('You can’t block yourself.');
  if (!knows(userId, otherId)) throw notFound('Person not found');
  const me = db().get<{ email: string }>('SELECT email FROM users WHERE id = ?', [userId])!;
  db().tx(() => {
    db().run('INSERT OR IGNORE INTO chat_blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)', [userId, otherId, Date.now()]);
    const [x, y] = pair(userId, otherId);
    db().run('DELETE FROM chat_connections WHERE user_a = ? AND user_b = ?', [x, y]);
    const pending = db().all<{ id: string }>("SELECT id FROM chat_invitations WHERE inviter_id = ? AND email = ? AND status = 'pending'", [otherId, me.email]);
    for (const p of pending) {
      recordTransition('invitation', p.id, 'pending', 'revoked', userId, 'blocked');
      db().run("UPDATE chat_invitations SET status = 'revoked', updated_at = ? WHERE id = ?", [Date.now(), p.id]);
    }
  });
  publish(userId, 'chat.updated', { connection: true });
  publish(otherId, 'chat.updated', { connection: true });
  log.info('chat.user_blocked', { userId, blockedId: otherId });
}

export function unblockUser(userId: string, otherId: string) {
  db().run('DELETE FROM chat_blocks WHERE blocker_id = ? AND blocked_id = ?', [userId, otherId]);
  publish(userId, 'chat.updated', { connection: true });
}

export function listBlocked(userId: string) {
  const rows = db().all<{ blocked_id: string; created_at: number }>('SELECT blocked_id, created_at FROM chat_blocks WHERE blocker_id = ? ORDER BY created_at DESC', [userId]);
  const ppl = people(
    rows.map((r) => r.blocked_id),
    userId,
  );
  return rows.map((r) => ({ id: r.blocked_id, displayName: ppl.get(r.blocked_id)?.displayName ?? 'Unknown', blockedAt: r.created_at }));
}

export type ReportReason = 'spam' | 'harassment' | 'inappropriate' | 'other';

/** Report (OQ-53 placeholder): stored for operator review; optionally blocks at the same time. */
export function reportUser(input: { reporterId: string; userId: string; reason: ReportReason; conversationId?: string | null; messageId?: string | null; block?: boolean }) {
  if (input.reporterId === input.userId) throw badRequest('You can’t report yourself.');
  if (!knows(input.reporterId, input.userId)) throw notFound('Person not found');
  if (input.messageId) {
    const m = db().get<{ sender_id: string | null; conversation_id: string }>('SELECT sender_id, conversation_id FROM chat_messages WHERE id = ?', [input.messageId]);
    const member = m && db().get('SELECT 1 AS ok FROM chat_members WHERE conversation_id = ? AND user_id = ?', [m.conversation_id, input.reporterId]);
    if (!m || !member || m.sender_id !== input.userId) throw notFound('Message not found');
  }
  const id = newId();
  db().run('INSERT INTO chat_reports (id, reporter_id, reported_user_id, conversation_id, message_id, reason, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    id,
    input.reporterId,
    input.userId,
    input.conversationId ?? null,
    input.messageId ?? null,
    input.reason,
    Date.now(),
  ]);
  if (input.block) blockUser(input.reporterId, input.userId);
  log.info('chat.user_reported', { reportId: id, reason: input.reason, blocked: !!input.block });
  return { reportId: id };
}
