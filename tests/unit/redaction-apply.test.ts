import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { makeUser } from '../helpers/factories';
import { CARD, seedMeeting } from './lifecycle-fixture';
import { authoriseRedaction, computeImpact, getRedaction, runRedactionJob, type RedactionDraft } from '@/server/services/cs14-consent-privacy/redaction/service';
import { detectSensitive, ibanValid, luhnValid } from '@/server/services/cs14-consent-privacy/redaction/detect';
import { buildMatcher, mergeRanges, scrubStored, wordRangeFor } from '@/server/services/cs14-consent-privacy/redaction/scrub';
import { volumeFilter } from '@/server/services/cs14-consent-privacy/redaction/audio';
import { suggestSensitive } from '@/server/services/cs14-consent-privacy/redaction/suggest';
import { measureRmsDb } from '@/server/services/cs16-lifecycle/ffmpeg';
import { restoreVersion } from '@/server/services/cs02-core/versioning';
import { discardMeeting, restoreMeeting } from '@/server/services/cs16-lifecycle/deletion';
import { recordExport } from '@/server/services/cs16-lifecycle/export-service';
import { getSegments } from '@/server/services/cs02-core/segments';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { updateSettings } from '@/server/services/cs01-identity/settings';

const PASSWORD = 'test-password-123';
const owner = makeUser({ name: 'Owner' });

const draft = (): RedactionDraft => ({
  reason: 'financial',
  items: [{ segKey: 's0002', text: CARD, wholeSegment: false, startMs: 2450, endMs: 3250, source: 'manual' }],
});

function allText(meetingId: string) {
  const segs = db().all<{ text: string; words_json: string | null }>(
    `SELECT s.text, s.words_json FROM transcript_segments s JOIN artifact_versions v ON v.id = s.version_id JOIN artifacts a ON a.id = v.artifact_id WHERE a.meeting_id = ?`,
    [meetingId],
  );
  const versions = db().all<{ content_json: string }>('SELECT v.content_json FROM artifact_versions v JOIN artifacts a ON a.id = v.artifact_id WHERE a.meeting_id = ?', [meetingId]);
  const fts = db().all<{ body: string }>('SELECT body FROM search_index WHERE meeting_id = ? UNION ALL SELECT body FROM search_exact WHERE meeting_id = ?', [meetingId, meetingId]);
  return JSON.stringify([segs, versions, fts]);
}

describe('[APP05-F003.1] local sensitive-content pre-pass (no AI)', () => {
  it('detects Luhn-valid cards, valid IBANs, emails, phones and API-key-like strings', () => {
    expect(luhnValid('4111111111111111')).toBe(true);
    expect(luhnValid('4111111111111112')).toBe(false);
    expect(ibanValid('GB82 WEST 1234 5698 7654 32')).toBe(true);
    expect(ibanValid('GB00 WEST 1234 5698 7654 32')).toBe(false);
    const kinds = detectSensitive(
      `Card ${CARD}, IBAN GB82 WEST 1234 5698 7654 32, mail ada@example.com, call +44 20 7946 0958, key sk-ant-api03-abcdefghijklmnopqrstuv and password is hunter22`,
    ).map((d) => d.kind);
    expect(kinds).toEqual(expect.arrayContaining(['card_number', 'iban', 'email', 'phone', 'api_key', 'secret_assignment']));
    expect(detectSensitive('We met in 2024 and spent 4000 on 12 items.')).toEqual([]);
  });

  it('suggestions are unconfirmed, located in the audio by word timings, and switchable', async () => {
    const fx = seedMeeting(owner.id, { audio: false });
    const res = await suggestSensitive(owner.id, fx.meeting.id, { useAi: true });
    expect(res.enabled).toBe(true);
    const card = res.suggestions.find((s) => s.kind === 'card_number')!;
    expect(card).toMatchObject({ segKey: 's0002', confirmed: false, source: 'pattern', category: 'financial' });
    expect(card.startMs).toBeGreaterThanOrEqual(2300);
    expect(card.endMs).toBeLessThanOrEqual(3400);
    expect(res.ai.used).toBe(false); // no key configured → honest "not configured", never faked
    expect(res.ai.hint).toBeTruthy();
    updateSettings(owner.id, { sensitiveSuggestions: false });
    expect((await suggestSensitive(owner.id, fx.meeting.id, { useAi: false })).suggestions).toEqual([]);
    updateSettings(owner.id, { sensitiveSuggestions: true });
  });

  it('scrub helpers keep JSON valid, merge ranges and map phrases to word timings', () => {
    const m = buildMatcher([CARD]);
    const out = scrubStored(JSON.stringify({ a: `x ${CARD} y`, b: ['4111  1111 1111 1111'] }), m);
    expect(JSON.parse(out)).toEqual({ a: 'x [redacted] y', b: ['[redacted]'] });
    expect(mergeRanges([{ startMs: 100, endMs: 200 }, { startMs: 150, endMs: 400 }, { startMs: 900, endMs: 905 }])).toEqual([{ startMs: 100, endMs: 400 }]);
    expect(wordRangeFor([{ w: 'is', s: 0, e: 100 }, { w: '4111', s: 100, e: 200 }, { w: '1111.', s: 200, e: 300 }], '4111 1111', 0)).toEqual({ startMs: 100, endMs: 300 });
    expect(volumeFilter([{ startMs: 1000, endMs: 2500 }])).toBe("asetnsamples=n=32:p=0,volume=enable='between(t,0.995,2.505)':volume=0");
  });
});

describe('[APP05-F003] Review Impact covers every place, read-only', () => {
  it('reports all transcript versions, all audio files, notes, search, recipients and exports already made', () => {
    const fx = seedMeeting(owner.id);
    recordExport({ ownerId: owner.id, meetingId: fx.meeting.id, kind: 'transcript', formats: ['txt'], parts: ['transcript'], audience: 'me', bytes: 10 });
    const before = allText(fx.meeting.id);
    const impact = computeImpact(owner.id, fx.meeting.id, draft());
    const by = Object.fromEntries(impact.places.map((p) => [p.key, p]));
    expect(by.transcripts.count).toBe(2);
    expect(by.audio.count).toBe(2);
    expect(by.notes.count).toBe(1);
    expect(by.search.count).toBeGreaterThanOrEqual(1);
    expect(by.exports).toMatchObject({ count: 1, outcome: 'not_recalled' });
    expect(impact.preview[0]).toMatchObject({ segKey: 's0002', after: 'My card is [redacted] thanks.' });
    expect(allText(fx.meeting.id)).toBe(before); // nothing applied by reviewing (or closing)
  });
});

describe('[APP05-F003] authorise → immediate protection → redaction of ALL versions → Verified Redaction', () => {
  it('step-up: a wrong password changes nothing', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    const before = allText(fx.meeting.id);
    expect(() => authoriseRedaction(owner.id, fx.meeting.id, { ...draft(), password: 'wrong-password', acknowledged: true })).toThrow(/password is not correct/);
    expect(allText(fx.meeting.id)).toBe(before);
    expect(db().get('SELECT 1 FROM redactions WHERE meeting_id = ?', [fx.meeting.id])).toBeUndefined();
  });

  it('silences the audio range on every asset (originals included), removes text everywhere, verifies, and audits without content', async () => {
    const fx = seedMeeting(owner.id);
    expect(await measureRmsDb(fx.assets.originalPath!, 2.5, 0.6)).toBeGreaterThan(-30);
    const { redaction } = authoriseRedaction(owner.id, fx.meeting.id, { ...draft(), password: PASSWORD, acknowledged: true });
    expect(redaction.status).toBe('protected_cleanup_pending');
    // Immediate protection: text already gone before the job runs.
    expect(allText(fx.meeting.id)).not.toContain('4111');

    const res = await runRedactionJob(redaction.id);
    expect(res.result).toBe('verified_redaction');
    const view = getRedaction(owner.id, redaction.id);
    expect(view.verification).toMatchObject({ textRemaining: 0, audioFailed: 0, audioSilenced: 2 });

    // Audio: silent inside the range, tone intact outside, duration (timeline) preserved.
    for (const p of [fx.assets.originalPath!, fx.assets.canonicalPath!]) {
      expect(await measureRmsDb(p, 2.5, 0.7)).toBeLessThan(-60);
      expect(await measureRmsDb(p, 0.5, 1)).toBeGreaterThan(-30);
      expect(await measureRmsDb(p, 4.5, 1)).toBeGreaterThan(-30);
    }
    // Text: every version (original + edited + new redaction version), notes, FTS.
    const text = allText(fx.meeting.id);
    expect(text).not.toContain('4111');
    expect(getSegments(fx.transcript.v1).find((s) => s.segKey === 's0002')!.text).toBe('My card is [redacted] thanks.');
    expect(getSegments(fx.transcript.v1).find((s) => s.segKey === 's0002')!.flags?.redacted).toBe(true);
    const words = getSegments(fx.transcript.v2).find((s) => s.segKey === 's0002')!.words!;
    expect(words.map((w) => w.w)).toEqual(['My', 'card', 'is', '[redacted]', 'thanks.']);
    const m = getMeeting(fx.meeting.id)!;
    const newV = db().get<{ origin: string; id: string }>('SELECT id, origin FROM artifact_versions WHERE id = ?', [m.primary_transcript_version_id!])!;
    expect(newV.origin).toBe('redaction');

    // Privacy-safe audit: ranges/counts only, sealed targets erased.
    const audits = JSON.stringify(db().all("SELECT * FROM audit_log WHERE action LIKE 'redaction.%'"));
    expect(audits).toContain('redaction.authorised');
    expect(audits).not.toContain('4111');
    const row = JSON.stringify(db().all('SELECT * FROM redactions WHERE id = ?', [redaction.id]));
    expect(row).not.toContain('4111');
    expect(db().get<{ s: string | null }>('SELECT sealed_json AS s FROM redactions WHERE id = ?', [redaction.id])!.s).toBeNull();
    const transitions = db().all<{ to_state: string }>("SELECT to_state FROM state_transitions WHERE machine = 'redaction' AND entity_id = ? ORDER BY at, rowid", [redaction.id]).map((t) => t.to_state);
    expect(transitions).toEqual(['protected_cleanup_pending', 'redaction_in_progress', 'verified_redaction']);

    // Restored versions / restored meetings can't bring redacted passages back.
    restoreVersion(fx.transcript.artifactId, fx.transcript.v1, owner.id);
    discardMeeting(owner.id, fx.meeting.id);
    restoreMeeting(owner.id, fx.meeting.id);
    expect(allText(fx.meeting.id)).not.toContain('4111');
  }, 120_000);

  it('exports already made → External Copy Not Recalled', async () => {
    const fx = seedMeeting(owner.id, { audio: false });
    recordExport({ ownerId: owner.id, meetingId: fx.meeting.id, kind: 'document', formats: ['pdf'], parts: ['transcript'], audience: 'others', bytes: 10 });
    const { redaction } = authoriseRedaction(owner.id, fx.meeting.id, { ...draft(), password: PASSWORD, acknowledged: true });
    const res = await runRedactionJob(redaction.id);
    expect(res.result).toBe('external_copy_not_recalled');
  });

  it('whole-line selection removes the line in every version and from other stores (actions, anchors, thoughts)', async () => {
    const fx = seedMeeting(owner.id, { audio: false });
    db().run('UPDATE action_items SET detail = ? WHERE id = ?', ['Ask about budget = 40k', fx.actionId]);
    const { redaction } = authoriseRedaction(owner.id, fx.meeting.id, {
      reason: 'confidential_business',
      items: [{ segKey: 's0003', text: 'budget = 40k', wholeSegment: true, startMs: null, endMs: null, source: 'manual' }],
      password: PASSWORD,
      acknowledged: true,
    });
    await runRedactionJob(redaction.id);
    for (const v of [fx.transcript.v1, fx.transcript.v2]) expect(getSegments(v).find((s) => s.segKey === 's0003')!.text).toBe('[redacted]');
    expect(db().get<{ detail: string }>('SELECT detail FROM action_items WHERE id = ?', [fx.actionId])!.detail).toBe('Ask about [redacted]');
  });

  it('legal hold → Restricted by Retention Policy, nothing changed', () => {
    const fx = seedMeeting(owner.id, { audio: false });
    db().run('UPDATE meetings SET legal_hold = 1 WHERE id = ?', [fx.meeting.id]);
    const before = allText(fx.meeting.id);
    const res = authoriseRedaction(owner.id, fx.meeting.id, { ...draft(), password: PASSWORD, acknowledged: true });
    expect(res.restricted).toBe(true);
    expect(res.redaction.status).toBe('restricted_by_retention_policy');
    expect(allText(fx.meeting.id)).toBe(before);
  });

  it('meeting-derived voice examples of speakers heard in the range are removed', async () => {
    const fx = seedMeeting(owner.id, { audio: false });
    const profile = newId();
    db().run("INSERT INTO speaker_profiles (id, owner_id, display_name, consent_record_id, created_at, updated_at) VALUES (?, ?, 'P', 'c1', ?, ?)", [profile, owner.id, Date.now(), Date.now()]);
    db().run('INSERT INTO speaker_profile_examples (id, profile_id, meeting_id, speaker_id, verified, created_at) VALUES (?, ?, ?, ?, 1, ?)', [newId(), profile, fx.meeting.id, fx.speakers.contact, Date.now()]);
    db().run('INSERT INTO speaker_profile_examples (id, profile_id, meeting_id, speaker_id, verified, created_at) VALUES (?, ?, ?, ?, 1, ?)', [newId(), profile, fx.meeting.id, fx.speakers.you, Date.now()]);
    const { redaction } = authoriseRedaction(owner.id, fx.meeting.id, { ...draft(), password: PASSWORD, acknowledged: true });
    const res = await runRedactionJob(redaction.id);
    expect(res.verification?.voiceRemoved).toBe(1);
    expect(db().get<{ speaker_id: string }>('SELECT speaker_id FROM speaker_profile_examples WHERE profile_id = ?', [profile])!.speaker_id).toBe(fx.speakers.you);
  });
});
