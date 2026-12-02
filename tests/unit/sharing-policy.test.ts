import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { updateMeeting } from '@/server/services/cs02-core/meetings';
import { createVersion, setCurrent } from '@/server/services/cs02-core/versioning';
import { setFlag } from '@/server/config/flags';
import { evaluateAccess, shareMeetingParts, revokeAllForMeeting, type SharePart } from '@/server/services/cs15-access/policy';
import { acceptInvitation, previewShare, revokeBatch, revokeGrants, resendInvitation, updateGrant, listSharedWithMe, revokeExternal } from '@/server/services/cs15-access/grants';
import { createPublicLink, resolvePublicLink, rotatePublicLink, unlockPublicLink, updatePublicLink, revokePublicLink } from '@/server/services/cs15-access/links';
import { getDraft } from '@/server/services/cs15-access/drafts';
import { resolveViewer, viewerView } from '@/server/services/cs15-access/viewer';
import { createRecipientNote, listRecipientNotes } from '@/server/services/cs15-access/recipient-notes';
import { afterMeetingPrompt, confirmAfterMeetingShare, dismissAfterMeetingPrompt } from '@/server/services/cs15-access/after-meeting';
import { updateSharingSettings } from '@/server/services/cs15-access/overview';
import { SHARING_LIMITS } from '@/server/services/cs15-access/config';
import { notesContent, outboxFor, seedSharedMeeting, session, tokenFromEmail, verifiedUser } from './sharing-fixtures';

const owner = verifiedUser('owner@acme.test', 'Olive Owner');
const bob = verifiedUser('bob@acme.test', 'Bob Internal');
const eve = verifiedUser('eve@other.test', 'Eve External');
const mallory = verifiedUser('mallory@acme.test', 'Mallory');

const ALL: SharePart[] = ['summary', 'notes', 'actions', 'transcript', 'audio'];

function invite(meetingId: string, email: string, parts: SharePart[], options = {}) {
  const r = shareMeetingParts({ ownerId: owner.id, meetingId, recipients: [{ email }], parts, source: 'invitation', confirmed: true, options });
  const mails = outboxFor(email);
  const token = tokenFromEmail(mails[mails.length - 1]?.text_body ?? '');
  return { ...r, token: token! };
}

function accept(email: string, userId: string, token: string, password?: string) {
  void email;
  return acceptInvitation({ user: session(userId), token, password });
}

describe('[X-11][APP07-F032] access policy table: part × audience × state', () => {
  const { meeting } = seedSharedMeeting(owner.id);
  // bob: accepted, summary + actions. mallory: pending invite (all parts). eve: accepted then revoked.
  const b = invite(meeting.id, bob.email, ['summary', 'actions']);
  accept(bob.email, bob.id, b.token);
  invite(meeting.id, mallory.email, ALL);
  const e = invite(meeting.id, eve.email, ALL);
  accept(eve.email, eve.id, e.token);
  revokeGrants(owner.id, [e.grantIds[0]]);
  const link = createPublicLink(owner.id, meeting.id);
  const linkToken = link.url.split('/p/')[1];

  const table: { who: string; userId: string | null; linkToken?: string; expect: Record<SharePart, boolean>; via: string }[] = [
    { who: 'owner', userId: owner.id, expect: { summary: true, notes: true, actions: true, transcript: true, audio: true }, via: 'owner' },
    { who: 'accepted invitee (summary+actions)', userId: bob.id, expect: { summary: true, notes: false, actions: true, transcript: false, audio: false }, via: 'invitation' },
    { who: 'pending invitee (not yet signed in + accepted)', userId: mallory.id, expect: { summary: false, notes: false, actions: false, transcript: false, audio: false }, via: 'none' },
    { who: 'revoked invitee', userId: eve.id, expect: { summary: false, notes: false, actions: false, transcript: false, audio: false }, via: 'none' },
    { who: 'anonymous with public link', userId: null, linkToken, expect: { summary: true, notes: false, actions: false, transcript: false, audio: false }, via: 'public_link' },
    { who: 'anonymous without link', userId: null, expect: { summary: false, notes: false, actions: false, transcript: false, audio: false }, via: 'none' },
  ];

  for (const row of table) {
    for (const part of ALL) {
      it(`${row.who} → ${part} = ${row.expect[part] ? 'allowed' : 'denied'}`, () => {
        const d = evaluateAccess({ userId: row.userId, meetingId: meeting.id, part, linkToken: row.linkToken });
        expect(d.allowed).toBe(row.expect[part]);
        if (row.expect[part]) expect(d.via).toBe(row.via);
      });
    }
  }

  it('[APP02-F022] the owner AI chat (and private note kinds) is never a shareable part on any path', () => {
    for (const p of ['ai_chat', 'my_thoughts', 'personal_summary', 'recipient_note']) {
      expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: p as SharePart }).allowed).toBe(false);
      expect(() =>
        shareMeetingParts({ ownerId: owner.id, meetingId: meeting.id, recipients: [{ email: bob.email }], parts: [p as SharePart], source: 'invitation', confirmed: true }),
      ).toThrow(/cannot be shared/);
    }
  });

  it('[APP07-F033.1] deleting/discarding a meeting stops every link and grant, and restore never re-opens them', () => {
    const { meeting: m2 } = seedSharedMeeting(owner.id);
    const g = invite(m2.id, bob.email, ['summary']);
    accept(bob.email, bob.id, g.token);
    const l = createPublicLink(owner.id, m2.id);
    const t = l.url.split('/p/')[1];
    updateMeeting(m2.id, { lifecycle_state: 'recently_discarded' });
    expect(evaluateAccess({ userId: bob.id, meetingId: m2.id, part: 'summary' }).reason).toBe('meeting_unavailable');
    const res = revokeAllForMeeting(m2.id, 'meeting_discarded');
    expect(res).toEqual({ grants: 1, links: 1 });
    updateMeeting(m2.id, { lifecycle_state: 'active' });
    expect(evaluateAccess({ userId: bob.id, meetingId: m2.id, part: 'summary' }).allowed).toBe(false);
    expect(evaluateAccess({ userId: null, meetingId: m2.id, part: 'summary', linkToken: t }).allowed).toBe(false);
  });

  it('[C-10] Local Only meetings are never shareable or exposed', () => {
    const { meeting: m3 } = seedSharedMeeting(owner.id);
    db().run('UPDATE meetings SET local_only = 1 WHERE id = ?', [m3.id]);
    expect(() => shareMeetingParts({ ownerId: owner.id, meetingId: m3.id, recipients: [{ email: bob.email }], parts: ['summary'], source: 'invitation', confirmed: true })).toThrow(/Local Only/);
    expect(() => createPublicLink(owner.id, m3.id)).toThrow(/Local Only/);
  });
});

describe('[APP07-F035][APP07-F043] drafts are never visible to recipients', () => {
  it('recipients see the published version while a newer draft is current', () => {
    const { meeting, notesArtifactId } = seedSharedMeeting(owner.id, { summary: 'Published summary text.' });
    const g = invite(meeting.id, bob.email, ['summary', 'notes']);
    accept(bob.email, bob.id, g.token);
    const draft = createVersion({ artifactId: notesArtifactId!, origin: 'edit', content: notesContent('SECRET DRAFT summary'), createdBy: owner.id, isDraft: true });
    expect(draft.is_draft).toBe(1);
    const ctx = resolveViewer(g.grantIds[0], session(bob.id));
    const view = viewerView(ctx, session(bob.id));
    expect(view.summary).toEqual({ status: 'ready', data: { text: 'Published summary text.', versionNo: 1 } });
    expect(JSON.stringify(view)).not.toContain('SECRET DRAFT');
  });

  it('a published pointer to a draft version is treated as not published', () => {
    const { meeting, notesArtifactId } = seedSharedMeeting(owner.id);
    const g = invite(meeting.id, bob.email, ['summary']);
    accept(bob.email, bob.id, g.token);
    const draft = createVersion({ artifactId: notesArtifactId!, origin: 'edit', content: notesContent('DRAFT ONLY'), createdBy: owner.id, isDraft: true });
    db().run('UPDATE artifacts SET published_version_id = ? WHERE id = ?', [draft.id, notesArtifactId]);
    setCurrent(notesArtifactId!, draft.id);
    const view = viewerView(resolveViewer(g.grantIds[0], session(bob.id)), session(bob.id));
    expect(view.summary?.status).toBe('unavailable');
    expect(JSON.stringify(view)).not.toContain('DRAFT ONLY');
  });
});

describe('[APP07-F031][APP08-F002] public links: summary only, password, lockout, rotation', () => {
  it('a public link is summary-only even when a correct password unlocks it', () => {
    const { meeting } = seedSharedMeeting(owner.id, { summary: 'Public summary.' });
    const l = createPublicLink(owner.id, meeting.id, { password: 'correct horse' });
    const token = l.url.split('/p/')[1];
    expect(resolvePublicLink(token, null).state).toBe('password_required');
    const unlock = unlockPublicLink(token, 'correct horse');
    for (const p of ['notes', 'actions', 'transcript', 'audio'] as SharePart[]) {
      expect(evaluateAccess({ userId: null, meetingId: meeting.id, part: p, linkToken: token, linkUnlock: unlock.value }).allowed).toBe(false);
    }
    const d = evaluateAccess({ userId: null, meetingId: meeting.id, linkToken: token, linkUnlock: unlock.value });
    expect(d.parts).toEqual(['summary']);
    expect(d.rights.download).toBe(false);
    const r = resolvePublicLink(token, unlock.value);
    expect(r.state).toBe('ok');
    if (r.state === 'ok') {
      expect(Object.keys(r.view).sort()).toEqual(['meeting', 'summary', 'versionNo']);
      expect(Object.keys(r.view.meeting).sort()).toEqual(['startedAt', 'title']);
      expect(r.view.summary).toBe('Public summary.');
    }
  });

  it(`locks out after ${SHARING_LIMITS.passwordMaxAttempts} wrong attempts, even for the right password`, () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const l = createPublicLink(owner.id, meeting.id, { password: 'right-password' });
    const token = l.url.split('/p/')[1];
    for (let i = 1; i < SHARING_LIMITS.passwordMaxAttempts; i++) {
      try {
        unlockPublicLink(token, 'nope-nope');
        throw new Error('should fail');
      } catch (e) {
        expect((e as { code: string }).code).toBe('wrong_password');
        expect((e as { details: { attemptsLeft: number } }).details.attemptsLeft).toBe(SHARING_LIMITS.passwordMaxAttempts - i);
      }
    }
    expect(() => unlockPublicLink(token, 'nope-nope')).toThrow(/Too many/);
    expect(() => unlockPublicLink(token, 'right-password')).toThrow(/Too many/);
    // Lockout expiry restores normal behaviour.
    db().run('UPDATE share_links SET password_locked_until = ? WHERE id = ?', [Date.now() - 1, l.id]);
    expect(unlockPublicLink(token, 'right-password').value).toMatch(/\./);
  });

  it('rotation invalidates the old address and old unlocks without widening the audience', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const l = createPublicLink(owner.id, meeting.id, { password: 'rotate-me-pw' });
    const oldToken = l.url.split('/p/')[1];
    const oldUnlock = unlockPublicLink(oldToken, 'rotate-me-pw').value;
    const r = rotatePublicLink(owner.id, l.id);
    const newToken = r.url.split('/p/')[1];
    expect(newToken).not.toBe(oldToken);
    expect(resolvePublicLink(oldToken, oldUnlock).state).toBe('unavailable');
    expect(r.hasPassword).toBe(true);
    // Old unlock proof is bound to the old token.
    expect(resolvePublicLink(newToken, oldUnlock).state).toBe('password_required');
    const fresh = unlockPublicLink(newToken, 'rotate-me-pw').value;
    const d = evaluateAccess({ userId: null, meetingId: meeting.id, linkToken: newToken, linkUnlock: fresh });
    expect(d.parts).toEqual(['summary']);
    expect(evaluateAccess({ userId: null, meetingId: meeting.id, part: 'transcript', linkToken: newToken, linkUnlock: fresh }).allowed).toBe(false);
  });

  it('changing the password invalidates earlier unlocks; expiry ends the link', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const l = createPublicLink(owner.id, meeting.id, { password: 'first-password' });
    const token = l.url.split('/p/')[1];
    const unlock = unlockPublicLink(token, 'first-password').value;
    updatePublicLink(owner.id, l.id, { password: 'second-password' });
    expect(resolvePublicLink(token, unlock).state).toBe('password_required');
    updatePublicLink(owner.id, l.id, { password: null, expiresAt: Date.now() + 120_000 });
    expect(resolvePublicLink(token, null).state).toBe('ok');
    db().run('UPDATE share_links SET expires_at = ? WHERE id = ?', [Date.now() - 1, l.id]);
    expect(resolvePublicLink(token, null).state).toBe('unavailable');
  });

  it('public links are opt-in, need a published summary, and are never re-opened when settings change', () => {
    const { meeting: noNotes } = seedSharedMeeting(owner.id, { notes: false });
    expect(() => createPublicLink(owner.id, noNotes.id)).toThrow(/summary is published/);
    const { meeting } = seedSharedMeeting(owner.id);
    expect(resolvePublicLink('not-a-token', null).state).toBe('unavailable');
    const g = invite(meeting.id, bob.email, ['summary']);
    accept(bob.email, bob.id, g.token);
    const l = createPublicLink(owner.id, meeting.id);
    const token = l.url.split('/p/')[1];
    updateSharingSettings(owner.id, { publicLinksAllowed: false });
    expect(resolvePublicLink(token, null).state).toBe('unavailable');
    expect(() => createPublicLink(owner.id, meeting.id)).toThrow(/turned off/);
    updateSharingSettings(owner.id, { publicLinksAllowed: true });
    expect(resolvePublicLink(token, null).state).toBe('unavailable');
    // Stricter visibility keeps invitees (APP07-F033.1).
    expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'summary' }).allowed).toBe(true);
  });

  it('turning a link off and sharing again creates a NEW link (re-share creates new link)', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const a = createPublicLink(owner.id, meeting.id);
    revokePublicLink(owner.id, a.id);
    const b2 = createPublicLink(owner.id, meeting.id);
    expect(b2.id).not.toBe(a.id);
    expect(resolvePublicLink(a.url.split('/p/')[1], null).state).toBe('unavailable');
    expect(resolvePublicLink(b2.url.split('/p/')[1], null).state).toBe('ok');
  });
});

describe('[APP07-F033] invitations: confirmation, external indicator, sign-in with matching email', () => {
  it('nothing is created or emailed without explicit confirmation', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const before = outboxFor('nobody@acme.test').length;
    expect(() => shareMeetingParts({ ownerId: owner.id, meetingId: meeting.id, recipients: [{ email: 'nobody@acme.test' }], parts: ['summary'], source: 'invitation', confirmed: false })).toThrow(
      /until you confirm/,
    );
    expect(outboxFor('nobody@acme.test').length).toBe(before);
    expect(db().get('SELECT 1 FROM share_grants WHERE meeting_id = ?', [meeting.id])).toBeUndefined();
  });

  it('marks External Recipients by email domain and follows the personal external-sharing setting', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const review = previewShare({ ownerId: owner.id, meetingId: meeting.id, recipients: [{ email: 'Bob@ACME.test' }, { email: 'eve@other.test' }], parts: ['summary'] });
    expect(review.recipients.map((r) => [r.email, r.isExternal])).toEqual([
      ['bob@acme.test', false],
      ['eve@other.test', true],
    ]);
    updateSettings(owner.id, { externalSharingAllowed: false });
    const blocked = previewShare({ ownerId: owner.id, meetingId: meeting.id, recipients: [{ email: 'eve@other.test' }], parts: ['summary'] });
    expect(blocked.recipients[0].blocked).toBe('external_disabled');
    expect(() => invite(meeting.id, 'eve@other.test', ['summary'])).toThrow(/outside your organisation/);
    const internal = invite(meeting.id, 'carol@acme.test', ['summary']);
    expect(db().get<{ is_external: number }>('SELECT is_external FROM share_grants WHERE id = ?', [internal.grantIds[0]])!.is_external).toBe(0);
    updateSettings(owner.id, { externalSharingAllowed: true });
    const ext = invite(meeting.id, 'eve@other.test', ['summary']);
    expect(db().get<{ is_external: number }>('SELECT is_external FROM share_grants WHERE id = ?', [ext.grantIds[0]])!.is_external).toBe(1);
    expect(revokeExternal(owner.id, meeting.id)).toBe(1);
  });

  it('people without accounts can be invited; access needs sign-in with the invited address', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const g = invite(meeting.id, 'newcomer@other.test', ['summary']);
    expect(g.emailsQueued).toBe(1);
    // Wrong account cannot claim it.
    expect(() => accept('x', mallory.id, g.token)).toThrow(/different email address/);
    // Anonymous never gets in through a grant.
    expect(evaluateAccess({ userId: null, meetingId: meeting.id, part: 'summary' }).reason).toBe('sign_in_required');
    // The newcomer registers (unverified) and opens the emailed link → bound to their account.
    const newcomer = verifiedUser('newcomer@other.test', 'New Comer');
    db().run('UPDATE users SET email_verified_at = NULL WHERE id = ?', [newcomer.id]);
    expect(evaluateAccess({ userId: newcomer.id, meetingId: meeting.id, part: 'summary' }).allowed).toBe(false);
    expect(() => acceptInvitation({ user: session(newcomer.id), grantId: g.grantIds[0] })).toThrow(/invitation email/);
    const res = acceptInvitation({ user: session(newcomer.id), token: g.token });
    expect(res.grantId).toBe(g.grantIds[0]);
    expect(evaluateAccess({ userId: newcomer.id, meetingId: meeting.id, part: 'summary' }).allowed).toBe(true);
    expect(db().get<{ recipient_user_id: string }>('SELECT recipient_user_id FROM share_grants WHERE id = ?', [g.grantIds[0]])!.recipient_user_id).toBe(newcomer.id);
    // The same link never works for anyone else afterwards.
    expect(() => accept('x', mallory.id, g.token)).toThrow(/not valid/);
  });

  it('[APP08-F002] invitation passwords never replace sign-in and are rate limited', () => {
    setFlag('invitation_passwords', true);
    const { meeting } = seedSharedMeeting(owner.id);
    const g = invite(meeting.id, mallory.email, ['summary'], { password: 'invite-password' });
    expect(outboxFor(mallory.email).at(-1)!.text_body).toMatch(/password/);
    expect(() => accept('x', mallory.id, g.token)).toThrow(/Enter the password/);
    expect(() => accept('x', mallory.id, g.token, 'wrong-one!')).toThrow(/not right/);
    expect(() => accept('x', bob.id, g.token, 'invite-password')).toThrow(/different email/);
    accept('x', mallory.id, g.token, 'invite-password');
    expect(evaluateAccess({ userId: mallory.id, meetingId: meeting.id, part: 'summary' }).allowed).toBe(true);
    setFlag('invitation_passwords', false);
    expect(() => invite(meeting.id, 'pw2@acme.test', ['summary'], { password: 'invite-password' })).toThrow(/turned off/);
    setFlag('invitation_passwords', true);
  });

  it('[APP07-F033.1] resend rotates the invitation link for the same person only', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const g = invite(meeting.id, 'rotate@acme.test', ['summary']);
    resendInvitation(owner.id, g.grantIds[0]);
    const mails = outboxFor('rotate@acme.test');
    const newToken = tokenFromEmail(mails.at(-1)!.text_body)!;
    expect(newToken).not.toBe(g.token);
    const rotateUser = verifiedUser('rotate@acme.test');
    expect(() => accept('x', rotateUser.id, g.token)).toThrow(/not valid/);
    expect(accept('x', rotateUser.id, newToken).grantId).toBe(g.grantIds[0]);
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM share_grants WHERE meeting_id = ? AND state IN ('pending','accepted')", [meeting.id])!.n).toBe(1);
  });

  it('[APP07-F033.1] modify permissions without re-inviting; expiry; group revoke; re-share = new grant', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const g = invite(meeting.id, bob.email, ['summary']);
    accept(bob.email, bob.id, g.token);
    const emailsBefore = outboxFor(bob.email).length;
    updateGrant(owner.id, g.grantIds[0], { parts: ['summary', 'transcript'] });
    expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'transcript' }).allowed).toBe(true);
    expect(outboxFor(bob.email).length).toBe(emailsBefore);
    updateGrant(owner.id, g.grantIds[0], { parts: ['summary'] });
    expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'transcript' }).allowed).toBe(false);
    // Expiry (optional, time-limited access).
    updateGrant(owner.id, g.grantIds[0], { expiresAt: Date.now() + 120_000 });
    db().run('UPDATE share_grants SET expires_at = ? WHERE id = ?', [Date.now() - 1, g.grantIds[0]]);
    expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'summary' }).allowed).toBe(false);
    expect(db().get<{ state: string }>('SELECT state FROM share_grants WHERE id = ?', [g.grantIds[0]])!.state).toBe('expired');
    // Group revoke.
    const batch = shareMeetingParts({ ownerId: owner.id, meetingId: meeting.id, recipients: [{ email: 'g1@acme.test' }, { email: 'g2@acme.test' }], parts: ['summary'], source: 'invitation', confirmed: true });
    expect(revokeBatch(owner.id, batch.batchId)).toBe(2);
    // Re-share after revocation/expiry creates a new grant and a new link.
    const again = invite(meeting.id, bob.email, ['summary']);
    expect(again.grantIds[0]).not.toBe(g.grantIds[0]);
    expect(again.token).not.toBe(g.token);
  });

  it('[APP07-F032] per-recipient parts and per-part rights never leak across parts', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const r = shareMeetingParts({
      ownerId: owner.id,
      meetingId: meeting.id,
      recipients: [{ email: bob.email, parts: ['transcript'] }, { email: mallory.email }],
      parts: ['summary'],
      source: 'invitation',
      confirmed: true,
    });
    expect(r.created.length).toBe(2);
    const tb = tokenFromEmail(outboxFor(bob.email).at(-1)!.text_body)!;
    accept(bob.email, bob.id, tb);
    expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'transcript' }).allowed).toBe(true);
    expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'summary' }).allowed).toBe(false);
    // Room share with download for summary does not grant download on the transcript invitation.
    shareMeetingParts({ ownerId: owner.id, meetingId: meeting.id, recipients: [{ userId: bob.id }], parts: ['summary'], source: 'room', sourceRef: 'room-1', confirmed: true, options: { canDownload: true } });
    expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'summary' }).rights.download).toBe(true);
    expect(evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'transcript' }).rights.download).toBe(false);
  });

  it('[APP07-F035.1] "view online only" removes download rights', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const g = invite(meeting.id, bob.email, ['summary', 'audio'], { canDownload: true, onlineOnly: true });
    accept(bob.email, bob.id, g.token);
    const d = evaluateAccess({ userId: bob.id, meetingId: meeting.id, part: 'audio' });
    expect(d.allowed).toBe(true);
    expect(d.onlineOnly).toBe(true);
    expect(d.rights.download).toBe(false);
  });
});

describe('[OQ-46][APP07-F033.2] unfinished outputs are never shared as complete', () => {
  it('only ready parts are shared; the rest is kept as a deferred preference for the owner to re-confirm', () => {
    const { meeting } = seedSharedMeeting(owner.id, { transcript: false, audio: false });
    const r = invite(meeting.id, 'defer@acme.test', ['summary', 'transcript']);
    expect(r.deferredParts).toEqual(['transcript']);
    expect(JSON.parse(db().get<{ parts_json: string }>('SELECT parts_json FROM share_grants WHERE id = ?', [r.grantIds[0]])!.parts_json)).toEqual(['summary']);
    expect(getDraft(meeting.id, owner.id)?.reason).toBe('deferred');
    expect(getDraft(meeting.id, owner.id)?.data.recipients).toEqual([{ email: 'defer@acme.test', parts: ['transcript'] }]);
    const { meeting: nothing } = seedSharedMeeting(owner.id, { notes: false, transcript: false, audio: false });
    expect(() => invite(nothing.id, 'defer@acme.test', ['summary'])).toThrow(/ready yet/);
  });
});

describe('[APP07-F035.1] revocation removes recipient notes once confirmed online', () => {
  it('purges notes when the last grant is revoked but keeps them while another grant remains', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    const g = invite(meeting.id, bob.email, ['summary']);
    accept(bob.email, bob.id, g.token);
    shareMeetingParts({ ownerId: owner.id, meetingId: meeting.id, recipients: [{ userId: bob.id }], parts: ['summary'], source: 'chat', sourceRef: 'thread-1', confirmed: true });
    createRecipientNote(bob.id, meeting.id, { body: 'My private takeaway' });
    revokeGrants(owner.id, [g.grantIds[0]]);
    expect(listRecipientNotes(bob.id, meeting.id).length).toBe(1);
    const chatGrant = db().get<{ id: string }>("SELECT id FROM share_grants WHERE meeting_id = ? AND source = 'chat'", [meeting.id])!;
    revokeGrants(owner.id, [chatGrant.id]);
    expect(listRecipientNotes(bob.id, meeting.id).length).toBe(0);
    expect(JSON.stringify(db().all('SELECT body FROM personal_notes WHERE owner_id = ? AND meeting_id = ?', [bob.id, meeting.id]))).not.toContain('takeaway');
    expect(() => resolveViewer(g.grantIds[0], session(bob.id))).toThrow(/removed your access/);
    const removed = listSharedWithMe(session(bob.id)).removed.find((r) => r.grantId === chatGrant.id);
    expect(removed?.notesRemoved).toBe(true);
  });
});

describe('[C-10] Ask After Each Meeting', () => {
  it('prompts only in ask mode once notes are ready, summary-only preselected, and only shares on confirm', () => {
    const { meeting } = seedSharedMeeting(owner.id);
    expect(afterMeetingPrompt(owner.id, meeting.id).show).toBe(false);
    updateSettings(owner.id, { afterMeetingSharing: 'ask_after_each_meeting' });
    const p = afterMeetingPrompt(owner.id, meeting.id);
    expect(p.show).toBe(true);
    expect(p.defaultParts).toEqual(['summary']);
    expect(() => confirmAfterMeetingShare(owner.id, meeting.id, { emails: ['amp@acme.test'], confirmed: false })).toThrow(/until you confirm/);
    const r = confirmAfterMeetingShare(owner.id, meeting.id, { emails: ['amp@acme.test'], confirmed: true });
    expect(JSON.parse(db().get<{ parts_json: string }>('SELECT parts_json FROM share_grants WHERE id = ?', [r.grantIds[0]])!.parts_json)).toEqual(['summary']);
    expect(afterMeetingPrompt(owner.id, meeting.id).reason).toBe('handled');
    const { meeting: m2 } = seedSharedMeeting(owner.id);
    dismissAfterMeetingPrompt(owner.id, m2.id);
    expect(afterMeetingPrompt(owner.id, m2.id).show).toBe(false);
    updateSettings(owner.id, { afterMeetingSharing: 'private_by_default' });
  });
});
