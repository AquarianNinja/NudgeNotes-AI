import { describe, expect, it } from 'vitest';
import {
  SAMPLE_RATE,
  WINDOW_SECONDS,
  buildTurns,
  clusterItems,
  itemsFromTurns,
  powersetToLocalTurns,
  voiceStats,
  type LocalTurn,
} from '@/components/speakers/diarize-core';

/** Synthetic "voice": harmonic series with a speaker-specific pitch and spectral tilt, plus a little noise. */
function voice(seconds: number, f0: number, formants: number[], seed: number) {
  const n = Math.floor(seconds * SAMPLE_RATE);
  const out = new Float32Array(n);
  let s = seed;
  const rand = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31) - 0.5;
  for (let h = 1; h * f0 < 3600; h++) {
    const f = h * f0;
    const gain = formants.reduce((g, fm) => g + Math.exp(-(((f - fm) / 250) ** 2)), 0.05) / h ** 0.3;
    for (let i = 0; i < n; i++) out[i] += gain * Math.sin((2 * Math.PI * f * i) / SAMPLE_RATE + h);
  }
  for (let i = 0; i < n; i++) out[i] = out[i] * 0.05 + rand() * 0.002;
  return out;
}

describe('[APP01-F018] on-device speaker engine core (in-memory, one meeting)', () => {
  it('maps pyannote powerset classes to local speakers; overlap stays with the current speaker', () => {
    const turns = powersetToLocalTurns(2, 20, [
      { id: 0, start: 0, end: 1, confidence: 0.9 },
      { id: 1, start: 1, end: 3, confidence: 0.8 },
      { id: 4, start: 3, end: 3.5, confidence: 0.6 }, // {1,2} overlap → stays with speaker 0
      { id: 2, start: 3.5, end: 6, confidence: 0.7 },
      { id: 3, start: 6, end: 9, confidence: 0.9 },
    ]);
    expect(turns.map((t) => [t.local, t.startS, t.endS, t.overlap])).toEqual([
      [0, 21, 23.5, true],
      [1, 23.5, 26, false],
      [2, 26, 29, false],
    ]);
  });

  it('computes 26 voice statistics and ignores near-silence', () => {
    const v = voiceStats(voice(2, 120, [500, 1500], 1), [[0, 2 * SAMPLE_RATE]]);
    expect(v?.length).toBe(26);
    expect(voiceStats(new Float32Array(SAMPLE_RATE * 2), [[0, SAMPLE_RATE * 2]])).toBeNull();
  });

  it('clusters the same voice across windows and never merges two speakers of one window', () => {
    const A = (sec: number, seed: number) => voice(sec, 115, [450, 1300, 2400], seed);
    const B = (sec: number, seed: number) => voice(sec, 230, [850, 2100, 3200], seed);
    const W = WINDOW_SECONDS;
    const audio = new Float32Array(4 * W * SAMPLE_RATE);
    const local: LocalTurn[] = [];
    const place = (sig: Float32Array, startS: number, window: number, l: number) => {
      audio.set(sig, Math.floor(startS * SAMPLE_RATE));
      local.push({ window, local: l, startS, endS: startS + sig.length / SAMPLE_RATE, confidence: 0.9, overlap: false });
    };
    place(A(5, 1), 0, 0, 0);
    place(B(5, 2), 5, 0, 1);
    place(B(9, 3), W, 1, 0);
    place(A(9, 4), 2 * W, 2, 0);
    place(B(4, 5), 3 * W, 3, 0); // local labels are arbitrary per window
    place(A(6, 6), 3 * W + 4, 3, 1);
    const items = itemsFromTurns(audio, local);
    const assignment = clusterItems(items, { numSpeakers: 2 });
    const a = ['0:0', '2:0', '3:1'].map((k) => assignment.get(k));
    const b = ['0:1', '1:0', '3:0'].map((k) => assignment.get(k));
    expect(new Set(a).size).toBe(1);
    expect(new Set(b).size).toBe(1);
    expect(a[0]).not.toBe(b[0]);
    expect(a[0]).toBe(0); // whoever spoke first is Speaker 1
    // Cannot-link: even when forced to one speaker, the two voices of window 0 stay apart.
    const forced = clusterItems(items, { numSpeakers: 1 });
    expect(forced.get('0:0')).not.toBe(forced.get('0:1'));
    const turns = buildTurns(local, assignment);
    expect(turns[0]).toMatchObject({ startMs: 0, endMs: 5000, speaker: '0' });
    expect(new Set(turns.map((t) => t.speaker))).toEqual(new Set(['0', '1']));
  });
});
