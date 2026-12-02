import { describe, expect, it, vi } from 'vitest';

// CS-10 draftText is a stub today (throws). Tests switch between "not implemented" and a fake implementation.
const drafting = vi.hoisted(() => ({ impl: null as null | ((i: unknown) => Promise<{ text: string }>), calls: [] as unknown[] }));
vi.mock('@/server/services/cs10-ai/drafting', () => ({
  draftText: async (input: unknown) => {
    drafting.calls.push(input);
    if (!drafting.impl) throw new Error('drafting_not_implemented');
    return drafting.impl(input);
  },
}));

import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createVersion, ensureArtifact } from '@/server/services/cs02-core/versioning';
import { insertSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { updateMeeting } from '@/server/services/cs02-core/meetings';
import { acceptAction, actionEvents, createAction, editAction, getAction, listActions, transitionAction } from '@/server/services/cs12-actions/actions';
import { decideReassignment, requestReassignment } from '@/server/services/cs12-actions/reassign';
import { generateDraft, getDraft, recordDraftUse, saveDraft } from '@/server/services/cs12-actions/drafts';
import { getActionNote, saveActionNote } from '@/server/services/cs12-actions/notes';
import { briefingConfig, configureBriefing, runBriefing } from '@/server/services/cs12-actions/briefing';
import { searchLibrary } from '@/server/services/cs11-knowledge/search';
import { listSchedules } from '@/server/services/cs20-notify/scheduler';
import { registeredKinds } from '@/server/jobs/registry';
import { normaliseCategory } from '@/components/actions/model';
import '@/server/services/cs12-actions/jobs';

const owner = makeUser({ name: 'Dana Lead' });
const intruder = makeUser({ name: 'Eve Intruder' });

const meeting = makeMeeting(owner.id, { title: 'Client kickoff', source: 'bot' });
db().run("UPDATE meetings SET client = 'Acme', project = 'Apollo' WHERE id = ?", [meeting.id]);
const spkA = ensureSpeaker(meeting.id, 'A');
const spkB = ensureSpeaker(meeting.id, 'B');
const tArt = ensureArtifact({ meetingId: meeting.id, ownerId: owner.id, kind: 'transcript' });
const tVer = createVersion({ artifactId: tArt.id, origin: 'engine', content: {}, createdBy: null });
insertSegments(tVer.id, [
  { segKey: 's1', channelId: null, speakerId: spkA.id, startMs: 61_000, endMs: 64_000, text: 'Can you send the signed SOW by Friday?' },
  { segKey: 's2', channelId: null, speakerId: spkB.id, startMs: 70_000, endMs: 72_000, text: 'Maybe someone should look at pricing.' },
]);
updateMeeting(meeting.id, { primary_transcript_version_id: tVer.id });

/** Simulates notes generation (CS-10) inserting extracted items. */
function insertItem(input: { category: string; title: string; ownerSpeakerId?: string | null; ownerDisplay?: string | null; dueAt?: number | null; stated?: string | null; ai?: string | null; evidence?: unknown[]; meetingId?: string }) {
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO action_items (id, owner_id, meeting_id, category, title, owner_speaker_id, owner_display, due_at, stated_urgency, ai_priority, evidence_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, owner.id, input.meetingId ?? meeting.id, input.category, input.title, input.ownerSpeakerId ?? null, input.ownerDisplay ?? null, input.dueAt ?? null, input.stated ?? null, input.ai ?? null, JSON.stringify(input.evidence ?? []), now, now],
  );
  return id;
}

describe('[APP01-F052] categories, My Attention Required and evidence links', () => {
  const q = insertItem({ category: 'question', title: 'Send signed SOW', ownerSpeakerId: spkA.id, stated: 'urgent', ai: 'high', evidence: [{ segKey: 's1', startMs: 61_000, endMs: 64_000, speakerId: spkA.id }] });
  const f = insertItem({ category: 'follow_up', title: 'Look at pricing', ownerSpeakerId: spkB.id, evidence: [{ segKey: 's2', startMs: 70_000, endMs: 72_000 }] });
  const mine = insertItem({ category: 'action', title: 'Draft the plan', ownerDisplay: 'Dana Lead' });

  it('normalises loose categories from notes generation', () => {
    expect(normaliseCategory('question')).toBe('question_for_me');
    expect(normaliseCategory('Follow-up')).toBe('suggested_follow_up');
    expect(normaliseCategory('decision')).toBe('pending_decision');
    expect(normaliseCategory('weird')).toBe('assigned_action');
  });

  it('lists attention items (questions to me, items I own) separately from suggestions', () => {
    const r = listActions(owner.id, { view: 'attention' });
    const ids = r.items.map((i) => i.id);
    expect(ids).toContain(q);
    expect(ids).toContain(mine);
    expect(ids).not.toContain(f);
    expect(r.counts.byCategory.question_for_me).toBe(1);
  });

  it('resolves evidence (meeting, excerpt, speaker, timestamp, audio) and labels AI priority separately from stated urgency', () => {
    const v = getAction(owner.id, q);
    expect(v.evidence[0]).toMatchObject({ excerpt: 'Can you send the signed SOW by Friday?', speaker: 'Speaker 1', startMs: 61_000, href: `/meetings/${meeting.id}/transcript?t=61000`, missing: false });
    expect(v.statedUrgency).toBe('urgent');
    expect(v.aiPriority).toBe('high');
    expect(v.meeting).toMatchObject({ id: meeting.id, client: 'Acme', project: 'Apollo', source: 'bot' });
  });

  it('filters by meeting, client, project, source, priority, due date and status', () => {
    const overdue = insertItem({ category: 'action', title: 'Overdue thing', dueAt: Date.now() - 3 * 86_400_000 });
    const other = makeMeeting(owner.id, { title: 'Internal', source: 'phone' });
    const otherItem = insertItem({ category: 'action', title: 'Phone item', meetingId: other.id });
    const ids = (f: Parameters<typeof listActions>[1]) => listActions(owner.id, { view: 'all', ...f }).items.map((i) => i.id);
    expect(ids({ meetingId: other.id })).toEqual([otherItem]);
    expect(ids({ client: 'acme' })).not.toContain(otherItem);
    expect(ids({ project: 'Apollo' })).toContain(q);
    expect(ids({ source: 'phone' })).toEqual([otherItem]);
    expect(ids({ priority: 'urgent' })).toEqual([q]);
    expect(ids({ due: 'overdue' })).toEqual([overdue]);
    expect(ids({ status: 'completed' })).toEqual([]);
  });
});

describe('[APP01-F052][X-05] status transitions from the action machine, with audit', () => {
  it('records valid transitions and rejects invalid ones', () => {
    const id = insertItem({ category: 'approval', title: 'Approve budget' });
    transitionAction(owner.id, id, 'awaiting_clarification', 'Asked finance');
    transitionAction(owner.id, id, 'completed');
    expect(getAction(owner.id, id).status).toBe('completed');
    const rows = db().all<{ from_state: string; to_state: string }>("SELECT from_state, to_state FROM state_transitions WHERE machine = 'action' AND entity_id = ? ORDER BY at, id", [id]);
    expect(rows).toEqual([
      { from_state: 'needs_review', to_state: 'awaiting_clarification' },
      { from_state: 'awaiting_clarification', to_state: 'completed' },
    ]);
    expect(actionEvents(owner.id, id).filter((e) => e.kind === 'status')).toHaveLength(2);
    expect(() => transitionAction(owner.id, id, 'draft_prepared')).toThrow(/can't move/i);
  });
});

describe('[APP01-F052] mentions never become accepted commitments', () => {
  it('only an explicit Accept sets accepted_at', () => {
    const id = insertItem({ category: 'action', title: 'Mentioned in passing' });
    expect(getAction(owner.id, id).accepted).toBe(false);
    transitionAction(owner.id, id, 'pending_response');
    editAction(owner.id, id, { detail: 'more context' });
    expect(getAction(owner.id, id).accepted).toBe(false);
    const a = acceptAction(owner.id, id);
    expect(a.accepted).toBe(true);
    expect(actionEvents(owner.id, id).some((e) => e.kind === 'accepted')).toBe(true);
    const fresh = insertItem({ category: 'action', title: 'Accept from review' });
    expect(acceptAction(owner.id, fresh).status).toBe('pending_response');
  });

  it('manual items are explicit commitments, searchable, and start pending', () => {
    const a = createAction(owner.id, { title: 'Book the sandpiper venue', meetingId: meeting.id });
    expect(a).toMatchObject({ origin: 'manual', accepted: true, status: 'pending_response' });
    expect(a.owner.isMe).toBe(true);
    const hits = searchLibrary(owner.id, { q: 'sandpiper', mode: 'approximate' }).groups.flatMap((g) => g.hits);
    expect(hits[0]?.docKind).toBe('action');
  });
});

describe('[APP01-F017.2] owners are protected: reassignment needs explicit authorisation', () => {
  it('a request alone changes nothing; confirm without authorisation is refused; confirm with it is audited', () => {
    const due = Date.now() + 86_400_000;
    const id = insertItem({ category: 'action', title: 'Prepare deck', ownerSpeakerId: spkA.id, dueAt: due });
    const req = requestReassignment(owner.id, id, { to: { kind: 'speaker', speakerId: spkB.id }, reason: 'B volunteered' });
    expect(req.unchanged).toContain('Due date');
    expect(getAction(owner.id, id).owner.speakerId).toBe(spkA.id);
    expect(() => decideReassignment(owner.id, id, req.id, { decision: 'confirm' })).toThrow(/authorise/i);
    expect(() => decideReassignment(owner.id, id, req.id, { decision: 'confirm', authorised: false })).toThrow(/authorise/i);
    expect(getAction(owner.id, id).owner.speakerId).toBe(spkA.id);
    expect(() => decideReassignment(intruder.id, id, req.id, { decision: 'confirm', authorised: true })).toThrow(/not found/i);
    const done = decideReassignment(owner.id, id, req.id, { decision: 'confirm', authorised: true });
    expect(done.action.owner.speakerId).toBe(spkB.id);
    expect(done.action.dueAt).toBe(due);
    expect(done.action.title).toBe('Prepare deck');
    const kinds = actionEvents(owner.id, id).map((e) => e.kind);
    expect(kinds).toContain('reassignment_requested');
    expect(kinds).toContain('reassigned');
    expect(db().get("SELECT 1 FROM audit_log WHERE action = 'action.owner_reassigned' AND target_id = ?", [id])).toBeTruthy();
    expect(() => decideReassignment(owner.id, id, req.id, { decision: 'confirm', authorised: true })).toThrow(/already/i);
  });

  it('renaming a speaker updates the label but never reassigns the item', () => {
    const id = insertItem({ category: 'action', title: 'Send minutes', ownerSpeakerId: spkA.id });
    db().run("UPDATE speakers SET display_label = 'Jordan', label_source = 'user' WHERE id = ?", [spkA.id]);
    const v = getAction(owner.id, id);
    expect(v.owner.speakerId).toBe(spkA.id);
    expect(v.owner.label).toBe('Jordan');
    expect(db().get<{ owner_speaker_id: string }>('SELECT owner_speaker_id FROM action_items WHERE id = ?', [id])!.owner_speaker_id).toBe(spkA.id);
  });

  it('the generic edit endpoint cannot change owners', () => {
    const id = insertItem({ category: 'action', title: 'Owner fixed', ownerSpeakerId: spkB.id });
    editAction(owner.id, id, { title: 'Owner still fixed', ...({ ownerSpeakerId: spkA.id } as object) });
    expect(getAction(owner.id, id).owner.speakerId).toBe(spkB.id);
  });
});

describe('[APP01-F052] drafts are editable, versioned and never sent automatically', () => {
  it('shows an honest error while the drafting service is unavailable', async () => {
    const id = insertItem({ category: 'question', title: 'Reply to vendor', evidence: [{ segKey: 's1', startMs: 61_000, endMs: 64_000 }] });
    drafting.impl = null;
    await expect(generateDraft(owner.id, id, { purpose: 'reply' })).rejects.toMatchObject({ status: 503, code: 'drafting_unavailable' });
    expect(getDraft(owner.id, id)).toBeNull();
    expect(getAction(owner.id, id).status).toBe('needs_review');
  });

  it('stores AI drafts as versions, allows edits, and never emails or notifies anyone', async () => {
    const id = insertItem({ category: 'question', title: 'Answer the SOW question', evidence: [{ segKey: 's1', startMs: 61_000, endMs: 64_000, speakerId: spkA.id }] });
    const outboxBefore = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM email_outbox')!.n;
    const notifBefore = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM notifications')!.n;
    drafting.impl = async () => ({ text: 'Hi — the signed SOW will follow by Friday.' });
    const d1 = await generateDraft(owner.id, id, { purpose: 'reply', instructions: 'Keep it short' });
    expect(d1).toMatchObject({ versionNo: 1, author: 'ai', sent: false });
    const call = drafting.calls.at(-1) as { context: { source: string; text: string }[]; userId: string };
    expect(call.userId).toBe(owner.id);
    expect(call.context.some((c) => c.source === 'transcript' && c.text.includes('signed SOW'))).toBe(true);
    expect(getAction(owner.id, id).status).toBe('draft_prepared');
    const d2 = saveDraft(owner.id, id, { text: 'Hi — edited by me.', expectedVersionId: d1.versionId });
    expect(d2).toMatchObject({ versionNo: 2, author: 'user', text: 'Hi — edited by me.' });
    expect(() => saveDraft(owner.id, id, { text: 'stale', expectedVersionId: d1.versionId })).toThrow(/changed elsewhere/);
    expect(recordDraftUse(owner.id, id, 'mailto').sent).toBe(false);
    expect(actionEvents(owner.id, id).map((e) => e.kind)).toEqual(expect.arrayContaining(['draft_generated', 'draft_saved', 'draft_opened_in_mail']));
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM email_outbox')!.n).toBe(outboxBefore);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM notifications')!.n).toBe(notifBefore);
    expect(getAction(owner.id, id).accepted).toBe(false);
    drafting.impl = null;
  });
});

describe('[APP01-F052] owner isolation (IDOR) and lifecycle', () => {
  it("another user can't read, change or list someone else's items", () => {
    const id = insertItem({ category: 'action', title: 'Secret item' });
    expect(() => getAction(intruder.id, id)).toThrow(/not found/i);
    expect(() => transitionAction(intruder.id, id, 'dismissed')).toThrow(/not found/i);
    expect(() => acceptAction(intruder.id, id)).toThrow(/not found/i);
    expect(() => saveActionNote(intruder.id, id, 'hi')).toThrow(/not found/i);
    expect(() => requestReassignment(intruder.id, id, { to: { kind: 'me' } })).toThrow(/not found/i);
    expect(listActions(intruder.id, { view: 'all' }).items).toEqual([]);
    expect(() => createAction(intruder.id, { title: 'x', meetingId: meeting.id })).toThrow(/not found/i);
  });

  it('items of discarded meetings leave the Action Center', () => {
    const m = makeMeeting(owner.id, { title: 'To discard' });
    const id = insertItem({ category: 'action', title: 'Gone soon', meetingId: m.id });
    db().run("UPDATE meetings SET lifecycle_state = 'recently_discarded' WHERE id = ?", [m.id]);
    expect(listActions(owner.id, { view: 'all' }).items.map((i) => i.id)).not.toContain(id);
  });

  it('hides items the lifecycle service marked hidden (CS-16 lifecycle_hidden_at)', () => {
    const id = insertItem({ category: 'action', title: 'Hidden by lifecycle' });
    db().run('UPDATE action_items SET lifecycle_hidden_at = ? WHERE id = ?', [Date.now(), id]);
    expect(listActions(owner.id, { view: 'all' }).items.map((i) => i.id)).not.toContain(id);
    expect(() => getAction(owner.id, id)).toThrow(/not found/i);
  });

  it('keeps an owner-only personal note (action_note)', () => {
    const id = insertItem({ category: 'action', title: 'Noted' });
    saveActionNote(owner.id, id, 'Remember to cc legal');
    expect(getActionNote(owner.id, id)?.body).toBe('Remember to cc legal');
    expect(db().get<{ kind: string }>('SELECT kind FROM personal_notes WHERE linked_id = ?', [id])!.kind).toBe('action_note');
    expect(getAction(owner.id, id).hasNote).toBe(true);
  });
});

describe('[APP01-F052] Personal Follow-Up Briefing (scheduler + privacy-safe preview)', () => {
  it('registers the job, schedules it, and delivers counts only', () => {
    expect(registeredKinds()).toContain('briefing.followup');
    const u = makeUser({ name: 'Brief Me' });
    const m = makeMeeting(u.id, { title: 'Briefing meeting' });
    const now = Date.now();
    db().run(
      "INSERT INTO action_items (id, owner_id, meeting_id, category, title, evidence_json, created_at, updated_at) VALUES (?, ?, ?, 'question', 'Highly confidential osprey wording', '[]', ?, ?)",
      [newId(), u.id, m.id, now, now],
    );
    expect(runBriefing(u.id, 1).delivered).toBe(false);
    const cfg = configureBriefing(u.id, { enabled: true, rule: 'daily@08:00', email: true });
    expect(cfg.enabled).toBe(true);
    expect(listSchedules(u.id, 'briefing.followup')).toHaveLength(1);
    const r = runBriefing(u.id, 2);
    expect(r.delivered).toBe(true);
    const n = db().get<{ title: string; body: string; link: string }>("SELECT title, body, link FROM notifications WHERE user_id = ? AND kind = 'followup_briefing'", [u.id])!;
    expect(n.body).toMatch(/1 item needs your attention/);
    expect(n.body).not.toMatch(/osprey/i);
    const mail = db().get<{ text_body: string }>("SELECT text_body FROM email_outbox WHERE related_user_id = ? AND kind = 'followup_briefing'", [u.id])!;
    expect(mail.text_body).not.toMatch(/osprey/i);
    configureBriefing(u.id, { enabled: false });
    expect(listSchedules(u.id, 'briefing.followup')).toHaveLength(0);
    expect(briefingConfig(u.id).enabled).toBe(false);
  });
});
