import { describe, expect, it } from 'vitest';
import { mergeChannels, speakerKeyFor } from '@/server/services/cs07-transcription/merge';
import { planForLimit, planSections } from '@/server/services/cs06-media/sections';

describe('[APP01-F020] multichannel merge', () => {
  it('maps channel-local times to meeting time (global_start + clock offset), merges chronologically and keeps channel ids', () => {
    const res = mergeChannels([
      {
        channelId: 'chA',
        offsetMs: 0,
        speakerMode: 'per_channel',
        speakerNamespace: 'deepgram',
        segments: [
          { startMs: 0, endMs: 2000, text: 'Hello everyone' },
          { startMs: 5000, endMs: 6000, text: 'Agreed.' },
        ],
      },
      {
        channelId: 'chB',
        offsetMs: 1500, // channels.global_start_ms (already meeting time)
        speakerMode: 'per_channel',
        speakerNamespace: 'deepgram',
        segments: [{ startMs: 1000, endMs: 2000, text: 'Hi, thanks for joining', words: [{ w: 'Hi,', s: 1000, e: 1200 }] }],
      },
    ]);
    expect(res.segments.map((s) => [s.channelId, s.startMs, s.text])).toEqual([
      ['chA', 0, 'Hello everyone'],
      ['chB', 2500, 'Hi, thanks for joining'],
      ['chA', 5000, 'Agreed.'],
    ]);
    expect(res.segments[1].words?.[0]).toMatchObject({ s: 2500, e: 2700 });
    // One speaker per channel when there is no diarization.
    expect(res.segments.map((s) => s.speakerKey)).toEqual(['channel:chA', 'channel:chB', 'channel:chA']);
    expect(res.segments.map((s) => s.segKey)).toEqual(['s0001', 's0002', 's0003']);
  });

  it('uses provider diarization inside a channel that holds several voices', () => {
    const res = mergeChannels([
      {
        channelId: 'room',
        offsetMs: 0,
        speakerMode: 'diarized',
        speakerNamespace: 'assemblyai',
        segments: [
          { startMs: 0, endMs: 1000, text: 'One', speaker: 'A' },
          { startMs: 1000, endMs: 2000, text: 'Two', speaker: 'B' },
        ],
      },
    ]);
    expect(res.segments.map((s) => s.speakerKey)).toEqual(['assemblyai:room:A', 'assemblyai:room:B']);
    expect(speakerKeyFor({ channelId: null, speakerMode: 'none', speakerNamespace: 'x' }, 'A')).toBeNull();
  });

  it('keeps one copy of the same sentence heard by two microphones (R-05), preferring the more confident one', () => {
    const res = mergeChannels([
      { channelId: 'laptop', offsetMs: 0, speakerMode: 'per_channel', speakerNamespace: 'x', segments: [{ startMs: 1000, endMs: 4000, text: 'We ship the release on Friday', confidence: 0.6 }] },
      { channelId: 'phone', offsetMs: 0, speakerMode: 'per_channel', speakerNamespace: 'x', segments: [{ startMs: 1100, endMs: 4000, text: 'We ship the release on Friday.', confidence: 0.95 }] },
    ]);
    expect(res.duplicatesMerged).toBe(1);
    expect(res.segments).toHaveLength(1);
    expect(res.segments[0].channelId).toBe('phone');
  });

  it('keeps gap markers and drops empty lines', () => {
    const res = mergeChannels([
      { channelId: null, offsetMs: 0, speakerMode: 'none', speakerNamespace: 'x', segments: [{ startMs: 0, endMs: 10, text: '  ' }, { startMs: 100, endMs: 900, text: '[Gap]', flags: { gap: true } }] },
    ]);
    expect(res.segments).toHaveLength(1);
    expect(res.segments[0].flags?.gap).toBe(true);
    expect(res.segments[0].speakerKey).toBeNull();
  });
});

describe('[APP02-F033] section planning at natural pauses', () => {
  it('cuts in the middle of the pause nearest the target and never exceeds the max length', () => {
    const silences = [
      { startMs: 3_000, endMs: 3_600 },
      { startMs: 9_000, endMs: 10_000 },
      { startMs: 15_500, endMs: 16_500 },
    ];
    const plan = planSections(20_000, silences, { targetMs: 8_000, maxMs: 12_000, minMs: 2_000 });
    expect(plan[0]).toMatchObject({ startMs: 0, endMs: 9_500, cutReason: 'pause' });
    expect(plan[plan.length - 1].endMs).toBe(20_000);
    for (const s of plan) expect(s.endMs - s.startMs).toBeLessThanOrEqual(12_000);
    // Contiguous coverage — sections are processing units of ONE meeting.
    for (let i = 1; i < plan.length; i++) expect(plan[i].startMs).toBe(plan[i - 1].endMs);
  });

  it('forces a cut at the max length when no pause exists, and keeps short audio whole', () => {
    const plan = planSections(30_000, [], { targetMs: 8_000, maxMs: 10_000, minMs: 2_000 });
    expect(plan.map((p) => p.cutReason)).toEqual(['max_length', 'max_length', 'end']);
    expect(planForLimit(50_000, [], 55_000)).toEqual([{ idx: 0, startMs: 0, endMs: 50_000, cutReason: 'end' }]);
    expect(planForLimit(50_000, [], null)).toHaveLength(1);
  });
});
