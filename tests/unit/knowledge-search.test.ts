import { describe, expect, it, vi } from 'vitest';

// CS-15 access policy is a stub today; tests control which meetings are "shared with me".
const access = vi.hoisted(() => ({ grants: new Map<string, string[]>() }));
vi.mock('@/server/services/cs15-access/policy', () => ({
  evaluateAccess: ({ userId, meetingId }: { userId: string | null; meetingId: string }) => {
    const parts = access.grants.get(`${userId}:${meetingId}`);
    return parts
      ? { allowed: true, parts, rights: { view: true, download: false, copy: false }, via: 'invitation' }
      : { allowed: false, parts: [], rights: { view: false, download: false, copy: false }, via: 'none' };
  },
  shareMeetingParts: () => {
    throw new Error('sharing_not_implemented');
  },
}));

import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createVersion, ensureArtifact, publishVersion } from '@/server/services/cs02-core/versioning';
import { insertSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker } from '@/server/services/cs02-core/speakers';
import { createAnchor } from '@/server/services/cs02-core/anchors';
import { updateMeeting } from '@/server/services/cs02-core/meetings';
import { indexThought } from '@/server/services/cs11-knowledge/index-writer';
import { indexMeeting, enqueueStaleReindexes, staleMeetings } from '@/server/services/cs11-knowledge/indexer';
import { searchFacets, searchInMeeting, searchLibrary, searchThoughts, topicTimeline } from '@/server/services/cs11-knowledge/search';
import { listPassages, removePassage, savePassage } from '@/server/services/cs11-knowledge/passages';
import { buildMatch, parseSnippet } from '@/server/services/cs11-knowledge/query';
import { registeredKinds } from '@/server/jobs/registry';
import { drainForTests } from '@/server/services/cs05-processing/worker';
import '@/server/services/cs11-knowledge/jobs';
import type { NotesContent } from '@/lib/contracts';

const alice = makeUser({ name: 'Alice Owner' });
const bob = makeUser({ name: 'Bob Other' });

function addTranscript(meetingId: string, ownerId: string, segs: { key: string; text: string; start: number; speaker?: string }[]) {
  const art = ensureArtifact({ meetingId, ownerId, kind: 'transcript' });
  const v = createVersion({ artifactId: art.id, origin: 'engine', content: { engine: 'test', language: 'en', segmentCount: segs.length, durationMs: 60_000, channels: [], kind: 'post' }, createdBy: null });
  insertSegments(
    v.id,
    segs.map((s) => ({ segKey: s.key, channelId: null, speakerId: s.speaker ? ensureSpeaker(meetingId, s.speaker).id : null, startMs: s.start, endMs: s.start + 2000, text: s.text })),
  );
  updateMeeting(meetingId, { primary_transcript_version_id: v.id });
  return v;
}

function notes(summary: string, sections: { key: string; title: string; markdown: string }[] = []): NotesContent {
  return {
    templateId: null,
    templateVersionId: null,
    templateName: 'General',
    summary,
    sections: sections.map((s) => ({ ...s, kind: 'paragraphs' as const })),
    sourceTranscriptVersionId: null,
    engine: 'test',
    generatedAt: Date.now(),
  };
}

function addNotes(meetingId: string, ownerId: string, content: NotesContent, opts: { publish?: boolean } = {}) {
  const art = ensureArtifact({ meetingId, ownerId, kind: 'notes' });
  const v = createVersion({ artifactId: art.id, origin: 'generate', content, createdBy: ownerId });
  if (opts.publish) publishVersion(art.id, v.id);
  return { art, v };
}

const hitsOf = (r: ReturnType<typeof searchLibrary>) => r.groups.flatMap((g) => g.hits.map((h) => ({ ...h, meetingId: g.meetingId, shared: g.shared })));

describe('[APP07-F047] exact vs approximate keyword matching', () => {
  const m = makeMeeting(alice.id, { title: 'Quarterly planning' });
  addTranscript(m.id, alice.id, [
    { key: 's1', text: 'We are budgeting for the next quarter', start: 1000, speaker: 'A' },
    { key: 's2', text: 'The roadmap slipped by two weeks', start: 9000, speaker: 'B' },
  ]);
  indexMeeting(m.id);

  it('approximate matching stems and prefix-matches; exact matching is word for word', () => {
    expect(hitsOf(searchLibrary(alice.id, { q: 'budget', mode: 'approximate' })).some((h) => h.docKind === 'segment')).toBe(true);
    expect(hitsOf(searchLibrary(alice.id, { q: 'budg', mode: 'approximate' })).length).toBeGreaterThan(0);
    expect(hitsOf(searchLibrary(alice.id, { q: 'budget', mode: 'exact' })).length).toBe(0);
    expect(hitsOf(searchLibrary(alice.id, { q: 'budgeting for', mode: 'exact' })).length).toBe(1);
    expect(hitsOf(searchLibrary(alice.id, { q: 'for budgeting', mode: 'exact' })).length).toBe(0);
  });

  it('returns snippets with highlighted terms and jump-to-audio timestamps', () => {
    const [hit] = hitsOf(searchLibrary(alice.id, { q: 'roadmap', mode: 'approximate' })).filter((h) => h.docKind === 'segment');
    expect(hit.tMs).toBe(9000);
    expect(hit.snippet.some((p) => p.hit && p.text.toLowerCase() === 'roadmap')).toBe(true);
    expect(hit.speaker).toBe('Speaker 2');
  });

  it('treats FTS syntax typed by the user as plain words (no injection, no errors)', () => {
    expect(buildMatch('budget OR "x" NEAR(a b) title:secret', 'approximate')).toBe('"budget"* AND "OR"* AND "x" AND "NEAR"* AND "a" AND "b" AND "title"* AND "secret"*');
    expect(() => searchLibrary(alice.id, { q: '"unbalanced (quote', mode: 'exact' })).not.toThrow();
    expect(searchLibrary(alice.id, { q: '***', mode: 'approximate' }).groups).toEqual([]);
    expect(parseSnippet('a\u0001b\u0002c')).toEqual([
      { text: 'a', hit: false },
      { text: 'b', hit: true },
      { text: 'c', hit: false },
    ]);
  });
});

describe('[APP07-F047] owner isolation (IDOR) and Local Only', () => {
  const m = makeMeeting(alice.id, { title: 'Private merger talk' });
  addTranscript(m.id, alice.id, [{ key: 's1', text: 'The acquisition target is confidential', start: 0 }]);
  indexMeeting(m.id);

  it("never returns another user's meetings", () => {
    expect(hitsOf(searchLibrary(bob.id, { q: 'acquisition', mode: 'approximate' }))).toEqual([]);
    expect(() => searchInMeeting(bob.id, m.id, { q: 'acquisition', mode: 'approximate' })).toThrow(/not found/i);
    expect(hitsOf(searchLibrary(alice.id, { q: 'acquisition', mode: 'approximate' })).length).toBe(1);
  });

  it('never indexes Local Only meetings server-side', () => {
    const lo = makeMeeting(alice.id, { title: 'Local only standup' });
    addTranscript(lo.id, alice.id, [{ key: 's1', text: 'zebra crossing discussion', start: 0 }]);
    db().run('UPDATE meetings SET local_only = 1 WHERE id = ?', [lo.id]);
    expect(indexMeeting(lo.id).status).toBe('skipped_local_only');
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM search_index WHERE meeting_id = ?', [lo.id])!.n).toBe(0);
    expect(hitsOf(searchLibrary(alice.id, { q: 'zebra', mode: 'approximate' }))).toEqual([]);
    expect(staleMeetings(alice.id).some((s) => s.id === lo.id)).toBe(false);
  });

  it('removes discarded meetings from search (APP01-F060.2)', () => {
    const d = makeMeeting(alice.id, { title: 'Discard me' });
    addTranscript(d.id, alice.id, [{ key: 's1', text: 'pelican migration', start: 0 }]);
    indexMeeting(d.id);
    expect(hitsOf(searchLibrary(alice.id, { q: 'pelican', mode: 'approximate' })).length).toBe(1);
    db().run("UPDATE meetings SET lifecycle_state = 'recently_discarded' WHERE id = ?", [d.id]);
    expect(hitsOf(searchLibrary(alice.id, { q: 'pelican', mode: 'approximate' }))).toEqual([]);
    expect(indexMeeting(d.id).status).toBe('skipped_inactive');
  });
});

describe('[APP07-F047] knowledge.index_meeting reindex replaces old docs', () => {
  it('drops text from a superseded transcript version and indexes notes, photo OCR and saved passages', async () => {
    expect(registeredKinds()).toContain('knowledge.index_meeting');
    const m = makeMeeting(alice.id, { title: 'Vendor review' });
    addTranscript(m.id, alice.id, [{ key: 's1', text: 'The walrus contract renews in March', start: 0 }]);
    indexMeeting(m.id);
    expect(hitsOf(searchLibrary(alice.id, { q: 'walrus', mode: 'approximate' })).length).toBe(1);

    addTranscript(m.id, alice.id, [{ key: 's1', text: 'The narwhal contract renews in March', start: 0 }]);
    addNotes(m.id, alice.id, notes('We agreed to renegotiate pricing', [{ key: 'risks', title: 'Risks', markdown: 'Vendor lock-in is a risk' }]));
    createAnchor({ ownerId: alice.id, meetingId: m.id, type: 'photo_moment', tMs: 5000, ocrText: 'Whiteboard: kestrel timeline' });
    expect(enqueueStaleReindexes(alice.id)).toBeGreaterThan(0);
    await drainForTests();

    expect(hitsOf(searchLibrary(alice.id, { q: 'walrus', mode: 'approximate' }))).toEqual([]);
    expect(hitsOf(searchLibrary(alice.id, { q: 'narwhal', mode: 'approximate' })).length).toBe(1);
    expect(hitsOf(searchLibrary(alice.id, { q: 'renegotiate', mode: 'approximate' }))[0].docKind).toBe('notes');
    expect(hitsOf(searchLibrary(alice.id, { q: 'kestrel', mode: 'approximate' }))[0].docKind).toBe('photo_ocr');
    const before = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM search_index WHERE meeting_id = ?', [m.id])!.n;
    indexMeeting(m.id);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM search_index WHERE meeting_id = ?', [m.id])!.n).toBe(before);
    expect(staleMeetings(alice.id).some((s) => s.id === m.id)).toBe(false);
  });
});

describe('[APP07-F047][APP02-F020] filters: source, date, speaker, tags, content type', () => {
  const user = makeUser({ name: 'Filter User' });
  const phone = makeMeeting(user.id, { title: 'Phone sync', source: 'phone' });
  const bot = makeMeeting(user.id, { title: 'Bot sync', source: 'bot' });
  db().run('UPDATE meetings SET started_at = ? WHERE id = ?', [Date.parse('2026-01-10T10:00:00Z'), phone.id]);
  db().run('UPDATE meetings SET started_at = ?, tags_json = ? WHERE id = ?', [Date.parse('2026-06-10T10:00:00Z'), JSON.stringify(['Finance']), bot.id]);
  addTranscript(phone.id, user.id, [{ key: 's1', text: 'Discuss the falcon launch', start: 0, speaker: 'A' }]);
  addTranscript(bot.id, user.id, [{ key: 's1', text: 'Falcon launch budget approved', start: 0, speaker: 'A' }]);
  addNotes(bot.id, user.id, notes('Falcon launch is approved'));
  db().run("UPDATE speakers SET display_label = 'Priya', label_source = 'user' WHERE meeting_id = ?", [bot.id]);
  indexMeeting(phone.id);
  indexMeeting(bot.id);
  const meetingsOf = (r: ReturnType<typeof searchLibrary>) => r.groups.map((g) => g.meetingId).sort();

  it('filters by source (Phone, Bot …)', () => {
    expect(meetingsOf(searchLibrary(user.id, { q: 'falcon', mode: 'approximate', filters: { sources: ['phone'] } }))).toEqual([phone.id]);
    expect(meetingsOf(searchLibrary(user.id, { q: 'falcon', mode: 'approximate', filters: { sources: ['bot'] } }))).toEqual([bot.id]);
    expect(meetingsOf(searchLibrary(user.id, { q: 'falcon', mode: 'approximate', filters: { sources: ['watch'] } }))).toEqual([]);
  });

  it('filters by date range, speaker, tag and content type', () => {
    expect(meetingsOf(searchLibrary(user.id, { q: 'falcon', mode: 'approximate', filters: { from: Date.parse('2026-03-01') } }))).toEqual([bot.id]);
    expect(meetingsOf(searchLibrary(user.id, { q: 'falcon', mode: 'approximate', filters: { to: Date.parse('2026-03-01') } }))).toEqual([phone.id]);
    expect(meetingsOf(searchLibrary(user.id, { q: 'falcon', mode: 'approximate', filters: { speaker: 'priya' } }))).toEqual([bot.id]);
    expect(meetingsOf(searchLibrary(user.id, { q: 'falcon', mode: 'approximate', filters: { tags: ['finance'] } }))).toEqual([bot.id]);
    const notesOnly = hitsOf(searchLibrary(user.id, { q: 'falcon', mode: 'approximate', filters: { kinds: ['notes'] } }));
    expect(notesOnly.length).toBe(1);
    expect(notesOnly[0].docKind).toBe('notes');
    expect(searchFacets(user.id)).toEqual({ speakers: ['Priya'], tags: ['Finance'] });
  });

  it('searches inside one meeting in time order', () => {
    const r = searchInMeeting(user.id, bot.id, { q: 'falcon', mode: 'approximate' });
    expect(r.groups).toHaveLength(1);
    expect(r.groups[0].hits.length).toBe(2);
  });
});

describe('[APP02-F020] Shared with me — through the CS-15 access policy only', () => {
  const owner = makeUser({ name: 'Sharer' });
  const recipient = makeUser({ name: 'Recipient' });
  const m = makeMeeting(owner.id, { title: 'Osprey partnership' });
  addTranscript(m.id, owner.id, [{ key: 's1', text: 'Osprey transcript detail', start: 0 }]);
  const { art } = addNotes(m.id, owner.id, notes('Published osprey summary'), { publish: true });
  createVersion({ artifactId: art.id, origin: 'edit', content: notes('Draft osprey summary with unpublished heron detail'), createdBy: owner.id });
  createAnchor({ ownerId: owner.id, meetingId: m.id, type: 'photo_moment', ocrText: 'osprey whiteboard' });
  indexMeeting(m.id);

  it('returns nothing when the policy denies access', () => {
    expect(hitsOf(searchLibrary(recipient.id, { q: 'osprey', mode: 'approximate' }))).toEqual([]);
  });

  it('returns only permitted parts of the published version', () => {
    access.grants.set(`${recipient.id}:${m.id}`, ['summary']);
    const hits = hitsOf(searchLibrary(recipient.id, { q: 'osprey', mode: 'approximate', filters: { sources: ['shared'] } }));
    expect(hits.every((h) => h.shared)).toBe(true);
    const kinds = hits.map((h) => h.docKind).sort();
    expect(kinds).toEqual(['meeting_title', 'notes']);
    expect(hitsOf(searchLibrary(recipient.id, { q: 'heron', mode: 'approximate' }))).toEqual([]);
    expect(hitsOf(searchLibrary(recipient.id, { q: 'whiteboard', mode: 'approximate' }))).toEqual([]);
    access.grants.set(`${recipient.id}:${m.id}`, ['summary', 'transcript']);
    expect(hitsOf(searchLibrary(recipient.id, { q: 'transcript', mode: 'approximate' })).map((h) => h.docKind)).toEqual(['segment']);
    // The owner sees the current (draft) notes, not the recipient copy.
    expect(hitsOf(searchLibrary(owner.id, { q: 'heron', mode: 'approximate' })).length).toBe(1);
    access.grants.clear();
  });

  it('narrows to CS-15 candidates and links to the read-only viewer, still checking the policy', () => {
    access.grants.set(`${recipient.id}:${m.id}`, ['summary']);
    const none = searchLibrary(recipient.id, { q: 'osprey', mode: 'approximate', shared: { meetingIds: [], href: () => '/shared' } });
    expect(none.groups).toEqual([]);
    const some = searchLibrary(recipient.id, { q: 'osprey', mode: 'approximate', shared: { meetingIds: [m.id], href: (id) => `/v/grant-for-${id}` } });
    expect(some.groups.map((g) => g.href)).toEqual([`/v/grant-for-${m.id}`]);
    access.grants.clear();
    // A stale candidate list never bypasses the policy.
    expect(searchLibrary(recipient.id, { q: 'osprey', mode: 'approximate', shared: { meetingIds: [m.id], href: () => '/v/x' } }).groups).toEqual([]);
  });
});

describe('[APP07-F047] Topic History Timeline', () => {
  it('groups mentions per meeting in chronological order', () => {
    const u = makeUser({ name: 'Timeline' });
    const dates = ['2026-02-01', '2026-01-01', '2026-03-01'];
    const ids = dates.map((d, i) => {
      const m = makeMeeting(u.id, { title: `Sync ${i}` });
      db().run('UPDATE meetings SET started_at = ? WHERE id = ?', [Date.parse(`${d}T09:00:00Z`), m.id]);
      addTranscript(
        m.id,
        u.id,
        Array.from({ length: i + 1 }, (_, k) => ({ key: `s${k}`, text: `Pricing tiers discussion ${k}`, start: (k + 1) * 1000 })),
      );
      indexMeeting(m.id);
      return m.id;
    });
    const t = topicTimeline(u.id, 'pricing', 'approximate');
    expect(t.points.map((p) => p.meetingId)).toEqual([ids[1], ids[0], ids[2]]);
    expect(t.points.map((p) => p.mentions)).toEqual([2, 1, 3]);
    expect(t.points[0].firstTMs).toBe(1000);
    expect(t.points[0].jumpHref).toBe(`/meetings/${ids[1]}/transcript?t=1000`);
    expect(t.months.map((x) => x.month)).toEqual(['2026-01', '2026-02', '2026-03']);
  });
});

describe('[APP07-F047] separate owner-only My Thoughts search', () => {
  it('searches thoughts only for their owner and never mixes them into library results', () => {
    const now = Date.now();
    const add = (owner: string, id: string, body: string, deleted = false) => {
      db().run(
        "INSERT INTO personal_notes (id, owner_id, kind, body, created_at, updated_at, deleted_at) VALUES (?, ?, 'my_thought', ?, ?, ?, ?)",
        [id, owner, body, now, now, deleted ? now : null],
      );
      indexThought({ id, ownerId: owner, meetingId: null, title: null, body });
    };
    add(alice.id, 'thought-1', 'I think the gazelle proposal is underpriced');
    add(alice.id, 'thought-2', 'gazelle deleted idea', true);
    add(bob.id, 'thought-3', 'Bob also wonders about gazelle');
    expect(searchThoughts(alice.id, 'gazelle', 'approximate').hits.map((h) => h.noteId)).toEqual(['thought-1']);
    expect(searchThoughts(bob.id, 'gazelle', 'approximate').hits.map((h) => h.noteId)).toEqual(['thought-3']);
    expect(searchThoughts(alice.id, 'proposal is underpriced', 'exact').hits).toHaveLength(1);
    expect(searchThoughts(alice.id, 'underpriced proposal', 'exact').hits).toHaveLength(0);
    expect(hitsOf(searchLibrary(alice.id, { q: 'gazelle', mode: 'approximate' }))).toEqual([]);
  });
});

describe('[APP07-F047] Saved passages (anchor type saved_passage)', () => {
  it('saves, lists, searches and removes owner-only passages', () => {
    const m = makeMeeting(alice.id, { title: 'Passage meeting' });
    const p = savePassage(alice.id, { meetingId: m.id, tMs: 4200, text: 'The ibis rollout starts in May', label: 'Rollout date', query: 'rollout' });
    expect(p.href).toBe(`/meetings/${m.id}/transcript?t=4200`);
    const anchor = db().get<{ type: string; owner_id: string }>('SELECT type, owner_id FROM anchors WHERE id = ?', [p.id]);
    expect(anchor).toEqual({ type: 'saved_passage', owner_id: alice.id });
    expect(listPassages(alice.id, { meetingId: m.id }).map((x) => x.id)).toEqual([p.id]);
    expect(hitsOf(searchLibrary(alice.id, { q: 'ibis', mode: 'approximate', filters: { kinds: ['passages'] } }))[0].docKind).toBe('saved_passage');
    expect(() => savePassage(bob.id, { meetingId: m.id, tMs: 0, text: 'x' })).toThrow(/not found/i);
    expect(() => removePassage(bob.id, p.id)).toThrow(/not found/i);
    removePassage(alice.id, p.id);
    expect(hitsOf(searchLibrary(alice.id, { q: 'ibis', mode: 'approximate' }))).toEqual([]);
  });
});
