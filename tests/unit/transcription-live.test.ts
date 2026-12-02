import { afterEach, describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { storeKey } from '@/server/services/cs01-identity/vault';
import { ApiError } from '@/server/lib/http';
import { mintLiveToken, settleLiveSession } from '@/server/services/cs07-transcription/live';
import { wavHeader } from '@/server/services/cs06-media/wav';
import { findCut, parseWavPcm16, resample, rms } from '@/client/transcription/pcm';
import { createLiveTranscriber } from '@/client/transcription/live';
import { ENGINES, getEngine, engineLabel, isOnDevice } from '@/client/transcription/engines';
import { makeMeeting, makeUser } from '../helpers/factories';
import { jsonResponse, mockFetch } from './media-helpers';

let restore: (() => void) | null = null;
afterEach(() => {
  restore?.();
  restore = null;
});

const RATE = 16_000;
function signal(parts: { sec: number; amp: number }[]) {
  const n = parts.reduce((a, p) => a + p.sec * RATE, 0);
  const out = new Float32Array(n);
  let o = 0;
  for (const p of parts) for (let i = 0; i < p.sec * RATE; i++) out[o++] = Math.sin(i / 3) * p.amp;
  return out;
}

describe('[APP01-F006] on-device live windows (VAD-ish 5–8 s)', () => {
  it('waits for 5 s, cuts early at a natural pause, and otherwise at the quietest moment before 8 s', () => {
    expect(findCut(signal([{ sec: 4, amp: 0.3 }]), RATE)).toBeNull();
    // 5.5 s of speech then 0.4 s of quiet → cut at the end (early, natural pause).
    const early = signal([{ sec: 5.5, amp: 0.3 }, { sec: 0.4, amp: 0 }]);
    expect(findCut(early, RATE)).toBe(early.length);
    // Continuous speech with one dip at 6.5 s → cut inside the dip.
    const long = signal([{ sec: 6.4, amp: 0.3 }, { sec: 0.2, amp: 0.001 }, { sec: 2, amp: 0.3 }]);
    const at = findCut(long, RATE)!;
    expect(at / RATE).toBeGreaterThan(6.35);
    expect(at / RATE).toBeLessThan(6.65);
    expect(rms(long, at - 100, at + 100)).toBeLessThan(0.01);
  });

  it('decodes canonical WAV slices and resamples capture rates to 16 kHz', () => {
    const data = Buffer.alloc(RATE * 2);
    for (let i = 0; i < RATE; i++) data.writeInt16LE(i % 2 ? 16384 : -16384, i * 2);
    const buf = Buffer.concat([wavHeader(data.length, RATE), data]);
    const w = parseWavPcm16(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
    expect(w.sampleRate).toBe(RATE);
    expect(w.samples.length).toBe(RATE);
    expect(Math.abs(w.samples[0])).toBeCloseTo(0.5, 2);
    expect(resample(new Float32Array(48_000), 48_000).length).toBe(16_000);
  });

  it('returns null (with an explanation) when live transcription is unavailable for the engine', async () => {
    const messages: string[] = [];
    const t = await createLiveTranscriber({ engine: 'openai:whisper-1', meetingId: 'm', onSegment: () => undefined, onStatus: (s) => s.message && messages.push(s.message) });
    expect(t).toBeNull();
    expect(messages[0]).toMatch(/does not offer a live transcript/);
    // Outside a browser the on-device engine is unavailable, never faked.
    expect(await createLiveTranscriber({ engine: 'browser-whisper:tiny.en', meetingId: 'm', onSegment: () => undefined })).toBeNull();
  });
});

describe('[APP01-F001][APP01-F010] engine catalogue', () => {
  it('lists on-device and cloud engines with plain ratings, privacy level and English-only flags', () => {
    expect(ENGINES.filter((e) => e.privacy === 'on_device').map((e) => e.id)).toEqual(['browser-whisper:tiny.en', 'browser-whisper:base.en', 'browser-whisper:small.en']);
    expect(ENGINES.every((e) => e.accuracy >= 1 && e.accuracy <= 5 && e.speed >= 1 && e.speed <= 5)).toBe(true);
    expect(ENGINES.filter((e) => e.englishOnly).every((e) => e.privacy === 'on_device')).toBe(true);
    expect(ENGINES.every((e) => e.languages.includes('en'))).toBe(true);
    expect(getEngine('live:deepgram:nova-3')?.live).toBe(true);
    expect(engineLabel('live:browser-whisper:tiny.en')).toBe('Live · Whisper Tiny (English)');
    expect(isOnDevice('browser-whisper:small.en')).toBe(true);
    expect(ENGINES.find((e) => e.id === 'google-chirp:chirp_3')?.maxRequestMs).toBeLessThanOrEqual(60_000);
  });
});

describe('[APP01-F006][X-15] cloud live transcript: short-lived token, key never sent to the browser, settled once', () => {
  it('needs a configured key', async () => {
    const u = makeUser();
    const m = makeMeeting(u.id);
    const err = await mintLiveToken({ userId: u.id, meetingId: m.id, engine: 'deepgram:nova-3' }).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe('stt_not_configured');
  });

  it('grants a temporary token with the server-held key and settles actual seconds exactly once', async () => {
    const u = makeUser();
    storeKey(u.id, 'deepgram', 'dg-secret-key');
    const m = makeMeeting(u.id);
    const mk = mockFetch(() => jsonResponse({ access_token: 'eyJtemp', expires_in: 60 }));
    restore = mk.restore;
    const t = await mintLiveToken({ userId: u.id, meetingId: m.id, engine: 'deepgram:nova-3' });
    expect(t.accessToken).toBe('eyJtemp');
    expect(JSON.stringify(t)).not.toContain('dg-secret-key');
    expect(mk.calls[0].url).toBe('https://api.deepgram.com/v1/auth/grant');
    expect((mk.calls[0].init.headers as Record<string, string>).Authorization).toBe('Token dg-secret-key');
    expect(JSON.parse(String(mk.calls[0].init.body))).toEqual({ ttl_seconds: 60 });
    // Reconnect reuses the session.
    const t2 = await mintLiveToken({ userId: u.id, meetingId: m.id, engine: 'deepgram:nova-3', sessionId: t.sessionId });
    expect(t2.sessionId).toBe(t.sessionId);
    // The client claims an hour, but only a moment passed: usage is capped by wall-clock time.
    const s1 = settleLiveSession({ userId: u.id, sessionId: t.sessionId, audioSeconds: 3600 });
    expect(s1.audioSeconds).toBeLessThan(60);
    const s2 = settleLiveSession({ userId: u.id, sessionId: t.sessionId, audioSeconds: 10 });
    expect(s2.alreadySettled).toBe(true);
    const ledger = db().all("SELECT * FROM credit_ledger WHERE user_id = ? AND activity = 'live_transcription' AND kind = 'capture'", [u.id]);
    expect(ledger).toHaveLength(1);
  });

  it('refuses Local Only meetings', async () => {
    const u = makeUser();
    storeKey(u.id, 'deepgram', 'k');
    const m = makeMeeting(u.id);
    db().run('UPDATE meetings SET local_only = 1 WHERE id = ?', [m.id]);
    const err = await mintLiveToken({ userId: u.id, meetingId: m.id, engine: 'deepgram:nova-3' }).catch((e) => e);
    expect((err as ApiError).status).toBe(403);
  });
});
