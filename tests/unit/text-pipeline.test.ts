import { afterAll, describe, expect, it, vi } from 'vitest';

const calendar = vi.hoisted(() => ({ attendees: [] as { email: string; name?: string | null }[] }));
vi.mock('@/server/services/cs13-calendar/now', async (importOriginal) => {
  const mod = await importOriginal<typeof import('@/server/services/cs13-calendar/now')>();
  return {
    ...mod,
    eventForMeeting: (meetingId: string) =>
      calendar.attendees.length
        ? { id: `ev-${meetingId}`, title: 'Weekly', startsAt: 0, endsAt: 1, attendees: calendar.attendees, isOrganizer: true, provider: 'google' as const }
        : null,
  };
});

import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createVersion, ensureArtifact, findArtifact, getVersion, versionContent } from '@/server/services/cs02-core/versioning';
import { getSegments, insertSegments } from '@/server/services/cs02-core/segments';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { getJobHandler } from '@/server/jobs/registry';
import type { NotesContent, TranscriptContent } from '@/lib/contracts';
import { runPostTranscription, reprocessMeeting, undoRun, listRuns, runCorrections, previewAfterAi, applyAfterAi } from '@/server/services/cs09-text/processing';
import { createRule } from '@/server/services/cs09-text/rules';
import { applyCleanup, previewCleanup, setMeetingCleanupPrefs, meetingCleanupPrefs } from '@/server/services/cs09-text/cleanup';
import {
  addTerms,
  createCategory,
  getProviderVocabulary,
  listCategories,
  listLearnedWords,
  recordCorrection,
  reviewLearnedWord,
  seedVocabularyCategories,
  setCategoryEnabled,
  vocabularyIndicator,
  countTermUsage,
  activeTerms,
} from '@/server/services/cs09-text/vocabulary';
import { BUILTIN_CATEGORIES } from '@/server/services/cs09-text/categories-data';
import { __stopSandboxForTests } from '@/server/services/cs09-text/regex-sandbox';
import { cleanText, cleanSegments, cleanupNotice } from '@/lib/text/cleanup-rules';
import { smartParagraphs, splitSentences } from '@/lib/text/paragraphs';
import { adjustInsertion, smartInsert } from '@/lib/text/smart-spacing';
import '@/server/services/cs09-text/jobs';

afterAll(() => __stopSandboxForTests());

function makeTranscript(meetingId: string, ownerId: string, lines: string[]) {
  const art = ensureArtifact({ meetingId, ownerId, kind: 'transcript' });
  const v = createVersion<TranscriptContent>({
    artifactId: art.id,
    origin: 'engine',
    content: { engine: 'test', language: 'en', segmentCount: lines.length, durationMs: 1000 * lines.length, channels: [], kind: 'post' },
    createdBy: null,
    engine: 'test',
  });
  insertSegments(
    v.id,
    lines.map((text, i) => ({ segKey: `s${i}`, channelId: null, speakerId: null, startMs: i * 1000, endMs: i * 1000 + 900, text })),
  );
  return v;
}

const jobsFor = (meetingId: string) => db().all<{ kind: string; idempotency_key: string }>('SELECT kind, idempotency_key FROM jobs WHERE meeting_id = ?', [meetingId]);

describe('[APP01-F031] text.post_transcription always hands off to downstream processing', () => {
  it('nothing to change → hands off the input version unchanged', async () => {
    const u = makeUser();
    const m = makeMeeting(u.id);
    const v = makeTranscript(m.id, u.id, ['Everything is ready.', 'Great, thanks.']);
    const handler = getJobHandler('text.post_transcription')!;
    expect(handler).toBeTypeOf('function');
    const r = await runPostTranscription(m.id, v.id);
    expect(r).toMatchObject({ finalVersionId: v.id, replacementVersionId: null, cleanupVersionId: null, errorCode: null });
    expect(getMeeting(m.id)).toMatchObject({ primary_transcript_version_id: v.id, status: 'transcript_ready' });
    expect(jobsFor(m.id).map((j) => j.idempotency_key)).toEqual(expect.arrayContaining([`index:${v.id}`, `clues:${v.id}`]));
  });

  it('applies before-AI rules → new replacement version with lineage; originals preserved; history recorded', async () => {
    const u = makeUser();
    updateSettings(u.id, { cleanupMode: 'verbatim' });
    createRule(u.id, { name: 'K8s', mode: 'simple', variants: ['cooper netties'], replacement: 'Kubernetes' });
    createRule(u.id, { name: 'After only', mode: 'simple', variants: ['ready'], replacement: 'READY', stage: 'after_ai' });
    const m = makeMeeting(u.id);
    const v = makeTranscript(m.id, u.id, ['We moved to cooper netties.', 'All ready.']);
    const r = await runPostTranscription(m.id, v.id);
    expect(r.replacementVersionId).toBeTruthy();
    expect(r.finalVersionId).toBe(r.replacementVersionId);
    const out = getVersion(r.finalVersionId)!;
    expect(out.origin).toBe('replacement');
    expect(versionContent<TranscriptContent>(out)?.derivation).toMatchObject({ stage: 'before_ai', changes: 1 });
    expect(getSegments(out.id).map((s) => s.text)).toEqual(['We moved to Kubernetes.', 'All ready.']); // after-AI rule not applied here
    expect(getSegments(v.id)[0].text).toBe('We moved to cooper netties.');
    expect(db().get('SELECT 1 FROM lineage_edges WHERE from_id = ? AND to_id = ? AND relation = ?', [v.id, out.id, 'derived_from'])).toBeTruthy();
    expect(getMeeting(m.id)?.primary_transcript_version_id).toBe(out.id);
    const runs = listRuns(m.id, u.id);
    const run = runs.runs.find((x) => x.kind === 'replacement')!;
    expect(runCorrections(m.id, u.id, run.id)).toEqual([expect.objectContaining({ seg_key: 's0', before_text: 'cooper netties', after_text: 'Kubernetes' })]);
    // Idempotent re-run reuses the result and hands off again.
    expect((await runPostTranscription(m.id, v.id)).reused).toBe(true);
    // Undo restores the original text as a new version.
    const undo = undoRun(m.id, u.id, run.id);
    expect(getSegments(undo.versionId)[0].text).toBe('We moved to cooper netties.');
    expect(getMeeting(m.id)?.primary_transcript_version_id).toBe(undo.versionId);
    expect(() => undoRun(m.id, u.id, run.id)).toThrow(/already undone/);
  });

  it('a failing stage still hands off (never blocks the pipeline)', async () => {
    const u = makeUser();
    const m = makeMeeting(u.id);
    const r = await runPostTranscription(m.id, 'missing-version');
    expect(r.errorCode).toBe('transcript_missing');
    expect(getMeeting(m.id)?.status).toBe('transcript_ready');
    expect(db().get<{ status: string }>("SELECT status FROM text_runs WHERE meeting_id = ? AND kind = 'post_transcription'", [m.id])?.status).toBe('failed');
  });

  it('switching the before-AI stage off skips replacements but still cleans up and hands off', async () => {
    const u = makeUser();
    updateSettings(u.id, { replacementsBeforeAi: false });
    createRule(u.id, { name: 'K8s', mode: 'simple', variants: ['cooper netties'], replacement: 'Kubernetes' });
    const m = makeMeeting(u.id);
    const v = makeTranscript(m.id, u.id, ['um so we moved to cooper netties', 'Yes.']);
    const r = await runPostTranscription(m.id, v.id);
    expect(r.replacementVersionId).toBeNull();
    expect(r.cleanupVersionId).toBeTruthy(); // default clean-up mode is Standard
    expect(getSegments(r.finalVersionId)[0].text).toBe('So we moved to cooper netties.');
    expect(getMeeting(m.id)?.primary_transcript_version_id).toBe(r.finalVersionId);
  });

  it('reprocesses after rules change and can regenerate notes', async () => {
    const u = makeUser();
    const m = makeMeeting(u.id);
    const v = makeTranscript(m.id, u.id, ['Talk to acme.']);
    await runPostTranscription(m.id, v.id);
    createRule(u.id, { name: 'Acme', mode: 'simple', variants: ['acme'], replacement: 'ACME Ltd' });
    const r = await reprocessMeeting(m.id, u.id, { regenerateNotes: true });
    expect(r.changes).toBe(1);
    expect(getSegments(r.versionId!)[0].text).toBe('Talk to ACME Ltd.');
    expect(jobsFor(m.id).some((j) => j.kind === 'notes.generate' && j.idempotency_key === `notes:auto:${r.versionId}`)).toBe(true);
  });
});

describe('[APP01-F031] optional after-AI stage with preview and undo', () => {
  it('previews, applies as a draft notes version and undoes', async () => {
    const u = makeUser();
    createRule(u.id, { name: 'Brand', mode: 'simple', variants: ['nudge'], replacement: 'Nudge Notes', stage: 'after_ai' });
    const m = makeMeeting(u.id);
    const art = ensureArtifact({ meetingId: m.id, ownerId: u.id, kind: 'notes' });
    const notes: NotesContent = {
      templateId: null,
      templateVersionId: null,
      templateName: 'General',
      summary: 'We discussed nudge.',
      sections: [{ key: 'a', title: 'Actions', kind: 'actions', markdown: '- Ship nudge', items: [{ id: 'i1', kind: 'action', text: 'Ship nudge', evidence: [] }] }],
      sourceTranscriptVersionId: null,
      engine: 'test',
      generatedAt: 0,
    };
    const v1 = createVersion({ artifactId: art.id, origin: 'generate', content: notes, createdBy: null });
    const p = await previewAfterAi(m.id, u.id);
    expect(p.available && p.changes.map((c) => c.location)).toEqual(['summary', 'section:0', 'item:0:0']);
    await expect(applyAfterAi(m.id, u.id, v1.id)).rejects.toThrow(/switched off/);
    updateSettings(u.id, { replacementsAfterAi: true });
    const r = await applyAfterAi(m.id, u.id, v1.id);
    const v2 = getVersion(r.versionId!)!;
    expect(v2.is_draft).toBe(1);
    expect(versionContent<NotesContent>(v2)?.sections[0].items?.[0].text).toBe('Ship Nudge Notes');
    const undo = undoRun(m.id, u.id, r.runId!);
    expect(versionContent<NotesContent>(getVersion(undo.versionId))?.summary).toBe('We discussed nudge.');
  });
});

describe('[APP01-F034][APP01-F035] on-device clean-up never alters facts', () => {
  it('modes', () => {
    expect(cleanText('um I I think we should, uh, ship it', 'verbatim').text).toBe('um I I think we should, uh, ship it');
    expect(cleanText('um i i think we should, uh, ship it', 'standard', { endSentence: true }).text).toBe('I think we should, ship it.');
    expect(cleanText("so, you know, we're gonna ship it, like, tomorrow", 'professional', { endSentence: true }).text).toBe("We're going to ship it tomorrow.");
    expect(cleanText('the root cause is the cache', 'professional').text).toBe('The root cause is the cache'); // "cause" is a real word
    expect(cleanText('mhm, sounds good', 'standard').text).toBe('Mhm, sounds good'); // assent kept
    expect(cleanText('that that is the plan', 'standard').text).toBe('That that is the plan'); // grammatical doubling kept
    expect(cleanText('OK, we agree', 'professional').text).toBe('OK, we agree'); // agreement kept
  });
  it('reverts a segment if any figure, date or negation would change', () => {
    const r = cleanText('yeah no, the budget is 5,000', 'professional');
    expect(r.text).toContain('5,000');
    expect(cleanText('We will not ship before Friday', 'standard').text).toBe('We will not ship before Friday');
  });
  it('honest capability notice (no silent cloud fallback); tone is separate (OQ-22)', () => {
    expect(cleanupNotice('standard', 'neutral').message).toBeNull();
    expect(cleanupNotice('professional', 'neutral').needsModel).toEqual(['grammar', 'restructuring', 'terminology']);
    expect(cleanupNotice('standard', 'formal').message).toMatch(/never send this to the cloud/);
  });
  it('adds end punctuation only where a turn ends', () => {
    const out = cleanSegments(
      [
        { segKey: 'a', speakerId: 'x', text: 'so we were thinking' },
        { segKey: 'b', speakerId: 'x', text: 'about the roadmap' },
        { segKey: 'c', speakerId: 'y', text: 'sounds good' },
      ],
      'standard',
    );
    expect(out.segments.map((s) => s.text)).toEqual(['So we were thinking', 'About the roadmap.', 'Sounds good.']);
  });
  it('per-meeting override, preview and version with undo', () => {
    const u = makeUser();
    const m = makeMeeting(u.id);
    const v = makeTranscript(m.id, u.id, ['um hello there', 'Fine.']);
    expect(meetingCleanupPrefs(m.id, u.id)).toMatchObject({ mode: 'standard', overridden: false });
    setMeetingCleanupPrefs(m.id, u.id, { mode: 'professional' });
    expect(meetingCleanupPrefs(m.id, u.id)).toMatchObject({ mode: 'professional', overridden: true });
    const p = previewCleanup(m.id, u.id, 'standard', 'neutral');
    expect(p.items).toEqual([expect.objectContaining({ before: 'um hello there', after: 'Hello there.' })]);
    const a = applyCleanup({ meetingId: m.id, ownerId: u.id, actorId: u.id, mode: 'standard', tone: 'neutral', fromVersionId: v.id });
    expect(getVersion(a.versionId!)?.origin).toBe('cleanup');
    expect(getSegments(v.id)[0].text).toBe('um hello there'); // original kept
    undoRun(m.id, u.id, a.runId!);
    expect(getSegments(findArtifact(m.id, 'transcript')!.current_version_id!)[0].text).toBe('um hello there');
  });
});

describe('[APP01-F036] smart paragraphs', () => {
  it('breaks at speaker changes and ~45 words / 4 sentences, never mid-sentence', () => {
    const s = (k: string, sp: string, text: string) => ({ segKey: k, speakerId: sp, startMs: 0, endMs: 1, text });
    const paras = smartParagraphs([
      s('1', 'a', 'One. Two. Three.'),
      s('2', 'a', 'Four. Five.'),
      s('3', 'b', 'Hello from Dr. Smith at 3.5 p.m. today.'),
      s('4', 'b', `${'word '.repeat(30).trim()}. More ${'more '.repeat(19).trim()}.`),
    ]);
    expect(paras.map((p) => [p.speakerId, p.sentences])).toEqual([
      ['a', 4],
      ['a', 1],
      ['b', 2],
      ['b', 1],
    ]);
    expect(paras[2].text).toContain('Dr. Smith at 3.5 p.m. today.');
    expect(splitSentences('Mr. Brown arrived. He sat down! Did he? Yes. e.g. this stays.')).toEqual(['Mr. Brown arrived.', 'He sat down!', 'Did he?', 'Yes. e.g. this stays.']); // lower-case after a full stop continues the sentence
  });
});

describe('[APP01-F038] smart spacing', () => {
  it('inserts dictated text with correct spaces and capitals', () => {
    expect(smartInsert('', 'hello world').text).toBe('Hello world');
    expect(smartInsert('Notes so far.', 'next point').text).toBe('Notes so far. Next point');
    expect(smartInsert('We agreed', 'The plan').text).toBe('We agreed the plan');
    expect(smartInsert('Hello ', ', world').text).toBe('Hello, world');
    expect(smartInsert('Call (', 'Ana').text).toBe('Call (Ana');
    const mid = smartInsert('Ask about budget', 'and timing', 'Ask about'.length);
    expect(mid).toEqual({ text: 'Ask about and timing budget', cursor: 'Ask about and timing'.length });
    expect(adjustInsertion('Line one\n', 'second line', '')).toBe('Second line');
    expect(smartInsert('x', '   ').text).toBe('x');
  });
});

describe('[APP01-F011][APP01-F033] vocabulary categories with toggles', () => {
  it('seeds ~15 built-ins idempotently, five confirmed and the rest pending confirmation', () => {
    seedVocabularyCategories();
    seedVocabularyCategories();
    const u = makeUser();
    const cats = listCategories(u.id);
    const builtins = cats.filter((c) => c.builtin);
    expect(builtins).toHaveLength(BUILTIN_CATEGORIES.length);
    expect(builtins.length).toBeGreaterThanOrEqual(14);
    const named = builtins.filter((c) => !c.pendingConfirmation).map((c) => c.name);
    expect(named).toEqual(expect.arrayContaining(['Insurance', 'Information Technology', 'Financial Services', 'Legal', 'Medical']));
    expect(builtins.filter((c) => c.pendingConfirmation)).toHaveLength(10);
    expect(builtins.every((c) => !c.enabled)).toBe(true); // built-ins start off
    const id = createCategory(u.id, { name: 'My projects' });
    expect(listCategories(u.id).find((c) => c.id === id)?.enabled).toBe(true);
    expect(() => addTerms(u.id, builtins[0].id, ['x'])).toThrow(/Built-in/);
  });
});

describe('[APP01-F026][APP01-F027] provider vocabulary: attendees first, then most used, never dropped silently', () => {
  it('ranks and reports what did not fit', () => {
    const u = makeUser();
    const m = makeMeeting(u.id);
    const cat = createCategory(u.id, { name: 'Work' });
    const tooLong = 'An extremely long product name that is far too long to store at all';
    expect(addTerms(u.id, cat, ['Zephyr', 'Alpha', 'Kubernetes', tooLong]).rejected).toEqual([tooLong]); // reported, not silently dropped
    const sevenWords = 'Global Payments Platform Modernisation Programme Phase Two'; // fits storage, too many words for providers
    addTerms(u.id, cat, [sevenWords]);
    const it = listCategories(u.id).find((c) => c.name === 'Information Technology')!;
    setCategoryEnabled(u.id, it.id, true);
    countTermUsage(u.id, ['We use Kubernetes and kubernetes daily', 'Zephyr once']);
    calendar.attendees = [{ email: 'a@x.test', name: 'Priya Shah' }, { email: 'b@x.test' }, { email: 'c@x.test', name: 'Tom Lee' }];
    const v = getProviderVocabulary(u.id, m.id, 'deepgram', 4);
    expect(v.terms).toEqual(['Priya Shah', 'Tom Lee', 'Kubernetes', 'Zephyr']);
    expect(v.dropped).toContain('Alpha');
    expect(v.dropped).toContain(sevenWords);
    const total = activeTerms(u.id).length + 2;
    expect(v.terms.length + v.dropped.length).toBe(total); // nothing silently lost
    const ind = vocabularyIndicator(u.id, m.id);
    expect(ind.runs[0]).toMatchObject({ provider: 'deepgram', used: 4, limit: 4 });
    expect(ind.runs[0].dropped.length).toBe(v.dropped.length);
    calendar.attendees = [];
    expect(getProviderVocabulary(u.id, null, 'assemblyai', 1000).dropped).toEqual([sevenWords]);
  });
});

describe('[APP01-F011][OQ-08] personal learning from corrections with approval', () => {
  it('learns distinctive words; approval follows learnedWordsApproval', () => {
    const u = makeUser();
    const m = makeMeeting(u.id);
    recordCorrection(u.id, m.id, 'we deploy on cooper netties tomorrow', 'we deploy on Kubernetes tomorrow');
    recordCorrection(u.id, m.id, 'the budget is 500', 'the budget is 600'); // figures are not vocabulary
    recordCorrection(u.id, m.id, 'the plan is good', 'The plan is good'); // capitalisation of a common word
    recordCorrection(u.id, m.id, 'push it to github', 'push it to GitHub'); // distinctive casing
    const words = listLearnedWords(u.id);
    expect(words.map((w) => [w.word, w.status, w.heardAs])).toEqual(
      expect.arrayContaining([
        ['Kubernetes', 'pending', 'cooper netties'],
        ['GitHub', 'pending', 'github'],
      ]),
    );
    expect(words).toHaveLength(2);
    expect(getProviderVocabulary(u.id, null, 'x', 100).terms).not.toContain('Kubernetes'); // pending words are not used
    reviewLearnedWord(u.id, words.find((w) => w.word === 'Kubernetes')!.id, 'approve');
    expect(getProviderVocabulary(u.id, null, 'x', 100).terms).toContain('Kubernetes');
    updateSettings(u.id, { learnedWordsApproval: 'automatic' });
    recordCorrection(u.id, m.id, 'talk to zee scaler', 'talk to Zscaler');
    expect(listLearnedWords(u.id, 'approved').map((w) => w.word)).toContain('Zscaler');
  });
});
