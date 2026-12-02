import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { areConnected } from '@/server/services/cs18-chat/people';
import { blockUser, createInvitation, listInvitations, lookupInvitationByToken, reportUser, respondToInvitation, revokeInvitation, INVITATION_TTL_MS, type Actor } from '@/server/services/cs18-chat/connections';
import { listActivity } from '@/server/services/cs18-chat/activity';
import { getConversation } from '@/server/services/cs18-chat/store';

function actor(u: { id: string; email: string }, verified = true): Actor {
  if (verified) db().run('UPDATE users SET email_verified_at = ? WHERE id = ?', [Date.now(), u.id]);
  const row = db().get<{ display_name: string }>('SELECT display_name FROM users WHERE id = ?', [u.id])!;
  return { id: u.id, email: u.email, displayName: row.display_name, emailVerified: verified };
}

function lastInviteEmail(to: string) {
  return db().get<{ subject: string; text_body: string; kind: string }>("SELECT subject, text_body, kind FROM email_outbox WHERE to_email = ? AND kind = 'chat_invitation' ORDER BY created_at DESC, rowid DESC LIMIT 1", [to]);
}
function tokenFrom(text: string) {
  return /\/connect\/([A-Za-z0-9_-]+)/.exec(text)![1];
}

const host = actor(makeUser({ name: 'Host' }));

describe('[UF-02][APP07-F033] email-based invitations and connections', () => {
  it('invites someone without an account by email with a tokenised link; they register, then accept', () => {
    const email = `newperson-${Date.now()}@example.org`;
    const r = createInvitation(host, email);
    expect(r.status).toBe('sent');
    const mail = lastInviteEmail(email)!;
    expect(mail.text_body).toContain('/connect/');
    expect(mail.text_body).toContain(host.email);
    const token = tokenFrom(mail.text_body);
    // The token is stored only as a hash.
    expect(JSON.stringify(db().all('SELECT * FROM chat_invitations'))).not.toContain(token);
    const look = lookupInvitationByToken(token)!;
    expect(look.status).toBe('pending');
    expect(look.inviterName).toBe('Host');
    expect(look.emailMasked).not.toBe(email);

    // They register with the invited address (unverified is fine: the emailed token proves the inbox).
    const newcomer = actor(makeUser({ email, name: 'Newcomer' }), false);
    const res = respondToInvitation({ user: newcomer, action: 'accept', token });
    expect(res.status).toBe('accepted');
    expect(areConnected(host.id, newcomer.id)).toBe(true);
    expect(getConversation(res.conversationId!)!.kind).toBe('direct');
    // The inviter gets an Activity Center item.
    expect(listActivity(host.id).some((a) => a.kind === 'connection' && a.actor?.id === newcomer.id)).toBe(true);
    // Single use.
    expect(() => respondToInvitation({ user: newcomer, action: 'accept', token })).toThrow(/already/);
  });

  it('an existing user sees the invitation in-app and can accept only with a verified matching email', () => {
    const existing = makeUser({ name: 'Existing' });
    createInvitation(host, existing.email.toUpperCase());
    const unverified = actor(existing, false);
    const inv = listInvitations(unverified).received[0];
    expect(inv.inviter?.displayName).toBe('Host');
    expect(listActivity(existing.id).some((a) => a.kind === 'invitation')).toBe(true);
    expect(() => respondToInvitation({ user: unverified, action: 'accept', invitationId: inv.id })).toThrow(/Confirm your email/);
    const verified = actor(existing);
    expect(respondToInvitation({ user: verified, action: 'accept', invitationId: inv.id }).status).toBe('accepted');
  });

  it('a link forwarded to a different account does not work', () => {
    const target = `target-${Date.now()}@example.org`;
    createInvitation(host, target);
    const token = tokenFrom(lastInviteEmail(target)!.text_body);
    const stranger = actor(makeUser({ name: 'Stranger' }));
    expect(() => respondToInvitation({ user: stranger, action: 'accept', token })).toThrow(/not found/i);
  });

  it('decline, revoke and expiry', () => {
    const d = actor(makeUser({ name: 'Decliner' }));
    createInvitation(host, d.email);
    const token = tokenFrom(lastInviteEmail(d.email)!.text_body);
    expect(respondToInvitation({ user: d, action: 'decline', token }).status).toBe('declined');
    expect(areConnected(host.id, d.id)).toBe(false);
    expect(listInvitations(host).sent.find((s) => s.email === d.email)?.status).toBe('declined');

    const rv = makeUser();
    const { invitationId } = createInvitation(host, rv.email);
    revokeInvitation(host.id, invitationId);
    expect(() => respondToInvitation({ user: actor(rv), action: 'accept', invitationId })).toThrow(/already revoked/);
    expect(db().get("SELECT 1 AS ok FROM state_transitions WHERE machine = 'invitation' AND entity_id = ? AND to_state = 'revoked'", [invitationId])).toBeTruthy();

    const ex = makeUser();
    const { invitationId: exId } = createInvitation(host, ex.email);
    db().run('UPDATE chat_invitations SET expires_at = ? WHERE id = ?', [Date.now() - 1, exId]);
    expect(() => respondToInvitation({ user: actor(ex), action: 'accept', invitationId: exId })).toThrow(/expired/);
    expect(INVITATION_TTL_MS).toBeGreaterThan(0);
  });

  it('resending rotates the token so only the newest link works', () => {
    const p = `resend-${Date.now()}@example.org`;
    createInvitation(host, p);
    const t1 = tokenFrom(lastInviteEmail(p)!.text_body);
    createInvitation(host, p);
    const t2 = tokenFrom(lastInviteEmail(p)!.text_body);
    expect(t1).not.toBe(t2);
    expect(lookupInvitationByToken(t1)).toBeNull();
    expect(lookupInvitationByToken(t2)?.status).toBe('pending');
  });

  it('mutual invitations connect immediately; inviting yourself or an existing connection is refused', () => {
    const m = actor(makeUser({ name: 'Mutual' }));
    createInvitation(host, m.email);
    expect(createInvitation(m, host.email).status).toBe('connected');
    expect(areConnected(host.id, m.id)).toBe(true);
    expect(() => createInvitation(host, m.email)).toThrow(/already connected/);
    expect(() => createInvitation(host, host.email)).toThrow(/yourself/);
  });
});

describe('[UF-02][OQ-53] block and report basics', () => {
  it('a person who blocked the inviter never gets the email or an activity item (and the inviter cannot tell)', () => {
    const blocker = actor(makeUser({ name: 'Blocker' }));
    createInvitation(host, blocker.email);
    respondToInvitation({ user: blocker, action: 'accept', invitationId: listInvitations(blocker).received[0].id });
    blockUser(blocker.id, host.id);
    expect(areConnected(host.id, blocker.id)).toBe(false);
    const emailsBefore = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM email_outbox WHERE to_email = ? AND kind = 'chat_invitation'", [blocker.email])!.n;
    const activityBefore = listActivity(blocker.id).length;
    const r = createInvitation(host, blocker.email);
    expect(r.status).toBe('sent'); // same response as any other invitation
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM email_outbox WHERE to_email = ? AND kind = 'chat_invitation'", [blocker.email])!.n).toBe(emailsBefore);
    expect(listActivity(blocker.id).length).toBe(activityBefore);
    expect(listInvitations(blocker).received).toHaveLength(0);
  });

  it('reports are recorded for review (optionally blocking); strangers cannot be reported', () => {
    const r1 = actor(makeUser({ name: 'Reporter' }));
    createInvitation(host, r1.email);
    const { id: reportId } = { id: reportUser({ reporterId: r1.id, userId: host.id, reason: 'spam', block: true }).reportId };
    expect(db().get<{ reason: string; status: string }>('SELECT reason, status FROM chat_reports WHERE id = ?', [reportId])).toMatchObject({ reason: 'spam', status: 'open' });
    expect(db().get('SELECT 1 AS ok FROM chat_blocks WHERE blocker_id = ? AND blocked_id = ?', [r1.id, host.id])).toBeTruthy();
    // The block revoked the pending invitation from the reported person.
    expect(listInvitations(r1).received).toHaveLength(0);
    const stranger = makeUser();
    expect(() => reportUser({ reporterId: r1.id, userId: stranger.id, reason: 'other' })).toThrow(/not found/i);
  });
});
