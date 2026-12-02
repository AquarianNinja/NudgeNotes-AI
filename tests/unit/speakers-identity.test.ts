import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/server/services/cs10-ai/gateway', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/server/services/cs10-ai/gateway')>();
  return { ...mod, generateStructured: vi.fn() };
});

import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createVersion, ensureArtifact, findArtifact, getVersion } from '@/server/services/cs02-core/versioning';
import { getSegments, insertSegments } from '@/server/services/cs02-core/segments';
import { ensureSpeaker, listSpeakers, speakerMap } from '@/server/services/cs02-core/speakers';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { setFlag } from '@/server/config/flags';
import { AiError, generateStructured } from '@/server/services/cs10-ai/gateway';
import { WaitJobError } from '@/server/jobs/types';
import { getJobHandler } from '@/server/jobs/registry';
import type { TranscriptContent } from '@/lib/contracts';
import { resolveIdentity, insertClaim, recomputeSpeaker, type ClaimLite } from '@/server/services/cs08-speakers/identity';
import { renameLine, renameSpeaker, revertSpeakerToAuto, labelHistory } from '@/server/services/cs08-speakers/rename';
import { mergeSpeakers, splitSpeaker, unmergeSpeaker } from '@/server/services/cs08-speakers/merge-split';
import { applyLocalDiarization, assignTurns } from '@/server/services/cs08-speakers/diarization';
import { enrolProfile, matchEmbedding, matchReturningSpeakers, addVerifiedExample, withdrawProfile, listProfiles } from '@/server/services/cs08-speakers/recognition';
import { buildClueTranscript, reviewSuggestion, runClueSuggestions, validateClues, type ClueOutput } from '@/server/services/cs08-speakers/clues';
import { identityReminder } from '@/server/services/cs08-speakers/warnings';
import { namingPlan } from '@/server/services/cs08-speakers/situations';
import { speakersOverview } from '@/server/services/cs08-speakers/overview';
import '@/server/services/cs08-speakers/jobs';

const owner = makeUser({ name: 'Owner' });

function makeTranscript(meetingId: string, lines: [string | null, string][]) {
  const art = ensureArtifact({ meetingId, ownerId: owner.id, kind: 'transcript' });
  const v = createVersion<TranscriptContent>({
    artifactId: art.id,
    origin: 'engine',
    content: { engine: 'test', language: 'en', segmentCount: lines.length, durationMs: lines.length * 2000, channels: [], kind: 'post' },
    createdBy: null,
    engine: 'test',
  });
  insertSegments(
    v.id,
    lines.map(([key, text], i) => ({
      segKey: `s${String(i).padStart(4, '0')}`,
      channelId: null,
      speakerId: key ? ensureSpeaker(meetingId, key).id : null,
      startMs: i * 2000,
      endMs: i * 2000 + 1800,
      text,
    })),
  );
  db().run('UPDATE meetings SET primary_transcript_version_id = ? WHERE id = ?', [v.id, meetingId]);
  return v;
}

const claim = (p: Partial<ClaimLite> & Pick<ClaimLite, 'source' | 'status'>): ClaimLite => ({
  id: Math.random().toString(36).slice(2),
  label: `${p.source}-${p.status}`,
  visibility: 'shared',
  confidence: 1,
  updatedAt: 1,
  ...p,
});

describe('[X-14][APP07-F004] identity resolution precedence', () => {
  const on = { recognitionEnabled: true };
  const off = { recognitionEnabled: false };
  const cases: { name: string; claims: ClaimLite[]; opts: { recognitionEnabled: boolean }; expect: string }[] = [
    { name: 'no claims → Speaker N', claims: [], opts: on, expect: 'Speaker 3' },
    { name: 'suggestions never resolve (never guess)', claims: [claim({ source: 'clue', status: 'suggested' }), claim({ source: 'contact', status: 'suggested' })], opts: on, expect: 'Speaker 3' },
    { name: 'manual beats recognition, window and clue', claims: [claim({ source: 'clue', status: 'auto_applied' }), claim({ source: 'meeting_window', status: 'auto_applied' }), claim({ source: 'recognition', status: 'auto_applied' }), claim({ source: 'manual', status: 'confirmed' })], opts: on, expect: 'manual-confirmed' },
    { name: 'recognition beats window and clue', claims: [claim({ source: 'clue', status: 'auto_applied' }), claim({ source: 'meeting_window', status: 'auto_applied' }), claim({ source: 'recognition', status: 'auto_applied' })], opts: on, expect: 'recognition-auto_applied' },
    { name: 'recognition ignored while flag off', claims: [claim({ source: 'meeting_window', status: 'auto_applied' }), claim({ source: 'recognition', status: 'auto_applied' })], opts: off, expect: 'meeting_window-auto_applied' },
    { name: 'meeting window beats high-confidence clue', claims: [claim({ source: 'clue', status: 'auto_applied', confidence: 0.99 }), claim({ source: 'meeting_window', status: 'auto_applied' })], opts: on, expect: 'meeting_window-auto_applied' },
    { name: 'low-confidence auto clue does not resolve', claims: [claim({ source: 'clue', status: 'auto_applied', confidence: 0.5 })], opts: on, expect: 'Speaker 3' },
    { name: 'ambiguous clue does not resolve', claims: [claim({ source: 'clue', status: 'auto_applied', confidence: 0.95, ambiguous: true })], opts: on, expect: 'Speaker 3' },
    { name: 'owner-confirmed clue ranks as manual', claims: [claim({ source: 'recognition', status: 'auto_applied' }), claim({ source: 'clue', status: 'confirmed', updatedAt: 5 })], opts: on, expect: 'clue-confirmed' },
    { name: 'rejected / superseded never resolve', claims: [claim({ source: 'manual', status: 'superseded' }), claim({ source: 'clue', status: 'rejected' })], opts: on, expect: 'Speaker 3' },
    { name: 'latest owner decision wins among confirmed', claims: [claim({ source: 'manual', status: 'confirmed', label: 'Old', updatedAt: 1 }), claim({ source: 'summary', status: 'confirmed', label: 'New', updatedAt: 9 })], opts: on, expect: 'New' },
  ];
  for (const c of cases) {
    it(c.name, () => {
      expect(resolveIdentity(c.claims, 'Speaker 3', c.opts).label).toBe(c.expect);
    });
  }
  it('contact names are always owner-only, and a contact can never be auto-applied', () => {
    const r = resolveIdentity([claim({ source: 'contact', status: 'confirmed', visibility: 'shared', label: 'Priya' })], 'Speaker 1', on);
    expect(r).toMatchObject({ label: 'Priya', visibility: 'owner_only', confirmed: true });
    expect(resolveIdentity([claim({ source: 'contact', status: 'auto_applied' })], 'Speaker 1', on).label).toBe('Speaker 1');
  });
});

describe('[APP01-F017][APP01-F017.1][APP01-F017.2] rename scopes, stable ids, history and audit', () => {
  it('"everywhere" changes the display label only — ids and action owners untouched', () => {
    const m = makeMeeting(owner.id);
    makeTranscript(m.id, [['A', 'Hello there.'], ['B', 'Hi.'], ['A', 'Shall we start?']]);
    const a = ensureSpeaker(m.id, 'A');
    db().run(
      "INSERT INTO action_items (id, owner_id, meeting_id, category, title, owner_speaker_id, status, created_at, updated_at) VALUES ('act-1', ?, ?, 'task', 'Send deck', ?, 'needs_review', 0, 0)",
      [owner.id, m.id, a.id],
    );
    renameSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, label: 'Priya Shah' });
    expect(speakerMap(m.id, 'owner').get(a.id)?.label).toBe('Priya Shah');
    expect(speakerMap(m.id, 'recipient').get(a.id)?.label).toBe('Priya Shah'); // manual names are shared
    expect(db().get<{ owner_speaker_id: string }>("SELECT owner_speaker_id FROM action_items WHERE id = 'act-1'")?.owner_speaker_id).toBe(a.id);
    const ev = db().all<{ scope: string; old_label: string; new_label: string }>('SELECT scope, old_label, new_label FROM speaker_label_events WHERE speaker_id = ?', [a.id]);
    expect(ev).toEqual([{ scope: 'everywhere', old_label: 'Speaker 1', new_label: 'Priya Shah' }]);
    const auditRows = db().all<{ action: string; data_json: string }>("SELECT action, data_json FROM audit_log WHERE target_id = ? AND action = 'speaker.rename'", [a.id]);
    expect(auditRows).toHaveLength(1);
    expect(auditRows[0].data_json).not.toContain('Priya'); // audit is ids/codes only
    expect(labelHistory(m.id, owner.id)[0]).toMatchObject({ newLabel: 'Priya Shah', scope: 'everywhere', byYou: true });
  });

  it('"this line only" creates a tracked edit version and leaves the original untouched', () => {
    const m = makeMeeting(owner.id);
    const v1 = makeTranscript(m.id, [['A', 'One.'], ['A', 'Two.'], ['B', 'Three.']]);
    const a = ensureSpeaker(m.id, 'A');
    const b = ensureSpeaker(m.id, 'B');
    renameSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: b.id, label: 'Tom' });
    const line = getSegments(v1.id)[1];
    const r = renameLine({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, segmentId: line.id, label: 'tom' });
    expect(r.speakerId).toBe(b.id); // existing speaker reused (case-insensitive)
    expect(r.createdSpeaker).toBe(false);
    const v2 = getVersion(r.versionId)!;
    expect(v2.origin).toBe('edit');
    expect(v2.parent_version_id).toBe(v1.id);
    expect(getSegments(v2.id).map((s) => s.speakerId)).toEqual([a.id, b.id, b.id]);
    expect(getSegments(v1.id).map((s) => s.speakerId)).toEqual([a.id, a.id, b.id]); // original preserved
    expect(db().get<{ scope: string }>("SELECT scope FROM speaker_label_events WHERE meeting_id = ? AND scope = 'line'", [m.id])?.scope).toBe('line');
    expect(db().get<{ primary_transcript_version_id: string }>('SELECT primary_transcript_version_id FROM meetings WHERE id = ?', [m.id])?.primary_transcript_version_id).toBe(v2.id);
    // A brand-new name creates a new stable speaker.
    const line0 = getSegments(v2.id)[0];
    const r2 = renameLine({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, segmentId: line0.id, label: 'Guest' });
    expect(r2.createdSpeaker).toBe(true);
    expect(speakerMap(m.id, 'owner').get(r2.speakerId)?.label).toBe('Guest');
    // A stale line id (from an older version) is refused.
    expect(() => renameLine({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, segmentId: line.id, label: 'X' })).toThrow(/latest transcript/);
  });

  it('revert returns to Speaker N and validates names', () => {
    const m = makeMeeting(owner.id);
    makeTranscript(m.id, [['A', 'Hi.']]);
    const a = ensureSpeaker(m.id, 'A');
    expect(() => renameSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, label: '   ' })).toThrow(/Enter a name/);
    renameSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, label: 'Ana' });
    revertSpeakerToAuto({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id });
    expect(listSpeakers(m.id)[0]).toMatchObject({ display_label: 'Speaker 1', label_source: 'auto' });
  });
});

describe('[APP07-F006] merge and split speakers as tracked edits', () => {
  it('merges a duplicate into a target and can undo it', () => {
    const m = makeMeeting(owner.id);
    const v1 = makeTranscript(m.id, [['A', 'One.'], ['B', 'Two.'], ['C', 'Three.'], ['B', 'Four.']]);
    const [a, b] = [ensureSpeaker(m.id, 'A'), ensureSpeaker(m.id, 'B')];
    renameSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, label: 'Priya' });
    const r = mergeSpeakers({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, sourceId: b.id, targetId: a.id });
    expect(db().get<{ merged_into: string }>('SELECT merged_into FROM speakers WHERE id = ?', [b.id])?.merged_into).toBe(a.id);
    expect(getSegments(r.versionId).filter((s) => s.speakerId === a.id)).toHaveLength(3);
    expect(speakerMap(m.id, 'owner').get(b.id)?.label).toBe('Priya'); // old references display as the target
    expect(getSegments(v1.id).filter((s) => s.speakerId === b.id)).toHaveLength(2); // original preserved
    const u = unmergeSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: b.id });
    expect(getSegments(u.versionId).filter((s) => s.speakerId === b.id).map((s) => s.text)).toEqual(['Two.', 'Four.']);
    expect(() => mergeSpeakers({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, sourceId: a.id, targetId: a.id })).toThrow(/two different/);
  });

  it('splits selected lines into a new speaker', () => {
    const m = makeMeeting(owner.id);
    const v1 = makeTranscript(m.id, [['A', 'One.'], ['A', 'Two.'], ['A', 'Three.']]);
    const a = ensureSpeaker(m.id, 'A');
    const segs = getSegments(v1.id);
    expect(() => splitSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, segmentIds: segs.map((s) => s.id) })).toThrow(/at least one line/);
    const r = splitSpeaker({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, speakerId: a.id, segmentIds: [segs[2].id], label: 'Visitor' });
    expect(getSegments(r.versionId).map((s) => s.speakerId)).toEqual([a.id, a.id, r.newSpeakerId]);
    expect(speakerMap(m.id, 'owner').get(r.newSpeakerId)?.label).toBe('Visitor');
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM audit_log WHERE action = 'speaker.split' AND target_id = ?", [a.id])?.n).toBe(1);
  });
});

describe('[APP01-F016][APP01-F018] local speaker engine turns → tracked version, no voice data stored', () => {
  it('assigns each line to the turn with the most overlap', () => {
    const map = assignTurns(
      [
        { segKey: 'a', startMs: 0, endMs: 1000 },
        { segKey: 'b', startMs: 1000, endMs: 3000 },
        { segKey: 'c', startMs: 9000, endMs: 9100 },
        { segKey: 'd', startMs: 30000, endMs: 31000 },
      ],
      [
        { startMs: 0, endMs: 1200, speaker: '0' },
        { startMs: 1200, endMs: 3000, speaker: '1' },
        { startMs: 9500, endMs: 10000, speaker: '0' },
      ],
    );
    expect(Object.fromEntries(map)).toEqual({ a: '0', b: '1', c: '0', d: null });
  });

  it('applies turns as stable speakers in a new version', () => {
    const m = makeMeeting(owner.id);
    const v1 = makeTranscript(m.id, [[null, 'Hi.'], [null, 'Hello.'], [null, 'Bye.']]);
    const r = applyLocalDiarization({
      meetingId: m.id,
      ownerId: owner.id,
      actorId: owner.id,
      transcriptVersionId: v1.id,
      turns: [
        { startMs: 0, endMs: 1900, speaker: '0' },
        { startMs: 2000, endMs: 3900, speaker: '1' },
        { startMs: 4000, endMs: 5900, speaker: '0' },
      ],
    });
    expect(r.speakers).toBe(2);
    const ids = getSegments(r.versionId).map((s) => s.speakerId);
    expect(ids[0]).toBe(ids[2]);
    expect(ids[0]).not.toBe(ids[1]);
    expect(listSpeakers(m.id).map((s) => s.display_label)).toEqual(['Speaker 1', 'Speaker 2']);
    const cols = db().all<{ name: string }>("SELECT name FROM pragma_table_info('diarization_runs')").map((c) => c.name);
    expect(cols.some((c) => /embed|vector|voice/.test(c))).toBe(false);
    expect(() => applyLocalDiarization({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, transcriptVersionId: v1.id, turns: [{ startMs: 0, endMs: 1, speaker: '0' }] })).toThrow(/changed/);
  });
});

describe('[APP07-F012][RG-02] cross-meeting recognition is blocked while the flag is off', () => {
  it('runs no matching and refuses enrolment when off', () => {
    setFlag('biometric_recognition', false);
    const m = makeMeeting(owner.id);
    makeTranscript(m.id, [['A', 'Hi.']]);
    const a = ensureSpeaker(m.id, 'A');
    const r = matchReturningSpeakers(owner.id, m.id, [{ speakerId: a.id, embedding: [1, 0, 0] }]);
    expect(r).toEqual({ ran: false, reason: 'flag_off', suggested: 0 });
    expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM speaker_name_claims WHERE source = 'recognition'")?.n).toBe(0);
    expect(() => enrolProfile(owner.id, { displayName: 'Priya', consentConfirmed: true })).toThrow(/not available yet/);
    expect(listProfiles(owner.id)).toEqual([]);
  });

  it('when enabled (test env only): consent required, calibrated suggestions only, withdrawal erases voice data', () => {
    setFlag('biometric_recognition', true);
    try {
      expect(() => enrolProfile(owner.id, { displayName: 'Priya', consentConfirmed: false })).toThrow(/consent/);
      const p = enrolProfile(owner.id, { displayName: 'Priya', consentConfirmed: true });
      expect(db().get<{ kind: string }>("SELECT kind FROM consent_records WHERE user_id = ? AND kind = 'biometric'", [owner.id])?.kind).toBe('biometric');
      const m = makeMeeting(owner.id);
      makeTranscript(m.id, [['A', 'Hi.'], ['B', 'Yo.']]);
      const [a, b] = [ensureSpeaker(m.id, 'A'), ensureSpeaker(m.id, 'B')];
      expect(() => addVerifiedExample(owner.id, p.id, { meetingId: m.id, speakerId: a.id, embedding: [1, 0, 0], verified: false })).toThrow(/verified/);
      addVerifiedExample(owner.id, p.id, { meetingId: m.id, speakerId: a.id, embedding: [1, 0, 0], verified: true });
      const raw = JSON.stringify(db().all('SELECT * FROM speaker_profile_versions'));
      expect(raw).not.toContain('[1,0,0]'); // encrypted at rest
      const r = matchReturningSpeakers(owner.id, m.id, [
        { speakerId: a.id, embedding: [0.99, 0.05, 0] },
        { speakerId: b.id, embedding: [0, 1, 0] }, // uncertain → stays unknown
      ]);
      expect(r).toMatchObject({ ran: true, suggested: 1 });
      expect(listSpeakers(m.id).map((s) => s.display_label)).toEqual(['Speaker 1', 'Speaker 2']); // suggestions only
      withdrawProfile(owner.id, p.id);
      expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM speaker_profile_versions WHERE profile_id = ?', [p.id])?.n).toBe(0);
      expect(db().get<{ n: number }>("SELECT COUNT(*) AS n FROM speaker_name_claims WHERE source = 'recognition'")?.n).toBe(0);
    } finally {
      setFlag('biometric_recognition', false);
    }
    expect(matchEmbedding([1, 0], [{ id: 'x', centroid: [1, 0] }, { id: 'y', centroid: [0.99, 0.01] }])).toBeNull(); // no clear margin
  });
});

describe('[APP07-F008] conversation clues: validated, suggestions only, honest waits', () => {
  function clueFixture() {
    const m = makeMeeting(owner.id);
    const v = makeTranscript(m.id, [
      ['A', "Hi everyone, I'm Priya from finance."],
      ['B', 'Thanks Priya. Tom here, I lead delivery.'],
      ['A', 'Great. Sam could not join today, so Tom, can you share the plan?'],
      ['B', 'Sure.'],
      ['C', 'Can everyone hear me?'],
    ]);
    const [a, b, c] = ['A', 'B', 'C'].map((k) => ensureSpeaker(m.id, k));
    return { m, v, a, b, c };
  }
  const ctxFor = (m: { id: string }, versionId: string) => {
    const speakers = listSpeakers(m.id);
    const byId = new Map(speakers.map((s) => [s.id, s]));
    const t = buildClueTranscript(getSegments(versionId), (id) => byId.get(id ?? '')?.auto_label ?? 'Unknown');
    return { lines: t.lines, speakerByAutoLabel: new Map(speakers.map((s) => [s.auto_label.toLowerCase(), s.id])), rootOf: (id: string | null) => id };
  };

  it('keeps verified names, rejects invented names and wrong references, separates mentioned people', () => {
    const { m, v, a, b } = clueFixture();
    const raw: ClueOutput = {
      speakers: [
        { speaker: 'Speaker 1', name: 'Priya', basis: 'self_introduction', confidence: 0.95, evidence: [{ line: 'L1', quote: "I'm Priya from finance" }] },
        { speaker: 'Speaker 2', name: 'Tom', basis: 'direct_address', confidence: 0.9, evidence: [{ line: 'L3', quote: 'Tom, can you share the plan' }] },
        { speaker: 'Speaker 3', name: 'Alexandra', basis: 'self_introduction', confidence: 0.9, evidence: [{ line: 'L5', quote: 'Can everyone hear me' }] }, // invented
      ],
      mentioned: [{ name: 'Sam', line: 'L3' }, { name: 'Priya', line: 'L2' }],
    };
    const r = validateClues(raw, ctxFor(m, v.id));
    expect(r.suggestions.map((s) => [s.speakerId, s.name])).toEqual([
      [a.id, 'Priya'],
      [b.id, 'Tom'],
    ]);
    expect(r.rejected).toBe(1);
    expect(r.mentioned).toEqual(['Sam']); // mentioned, not speaking
    // Wrong reference: a "self-introduction" quoted from someone else's line is rejected.
    const wrong = validateClues({ speakers: [{ speaker: 'Speaker 3', name: 'Priya', basis: 'self_introduction', confidence: 0.9, evidence: [{ line: 'L1', quote: "I'm Priya" }] }], mentioned: [] }, ctxFor(m, v.id));
    expect(wrong.suggestions).toEqual([]);
    // Missing intro: basis none / null name → nothing.
    expect(validateClues({ speakers: [{ speaker: 'Speaker 3', name: null, basis: 'none', confidence: 0, evidence: [] }], mentioned: [] }, ctxFor(m, v.id)).suggestions).toEqual([]);
    // Identical names for two speakers → ambiguous, capped confidence.
    const dup = validateClues(
      {
        speakers: [
          { speaker: 'Speaker 1', name: 'Tom', basis: 'reliable_context', confidence: 0.9, evidence: [{ line: 'L3', quote: 'so Tom, can you' }] },
          { speaker: 'Speaker 2', name: 'Tom', basis: 'self_introduction', confidence: 0.9, evidence: [{ line: 'L2', quote: 'Tom here' }] },
        ],
        mentioned: [],
      },
      ctxFor(m, v.id),
    );
    expect(dup.suggestions.every((s) => s.ambiguous && s.confidence <= 0.5)).toBe(true);
  });

  it('job stores suggestions only (auto-apply off by default) and review accepts/rejects them', async () => {
    const { m, v, a, b } = clueFixture();
    vi.mocked(generateStructured).mockResolvedValueOnce({
      data: {
        speakers: [
          { speaker: 'Speaker 1', name: 'Priya', basis: 'self_introduction', confidence: 0.97, evidence: [{ line: 'L1', quote: "I'm Priya" }] },
          { speaker: 'Speaker 2', name: 'Tom', basis: 'self_introduction', confidence: 0.92, evidence: [{ line: 'L2', quote: 'Tom here' }] },
        ],
        mentioned: [{ name: 'Sam', line: 'L3' }],
      },
      usage: { inputTokens: 10, outputTokens: 10 },
      model: 'test',
      removedLinks: 0,
    });
    const handler = getJobHandler('speakers.suggest')!;
    expect(handler).toBeTypeOf('function');
    const out = await runClueSuggestions({ meetingId: m.id, transcriptVersionId: v.id });
    expect(out).toMatchObject({ suggestions: 2, autoApplied: 0, mentioned: 1 });
    const call = vi.mocked(generateStructured).mock.calls.at(-1)![0];
    expect(call).toMatchObject({ activity: 'speaker_clues', effort: 'low' });
    expect(call.untrusted[0].source).toBe('transcript');
    expect(listSpeakers(m.id).map((s) => s.display_label)).toEqual(['Speaker 1', 'Speaker 2', 'Speaker 3']); // never applied silently
    const ov = speakersOverview(m.id, owner.id);
    expect(ov.suggestions).toHaveLength(2);
    expect(ov.suggestions[0].evidence[0].quote).toContain('Priya');
    const priya = ov.suggestions.find((s) => s.speakerId === a.id)!;
    const tom = ov.suggestions.find((s) => s.speakerId === b.id)!;
    reviewSuggestion({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, claimId: priya.id, decision: 'accept' });
    reviewSuggestion({ meetingId: m.id, ownerId: owner.id, actorId: owner.id, claimId: tom.id, decision: 'reject' });
    expect(speakerMap(m.id, 'owner').get(a.id)?.label).toBe('Priya');
    expect(speakerMap(m.id, 'owner').get(b.id)?.label).toBe('Speaker 2');
    expect(listSpeakers(m.id)[0].label_source).toBe('clue_confirmed');
    // Idempotent per transcript version.
    expect(await runClueSuggestions({ meetingId: m.id, transcriptVersionId: v.id })).toEqual({ skipped: 'already_done' });
  });

  it('auto-applies only high-confidence, unambiguous clues when the owner opts in (OQ-38 placeholder threshold)', async () => {
    updateSettings(owner.id, { speakerClueAutoApply: true });
    try {
      const { m, v, a, b } = clueFixture();
      vi.mocked(generateStructured).mockResolvedValueOnce({
        data: {
          speakers: [
            { speaker: 'Speaker 1', name: 'Priya', basis: 'self_introduction', confidence: 0.97, evidence: [{ line: 'L1', quote: "I'm Priya" }] },
            { speaker: 'Speaker 2', name: 'Tom', basis: 'self_introduction', confidence: 0.6, evidence: [{ line: 'L2', quote: 'Tom here' }] },
          ],
          mentioned: [],
        },
        usage: { inputTokens: 1, outputTokens: 1 },
        model: 'test',
        removedLinks: 0,
      });
      await runClueSuggestions({ meetingId: m.id, transcriptVersionId: v.id });
      expect(speakerMap(m.id, 'owner').get(a.id)?.label).toBe('Priya');
      expect(speakerMap(m.id, 'owner').get(b.id)?.label).toBe('Speaker 2');
    } finally {
      updateSettings(owner.id, { speakerClueAutoApply: false });
    }
  });

  it('waits honestly when AI is not configured, and respects the off switch', async () => {
    const { m, v } = clueFixture();
    // Real gateway, no key configured for this free user → WaitJobError.
    const real = await vi.importActual<typeof import('@/server/services/cs10-ai/gateway')>('@/server/services/cs10-ai/gateway');
    vi.mocked(generateStructured).mockImplementationOnce(real.generateStructured);
    await expect(runClueSuggestions({ meetingId: m.id, transcriptVersionId: v.id })).rejects.toBeInstanceOf(WaitJobError);
    vi.mocked(generateStructured).mockRejectedValueOnce(new AiError('needs_approval', 'Approve the estimate'));
    await expect(runClueSuggestions({ meetingId: m.id, transcriptVersionId: v.id })).rejects.toBeInstanceOf(WaitJobError);
    updateSettings(owner.id, { speakerClueSuggestions: false });
    expect(await runClueSuggestions({ meetingId: m.id, transcriptVersionId: v.id })).toEqual({ skipped: 'disabled' });
    updateSettings(owner.id, { speakerClueSuggestions: true });
  });
});

describe('[APP07-F011][APP07-F014] identity warning and web situation rules', () => {
  beforeEach(() => vi.mocked(generateStructured).mockReset());
  it('reminds before export/share while names are unconfirmed', () => {
    const m = makeMeeting(owner.id);
    makeTranscript(m.id, [['A', 'Hi.'], ['B', 'Hello.']]);
    const a = ensureSpeaker(m.id, 'A');
    expect(identityReminder(m.id)).toMatchObject({ show: true, unresolved: 2 });
    insertClaim({ meetingId: m.id, speakerId: a.id, source: 'clue', label: 'Ana', status: 'suggested', confidence: 0.7 });
    recomputeSpeaker(a.id);
    expect(identityReminder(m.id).pendingSuggestions).toBe(1);
    expect(identityReminder(m.id).message).toMatch(/can be wrong/);
  });
  it('browser in-person: Speaker N live, names after the meeting', () => {
    const plan = namingPlan('browser');
    expect(plan.situation).toBe('in_person_browser');
    expect(plan.liveLabel).toBe('speaker_n');
    expect(plan.after.join(' ')).toMatch(/clues/i);
    expect(plan.after.join(' ')).toMatch(/contacts/i);
    expect(namingPlan('browser', { onlineCall: true }).live).toEqual(['Speaker N']); // no window reading on the web
  });
});

describe('[APP01-F016] overview only lists speakers present in the current transcript', () => {
  it('hides speakers that no longer have lines', () => {
    const m = makeMeeting(owner.id);
    makeTranscript(m.id, [['A', 'Hi.']]);
    ensureSpeaker(m.id, 'ghost');
    const ov = speakersOverview(m.id, owner.id);
    expect(ov.speakers.map((s) => s.autoLabel)).toEqual(['Speaker 1']);
    expect(findArtifact(m.id, 'transcript')).toBeTruthy();
  });
});
