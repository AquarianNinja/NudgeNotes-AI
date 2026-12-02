import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { shareMeetingParts, evaluateAccess, listRecipients, type SharePart } from '@/server/services/cs15-access/policy';
import { acceptInvitation, acknowledgeRemoved, previewShare, resendInvitation, revokeBatch, revokeGrants, updateGrant } from '@/server/services/cs15-access/grants';
import { createPublicLink, getOwnerLink, resolvePublicLink, revokePublicLink, rotatePublicLink, updatePublicLink } from '@/server/services/cs15-access/links';
import { resolveViewer, viewerView } from '@/server/services/cs15-access/viewer';
import { shareOverview } from '@/server/services/cs15-access/overview';
import { afterMeetingPrompt } from '@/server/services/cs15-access/after-meeting';
import { createRecipientNote, deleteRecipientNote, listRecipientNotes, updateRecipientNote } from '@/server/services/cs15-access/recipient-notes';
import { outboxFor, seedSharedMeeting, session, tokenFromEmail, verifiedUser } from '../unit/sharing-fixtures';

const alice = verifiedUser('alice@acme.test', 'Alice Owner');
const bob = verifiedUser('bob@acme.test', 'Bob Reader');
const carol = verifiedUser('carol@partner.test', 'Carol Partner');
const mallory = verifiedUser('mallory@evil.test', 'Mallory Attacker');

function inviteAndAccept(meetingId: string, user: { id: string; email: string }, parts: SharePart[]) {
  const r = shareMeetingParts({ ownerId: alice.id, meetingId, recipients: [{ email: user.email }], parts, source: 'invitation', confirmed: true });
  const token = tokenFromEmail(outboxFor(user.email).at(-1)!.text_body)!;
  acceptInvitation({ user: session(user.id), token });
  return r.grantIds[0];
}

describe('[APP07-F032.1][APP07-F010] contact-only speaker names never reach recipients', () => {
  const PRIVATE = 'Jane Contactname';
  const { meeting } = seedSharedMeeting(alice.id, { privateSpeakerName: PRIVATE, summary: `${PRIVATE} agreed to send the deck.` });
  const grantId = inviteAndAccept(meeting.id, bob, ['summary', 'notes', 'actions', 'transcript']);

  it('transcript labels, action owners, summary and notes prose use the shareable label', () => {
    const view = viewerView(resolveViewer(grantId, session(bob.id)), session(bob.id));
    const json = JSON.stringify(view);
    expect(json).not.toContain(PRIVATE);
    expect(json).not.toContain('Contactname');
    if (view.transcript?.status !== 'ready') throw new Error('transcript should be ready');
    expect(view.transcript.data.segments[0].speaker?.label).toBe('Speaker 1');
    if (view.actions?.status !== 'ready') throw new Error('actions should be ready');
    expect(view.actions.data.items[0].owner).toBe('Speaker 1');
    if (view.summary?.status !== 'ready') throw new Error('summary should be ready');
    expect(view.summary.data.text).toBe('Speaker 1 agreed to send the deck.');
  });

  it('the public summary also never contains the private name and carries no speaker info', () => {
    const link = createPublicLink(alice.id, meeting.id);
    const r = resolvePublicLink(link.url.split('/p/')[1], null);
    expect(r.state).toBe('ok');
    const json = JSON.stringify(r);
    expect(json).not.toContain(PRIVATE);
    expect(json).not.toMatch(/participants|transcript|segments|email|recipients|"label"/i);
    if (r.state === 'ok') expect(Object.keys(r.view).sort()).toEqual(['meeting', 'summary', 'versionNo']);
  });

  it('[APP01-F017.1] speaker tokens resolve to shareable labels; speaker ids and contact names never leave the server', () => {
    const { meeting: m2, speaker, notesArtifactId } = seedSharedMeeting(alice.id, { privateSpeakerName: PRIVATE });
    const tokenised = `{{speaker:${speaker.id}}} will send the deck.`;
    db().run('UPDATE artifact_versions SET content_json = ? WHERE artifact_id = ?', [
      JSON.stringify({ ...JSON.parse(db().get<{ content_json: string }>('SELECT content_json FROM artifact_versions WHERE artifact_id = ?', [notesArtifactId])!.content_json), summary: tokenised }),
      notesArtifactId,
    ]);
    const g = inviteAndAccept(m2.id, bob, ['summary']);
    const view = viewerView(resolveViewer(g, session(bob.id)), session(bob.id));
    if (view.summary?.status !== 'ready') throw new Error('summary should be ready');
    expect(view.summary.data.text).toBe('Speaker 1 will send the deck.');
    expect(JSON.stringify(view)).not.toContain(speaker.id);
    const link = createPublicLink(alice.id, m2.id);
    const pub = resolvePublicLink(link.url.split('/p/')[1], null);
    expect(pub.state === 'ok' && pub.view.summary).toBe('Speaker 1 will send the deck.');
  });

  it('the owner still sees the contact name (owner audience only)', () => {
    const ownerView = db().get<{ display_label: string }>('SELECT display_label FROM speakers WHERE meeting_id = ?', [meeting.id]);
    expect(ownerView?.display_label).toBe(PRIVATE);
  });
});

describe('[APP07-F032.1] identity detail by access level; recipient lists only for owner and named invitees', () => {
  it('summary-level readers get names only; transcript-level readers may see emails; chat-only readers see no recipient list', () => {
    const { meeting } = seedSharedMeeting(alice.id);
    const summaryOnly = inviteAndAccept(meeting.id, bob, ['summary']);
    const transcriptLevel = inviteAndAccept(meeting.id, carol, ['summary', 'transcript']);
    const vb = viewerView(resolveViewer(summaryOnly, session(bob.id)), session(bob.id));
    expect(vb.recipients?.length).toBe(2);
    expect(vb.recipients?.every((r) => r.email === undefined)).toBe(true);
    expect(vb.participants.every((p) => p.email === undefined)).toBe(true);
    const vc = viewerView(resolveViewer(transcriptLevel, session(carol.id)), session(carol.id));
    expect(vc.recipients?.map((r) => r.email).sort()).toEqual([bob.email, carol.email].sort());
    expect(vc.recipients?.find((r) => r.email === carol.email)?.external).toBe(true);

    const { meeting: m2 } = seedSharedMeeting(alice.id);
    const chat = shareMeetingParts({ ownerId: alice.id, meetingId: m2.id, recipients: [{ userId: bob.id }], parts: ['summary'], source: 'chat', sourceRef: 't1', confirmed: true });
    const vchat = viewerView(resolveViewer(chat.grantIds[0], session(bob.id)), session(bob.id));
    expect(vchat.recipients).toBeNull();
  });

  it('[APP07-F032] a summary-only reader never receives other parts or transcript evidence', () => {
    const { meeting } = seedSharedMeeting(alice.id);
    const g = inviteAndAccept(meeting.id, bob, ['actions']);
    const v = viewerView(resolveViewer(g, session(bob.id)), session(bob.id));
    expect(v.summary).toBeUndefined();
    expect(v.notes).toBeUndefined();
    expect(v.transcript).toBeUndefined();
    expect(v.audio).toBeUndefined();
    if (v.actions?.status !== 'ready') throw new Error('actions ready');
    expect(v.actions.data.items[0].evidence).toBeUndefined();
    expect(JSON.stringify(v)).not.toContain('Hello everyone');
    expect(JSON.stringify(v)).not.toContain('Detailed discussion');
  });

  it('notes part excludes summary and action sections when those parts were not shared', () => {
    const { meeting } = seedSharedMeeting(alice.id, { summary: 'Unique summary sentence.' });
    const g = inviteAndAccept(meeting.id, carol, ['notes']);
    const v = viewerView(resolveViewer(g, session(carol.id)), session(carol.id));
    if (v.notes?.status !== 'ready') throw new Error('notes ready');
    expect(v.notes.data.sections.map((s) => s.kind)).toEqual(['paragraphs']);
    expect(JSON.stringify(v)).not.toContain('Unique summary sentence.');
    expect(JSON.stringify(v)).not.toContain('Send the deck');
  });
});

describe('[APP07-F033] invitation emails and audit trail carry no meeting content', () => {
  it('the invitation email has title, parts and link — never the summary text', () => {
    const { meeting } = seedSharedMeeting(alice.id, { summary: 'CONFIDENTIAL-SUMMARY-CONTENT' });
    shareMeetingParts({ ownerId: alice.id, meetingId: meeting.id, recipients: [{ email: 'mailcheck@acme.test' }], parts: ['summary'], source: 'invitation', confirmed: true });
    const mail = outboxFor('mailcheck@acme.test').at(-1)!;
    expect(mail.text_body).toContain('Roadmap review');
    expect(mail.text_body).toContain('/invite/');
    expect(mail.text_body).not.toContain('CONFIDENTIAL-SUMMARY-CONTENT');
    const audit = JSON.stringify(db().all("SELECT data_json FROM audit_log WHERE action LIKE 'share.%'"));
    expect(audit).not.toContain('@');
  });
});

describe('[X-11] IDOR sweep: user B cannot read or change user A’s shares', () => {
  const { meeting } = seedSharedMeeting(alice.id);
  const grantId = inviteAndAccept(meeting.id, bob, ['summary']);
  const link = createPublicLink(alice.id, meeting.id);
  const batch = db().get<{ batch_id: string }>('SELECT batch_id FROM share_grants WHERE id = ?', [grantId])!.batch_id;
  const pending = shareMeetingParts({ ownerId: alice.id, meetingId: meeting.id, recipients: [{ email: 'pending@acme.test' }], parts: ['summary'], source: 'invitation', confirmed: true });
  const M = session(mallory.id);

  const attempts: [string, () => unknown][] = [
    ['open the recipient viewer with Bob’s grant id', () => resolveViewer(grantId, M)],
    ['read the owner overview', () => shareOverview(M, meeting.id)],
    ['preview a share of the meeting', () => previewShare({ ownerId: mallory.id, meetingId: meeting.id, recipients: [{ email: 'x@evil.test' }], parts: ['summary'] })],
    ['share the meeting', () => shareMeetingParts({ ownerId: mallory.id, meetingId: meeting.id, recipients: [{ email: 'x@evil.test' }], parts: ['summary'], source: 'invitation', confirmed: true })],
    ['widen a grant', () => updateGrant(mallory.id, grantId, { parts: ['summary', 'transcript'] })],
    ['revoke a grant', () => revokeGrants(mallory.id, [grantId])],
    ['revoke a group', () => revokeBatch(mallory.id, batch)],
    ['resend an invitation', () => resendInvitation(mallory.id, pending.grantIds[0])],
    ['read the public link', () => getOwnerLink(mallory.id, meeting.id)],
    ['rotate the public link', () => rotatePublicLink(mallory.id, link.id)],
    ['remove the link password', () => updatePublicLink(mallory.id, link.id, { password: null })],
    ['turn the public link off', () => revokePublicLink(mallory.id, link.id)],
    ['read the after-meeting prompt', () => afterMeetingPrompt(mallory.id, meeting.id)],
    ['accept someone else’s pending invitation by id', () => acceptInvitation({ user: M, grantId: pending.grantIds[0] })],
    ['acknowledge someone else’s removal notice', () => acknowledgeRemoved(mallory.id, grantId)],
  ];

  for (const [what, fn] of attempts) {
    it(`cannot ${what}`, () => {
      expect(fn).toThrow();
    });
  }

  it('gets no access through the policy engine and nothing changed', () => {
    expect(evaluateAccess({ userId: mallory.id, meetingId: meeting.id }).allowed).toBe(false);
    expect(evaluateAccess({ userId: mallory.id, meetingId: meeting.id, part: 'summary' }).allowed).toBe(false);
    const recipients = listRecipients(meeting.id);
    expect(recipients.find((r) => r.id === grantId)?.parts).toEqual(['summary']);
    expect(recipients.find((r) => r.id === grantId)?.state).toBe('accepted');
    expect(getOwnerLink(alice.id, meeting.id)?.id).toBe(link.id);
  });

  it('recipient notes are private to their author', () => {
    const note = createRecipientNote(bob.id, meeting.id, { body: 'Bob only' });
    expect(listRecipientNotes(mallory.id, meeting.id)).toEqual([]);
    expect(listRecipientNotes(alice.id, meeting.id)).toEqual([]);
    expect(() => updateRecipientNote(mallory.id, meeting.id, note.id, 'hijack')).toThrow();
    expect(() => deleteRecipientNote(mallory.id, meeting.id, note.id)).toThrow();
    expect(listRecipientNotes(bob.id, meeting.id)[0].body).toBe('Bob only');
  });
});
