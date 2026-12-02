import { describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createSession } from '@/server/services/cs01-identity/auth';
import { createThought, getOwnedNote, listThoughts, searchDiary, updateThought, deleteThought, createPersonalNote, listOtherPersonalNotes } from '@/server/services/cs17-personal/notes';
import { convertToAction, PERSONAL_ACTION_CATEGORY } from '@/server/services/cs17-personal/convert';
import { cancelReminder, cancelRemindersForNote, createReminder, getOwnedReminder, REMINDER_JOB } from '@/server/services/cs17-personal/reminders';
import { schedulerTick } from '@/server/services/cs20-notify/scheduler';
import { drainForTests } from '@/server/services/cs05-processing/worker';
import { listNotifications } from '@/server/services/cs20-notify/notifications';
import * as noteRoute from '@/app/api/thoughts/[noteId]/route';
import * as convertRoute from '@/app/api/thoughts/[noteId]/convert/route';
import * as listRoute from '@/app/api/thoughts/route';
import * as searchRoute from '@/app/api/diary/search/route';

type Handler = (req: NextRequest, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>;

function call(handler: unknown, opts: { userId: string; url: string; method?: string; body?: unknown; params?: Record<string, string> }) {
  const token = createSession(opts.userId);
  const req = new NextRequest(`http://localhost:3002${opts.url}`, {
    method: opts.method ?? 'GET',
    headers: { cookie: `nudge_session=${token}`, origin: 'http://localhost:3002', 'content-type': 'application/json' },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  return (handler as Handler)(req, { params: Promise.resolve(opts.params ?? {}) });
}

const alice = makeUser({ name: 'Alice' });
const bob = makeUser({ name: 'Bob' });

describe('[APP07-F024] My Thoughts — typing, dictation, meeting links, organise', () => {
  it('creates standalone and meeting-linked thoughts with timestamps, edits, favourites and categorises', () => {
    const m = makeMeeting(alice.id, { title: 'Budget review' });
    const standalone = createThought({ ownerId: alice.id, body: 'Ask finance about Q3 forecast', category: 'Finance' });
    const linked = createThought({ ownerId: alice.id, body: 'Vendor sounded unsure', meetingId: m.id, tMs: 95_000, source: 'dictated' });
    expect(standalone.meeting_id).toBeNull();
    expect(linked.meeting_id).toBe(m.id);
    expect(linked.t_ms).toBe(95_000);
    expect(linked.source).toBe('dictated');

    const edited = updateThought(standalone.id, alice.id, { body: 'Ask finance about the Q3 forecast', favorite: true, category: 'Follow-ups' });
    expect(edited.favorite).toBe(1);
    expect(edited.category).toBe('Follow-ups');

    expect(listThoughts(alice.id, { meetingId: m.id }).map((r) => r.id)).toEqual([linked.id]);
    expect(listThoughts(alice.id, { favorite: true }).map((r) => r.id)).toEqual([standalone.id]);
    expect(listThoughts(alice.id, { linked: 'standalone' }).map((r) => r.id)).toContain(standalone.id);
  });

  it('refuses a timestamp without a meeting and links only to the owner’s own meetings', () => {
    expect(() => createThought({ ownerId: alice.id, body: 'x', tMs: 1000 })).toThrow(/timestamp/i);
    const bobsMeeting = makeMeeting(bob.id);
    expect(() => createThought({ ownerId: alice.id, body: 'x', meetingId: bobsMeeting.id })).toThrow(/not found/i);
  });

  it('delete removes the note from the owner index and cancels pending reminders', () => {
    const t = createThought({ ownerId: alice.id, body: 'zebra crossing idea' });
    const r = createReminder({ ownerId: alice.id, noteId: t.id, kind: 'reminder', remindAt: Date.now() + 3600_000 });
    expect(searchDiary(alice.id, 'zebra').thoughts).toHaveLength(1);
    deleteThought(t.id, alice.id, cancelRemindersForNote);
    expect(searchDiary(alice.id, 'zebra').thoughts).toHaveLength(0);
    expect(() => getOwnedNote(t.id, alice.id)).toThrow(/not found/i);
    expect(getOwnedReminder(r.id, alice.id).status).toBe('cancelled');
    expect(db().get('SELECT 1 AS ok FROM schedules WHERE id = ?', [r.schedule_id])).toBeUndefined();
  });

  it('lists other personal note kinds read-only, grouped by type (X-04/X-07)', () => {
    createPersonalNote({ ownerId: alice.id, kind: 'personal_summary', title: 'My private summary', body: 'Short summary', source: 'ai' });
    createPersonalNote({ ownerId: alice.id, kind: 'pin_note', body: 'Pinned idea' });
    const groups = listOtherPersonalNotes(alice.id);
    expect(groups.personal_summary).toHaveLength(1);
    expect(groups.pin_note).toHaveLength(1);
    expect(groups.recipient_note).toHaveLength(0);
    expect(listOtherPersonalNotes(bob.id).personal_summary).toHaveLength(0);
  });
});

describe('[APP07-F024] thoughts are owner-only (other users get 404)', () => {
  it('GET / PATCH / DELETE / convert by another user return 404 and change nothing', async () => {
    const t = createThought({ ownerId: alice.id, body: 'Private: I think the plan is risky' });
    const params = { noteId: t.id };
    const own = await call(noteRoute.GET, { userId: alice.id, url: `/api/thoughts/${t.id}`, params });
    expect(own.status).toBe(200);
    for (const [handler, method, body] of [
      [noteRoute.GET, 'GET', undefined],
      [noteRoute.PATCH, 'PATCH', { body: 'hijacked' }],
      [noteRoute.DELETE, 'DELETE', {}],
      [convertRoute.POST, 'POST', { to: 'action' }],
    ] as const) {
      const res = await call(handler, { userId: bob.id, url: `/api/thoughts/${t.id}`, method, body, params });
      expect(res.status).toBe(404);
    }
    expect(getOwnedNote(t.id, alice.id).body).toBe('Private: I think the plan is risky');
  });

  it('meeting-scoped listing of someone else’s meeting is 404', async () => {
    const m = makeMeeting(alice.id);
    createThought({ ownerId: alice.id, body: 'linked', meetingId: m.id });
    const res = await call(listRoute.GET, { userId: bob.id, url: `/api/thoughts?meetingId=${m.id}` });
    expect(res.status).toBe(404);
  });
});

describe('[APP07-F024] diary search isolation (thoughts_index)', () => {
  it('only the owner finds their thoughts; other users get nothing', async () => {
    createThought({ ownerId: alice.id, title: 'Platypus plan', body: 'Platypus migration is the secret project' });
    createThought({ ownerId: bob.id, body: 'Bob writes about kangaroos' });
    expect(searchDiary(alice.id, 'platypus').thoughts).toHaveLength(1);
    expect(searchDiary(bob.id, 'platypus').thoughts).toHaveLength(0);
    expect(searchDiary(alice.id, 'kangaroos').thoughts).toHaveLength(0);
    const res = await call(searchRoute.GET, { userId: bob.id, url: '/api/diary/search?q=platypus' });
    const json = (await res.json()) as { thoughts: unknown[] };
    expect(json.thoughts).toHaveLength(0);
  });

  it('treats FTS syntax in queries as plain text', () => {
    createThought({ ownerId: alice.id, body: 'quoted "phrase" and NEAR words' });
    expect(() => searchDiary(alice.id, 'NEAR(" OR *')).not.toThrow();
    expect(searchDiary(alice.id, '"phrase"').thoughts.length).toBeGreaterThan(0);
  });
});

describe('[APP07-F024] convert to individual action', () => {
  it('creates a personal Action Center item (Assigned Actions, owner = me, needs_review) with evidence back to the note', async () => {
    const m = makeMeeting(alice.id);
    const t = createThought({ ownerId: alice.id, body: 'Send the revised deck to the client\nwith the new pricing', meetingId: m.id, tMs: 42_000 });
    const res = await call(convertRoute.POST, { userId: alice.id, url: `/api/thoughts/${t.id}/convert`, method: 'POST', body: { to: 'action' }, params: { noteId: t.id } });
    expect(res.status).toBe(200);
    const { actionId } = (await res.json()) as { actionId: string };
    const a = db().get<{ owner_id: string; category: string; status: string; title: string; meeting_id: string | null; evidence_json: string }>('SELECT * FROM action_items WHERE id = ?', [actionId])!;
    expect(a.owner_id).toBe(alice.id);
    expect(a.category).toBe(PERSONAL_ACTION_CATEGORY);
    expect(a.status).toBe('needs_review');
    expect(a.title).toBe('Send the revised deck to the client');
    // Never part of the meeting's shared actions.
    expect(a.meeting_id).toBeNull();
    const ev = JSON.parse(a.evidence_json)[0];
    expect(ev).toMatchObject({ source: 'personal_note', noteId: t.id, meetingId: m.id, tMs: 42_000 });
    expect(db().get("SELECT 1 AS ok FROM lineage_edges WHERE from_kind = 'personal_note' AND from_id = ? AND to_kind = 'action_item' AND to_id = ?", [t.id, actionId])).toBeTruthy();
  });

  it('works with a custom title', () => {
    const t = createThought({ ownerId: alice.id, body: 'something' });
    const r = convertToAction({ ownerId: alice.id, noteId: t.id, title: 'Call Priya' });
    expect(r.title).toBe('Call Priya');
  });
});

describe('[APP07-F024][X-03] personal reminders and follow-ups', () => {
  it('schedules reminder.fire on the one scheduler and notifies when due — with no note content', async () => {
    const t = createThought({ ownerId: alice.id, body: 'Confidential salary detail' });
    const at = Date.now() + 120_000;
    const r = createReminder({ ownerId: alice.id, noteId: t.id, kind: 'follow_up', remindAt: at, label: 'Follow up with Sam' });
    const sch = db().get<{ kind: string; rule: string; payload_json: string }>('SELECT * FROM schedules WHERE id = ?', [r.schedule_id])!;
    expect(sch.kind).toBe(REMINDER_JOB);
    expect(sch.rule).toBe(`once:${at}`);
    expect(JSON.parse(sch.payload_json)).toEqual({ reminderId: r.id });

    // Time passes: make the schedule due, tick, and run the job.
    db().run('UPDATE schedules SET next_run_at = ? WHERE id = ?', [Date.now() - 1, r.schedule_id]);
    schedulerTick();
    await drainForTests();
    expect(getOwnedReminder(r.id, alice.id).status).toBe('fired');
    const n = listNotifications(alice.id).find((x) => x.kind === 'diary_reminder');
    expect(n?.title).toBe('Follow-up due');
    expect(n?.body).toBe('Follow up with Sam');
    expect(n?.link).toBe(`/diary?note=${t.id}`);
    expect(JSON.stringify(n)).not.toContain('salary');

    // Firing again is a no-op (idempotent).
    schedulerTick();
    await drainForTests();
    expect(listNotifications(alice.id).filter((x) => x.kind === 'diary_reminder')).toHaveLength(1);
  });

  it('rejects past times, and cancelling removes the schedule', async () => {
    const t = createThought({ ownerId: alice.id, body: 'x' });
    expect(() => createReminder({ ownerId: alice.id, noteId: t.id, kind: 'reminder', remindAt: Date.now() - 1000 })).toThrow();
    const r = createReminder({ ownerId: alice.id, noteId: t.id, kind: 'reminder', remindAt: Date.now() + 3600_000 });
    cancelReminder(r.id, alice.id);
    expect(db().get('SELECT 1 AS ok FROM schedules WHERE id = ?', [r.schedule_id])).toBeUndefined();
    expect(() => cancelReminder(r.id, bob.id)).toThrow(/not found/i);
  });

  it('the convert route creates reminders for the owner only', async () => {
    const t = createThought({ ownerId: alice.id, body: 'x' });
    const body = { to: 'reminder', remindAt: Date.now() + 3600_000 };
    const bobRes = await call(convertRoute.POST, { userId: bob.id, url: `/api/thoughts/${t.id}/convert`, method: 'POST', body, params: { noteId: t.id } });
    expect(bobRes.status).toBe(404);
    const res = await call(convertRoute.POST, { userId: alice.id, url: `/api/thoughts/${t.id}/convert`, method: 'POST', body, params: { noteId: t.id } });
    expect(res.status).toBe(200);
    vi.restoreAllMocks();
  });
});
