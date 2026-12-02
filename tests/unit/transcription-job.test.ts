import { afterEach, describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { storeKey } from '@/server/services/cs01-identity/vault';
import { getSegments } from '@/server/services/cs02-core/segments';
import { getVersion } from '@/server/services/cs02-core/versioning';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { FatalJobError, WaitJobError } from '@/server/jobs/types';
import { runTranscriptionJob } from '@/server/services/cs07-transcription/run';
import { estimateMeeting } from '@/server/services/cs07-transcription/estimate';
import { approvePartial } from '@/server/services/cs06-media/imports';
import { googleAuth } from '@/server/services/cs07-transcription/adapters/google-chirp';
import { makeMeeting, makeUser } from '../helpers/factories';
import { addCanonicalChannel, jobCtx, jsonResponse, mockFetch } from './media-helpers';

let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
});

const dgBody = (text: string, speaker = 0) => ({
  metadata: { duration: 1.0 },
  results: { channels: [{ alternatives: [{ transcript: text }] }], utterances: [{ start: 0.1, end: 0.9, confidence: 0.9, channel: 0, transcript: text, speaker }] },
});

const captures = (userId: string) => db().all<{ amount: number; unit: string; idempotency_key: string }>("SELECT amount, unit, idempotency_key FROM credit_ledger WHERE user_id = ? AND kind = 'capture' AND activity = 'transcription'", [userId]);

describe('[X-15][APP01-F005] metering: missing key → honest "not configured" wait', () => {
  it('parks the job with stt_not_configured and a hint; no provider call, no charge', async () => {
    const u = makeUser();
    const m = makeMeeting(u.id);
    addCanonicalChannel(u.id, m.id, [{ tone: 300, sec: 1 }]);
    const calls = mockFetch(() => jsonResponse({}));
    restore = calls.restore;
    const err = await runTranscriptionJob(jobCtx('transcription.run', { meetingId: m.id, engine: 'deepgram:nova-3' }, u.id, m.id)).catch((e) => e);
    expect(err).toBeInstanceOf(WaitJobError);
    expect((err as WaitJobError).reason).toBe('stt_not_configured');
    expect((err as WaitJobError).hint).toMatch(/key/i);
    expect(calls.calls).toHaveLength(0);
    expect(captures(u.id)).toHaveLength(0);
    expect(estimateMeeting(u.id, m.id, 'deepgram:nova-3')).toMatchObject({ configured: false, local: false });
    expect(estimateMeeting(u.id, m.id, 'browser-whisper:base.en')).toMatchObject({ configured: true, local: true, amount: 0 });
  });
});

describe('[APP01-F008][APP01-F020] transcription.run with a BYOK key (mocked provider)', () => {
  it('transcribes each channel independently, merges by meeting time, stores a version and settles once', async () => {
    const u = makeUser();
    storeKey(u.id, 'deepgram', 'dg-test-key');
    const m = makeMeeting(u.id);
    const a = addCanonicalChannel(u.id, m.id, [{ tone: 300, sec: 1 }], { kind: 'participant', label: 'Ada laptop' });
    const b = addCanonicalChannel(u.id, m.id, [{ tone: 300, sec: 1 }], { kind: 'participant', label: 'Bo phone', globalStartMs: 400, clockOffsetMs: 100 });
    const m1 = mockFetch((_url, _init, n) => jsonResponse(dgBody(n === 1 ? 'From Ada' : 'From Bo')));
    restore = m1.restore;
    const ctx = jobCtx('transcription.run', { meetingId: m.id, engine: 'deepgram:nova-3' }, u.id, m.id);
    const res = (await runTranscriptionJob(ctx)) as { versionId: string; parts: number };
    expect(res.parts).toBe(2);
    expect(m1.calls).toHaveLength(2);
    const v = getVersion(res.versionId)!;
    expect(v).toMatchObject({ origin: 'engine', engine: 'deepgram:nova-3' });
    const segs = getSegments(v.id);
    expect(segs.map((s) => [s.channelId, s.startMs, s.text])).toEqual([
      [a.channel.id, 100, 'From Ada'],
      // 100 ms local + 400 global start. clock_offset_ms (100) is diagnostic only: CS-04 already used it to
      // place the samples on the meeting timeline, so adding it again would shift this device by the offset.
      [b.channel.id, 500, 'From Bo'],
    ]);
    // Personal channels (participant) → one speaker per channel.
    expect(new Set(segs.map((s) => s.speakerId)).size).toBe(2);
    expect(captures(u.id)).toHaveLength(2);
    expect(captures(u.id).every((c) => c.unit === 'audio_seconds')).toBe(true);
    expect(getMeeting(m.id)!.status).toBe('transcript_ready');

    // Re-leased / retried job: finished parts are reused — no provider call, no second charge.
    const again = (await runTranscriptionJob(jobCtx('transcription.run', ctx.payload, u.id, m.id, ctx.job.id))) as { versionId: string; reused?: boolean };
    expect(again).toMatchObject({ versionId: res.versionId, reused: true });
    expect(m1.calls).toHaveLength(2);
    expect(captures(u.id)).toHaveLength(2);
  });

  it('a rejected key waits for the user instead of failing silently', async () => {
    const u = makeUser();
    storeKey(u.id, 'deepgram', 'dg-bad');
    const m = makeMeeting(u.id);
    addCanonicalChannel(u.id, m.id, [{ tone: 300, sec: 1 }]);
    const mk = mockFetch(() => new Response('nope', { status: 401 }));
    restore = mk.restore;
    const err = await runTranscriptionJob(jobCtx('transcription.run', { meetingId: m.id, engine: 'deepgram:nova-3' }, u.id, m.id)).catch((e) => e);
    expect((err as WaitJobError).reason).toBe('stt_key_rejected');
    expect(captures(u.id)).toHaveLength(0);
  });

  it('Local Only meetings never go to cloud engines', async () => {
    const u = makeUser();
    storeKey(u.id, 'deepgram', 'k');
    const m = makeMeeting(u.id);
    db().run('UPDATE meetings SET local_only = 1 WHERE id = ?', [m.id]);
    addCanonicalChannel(u.id, m.id, [{ tone: 300, sec: 1 }]);
    const err = await runTranscriptionJob(jobCtx('transcription.run', { meetingId: m.id, engine: 'deepgram:nova-3' }, u.id, m.id)).catch((e) => e);
    expect(err).toBeInstanceOf(FatalJobError);
    expect((err as FatalJobError).code).toBe('local_only');
  });
});

describe('[APP02-F033] phased sections: partial transcript only with approval, gaps labelled', () => {
  it('waits for approval when a section fails, then stores the transcript with a labelled gap', { timeout: 60_000 }, async () => {
    const u = makeUser();
    storeKey(u.id, 'google_stt', JSON.stringify({ project_id: 'p1', client_email: 'svc@p1', private_key: 'k' }));
    const m = makeMeeting(u.id);
    // 130 s with natural pauses → Chirp (≤ 55 s per request) needs several sections.
    const pieces = [];
    for (let i = 0; i < 6; i++) pieces.push({ tone: 300 + i * 20, sec: 20 }, { silence: 1.5 });
    addCanonicalChannel(u.id, m.id, pieces);
    const orig = googleAuth.accessToken;
    googleAuth.accessToken = async () => 'tok';
    let n = 0;
    const mk = mockFetch(() => {
      n++;
      if (n === 2) return new Response('bad audio', { status: 400 });
      return jsonResponse({ results: [{ alternatives: [{ transcript: `Section ${n}`, words: [{ word: 'Section', startOffset: '0.5s', endOffset: '1s' }] }], resultEndOffset: '2s' }] });
    });
    restore = () => {
      mk.restore();
      googleAuth.accessToken = orig;
    };
    const ctx = jobCtx('transcription.run', { meetingId: m.id, engine: 'google-chirp:chirp_3' }, u.id, m.id);
    const err = await runTranscriptionJob(ctx).catch((e) => e);
    expect((err as WaitJobError).reason).toBe('partial_needs_approval');
    const parts = db().all<{ status: string; start_ms: number; end_ms: number }>('SELECT status, start_ms, end_ms FROM stt_parts WHERE run_id = ? ORDER BY part_idx', [ctx.job.id]);
    expect(parts.length).toBeGreaterThanOrEqual(3);
    for (const p of parts) expect(p.end_ms - p.start_ms).toBeLessThanOrEqual(55_000);
    expect(parts.filter((p) => p.status === 'failed')).toHaveLength(1);
    const chargedBefore = captures(u.id).length;
    expect(chargedBefore).toBe(parts.length - 1);

    approvePartial(m.id, u.id);
    const res = (await runTranscriptionJob(jobCtx('transcription.run', ctx.payload, u.id, m.id, ctx.job.id))) as { versionId: string; gaps: number };
    expect(res.gaps).toBe(1);
    const segs = getSegments(res.versionId);
    expect(segs.filter((s) => s.flags?.gap)).toHaveLength(1);
    expect(segs.filter((s) => !s.flags?.gap).length).toBe(parts.length - 1);
    // Approval does not re-run (or re-charge) sections that were already done.
    expect(captures(u.id)).toHaveLength(chargedBefore);
  });
});
