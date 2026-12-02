/**
 * Multichannel merge (APP01-F020). Pure functions — no I/O.
 * - Each channel is transcribed independently with channel-local times.
 * - Times are mapped to meeting time with the channel offset (channels.global_start_ms, already aligned by CS-04).
 * - Results merge into one chronological transcript; channel ids are preserved on every segment.
 * - Speakers: provider diarization inside a channel when it holds several voices; otherwise one speaker
 *   per channel (speaker key `channel:<id>`).
 * - The same sentence heard by two microphones (e.g. laptop + phone in one room, R-05) is kept once:
 *   strongly overlapping, near-identical lines keep the more confident copy.
 */
export interface MergeWord {
  w: string;
  s: number;
  e: number;
  c?: number;
}

export interface ChannelSegmentIn {
  startMs: number;
  endMs: number;
  text: string;
  speaker?: string | null;
  words?: MergeWord[];
  confidence?: number | null;
  segKey?: string;
  flags?: { gap?: boolean; edited?: boolean };
}

export interface ChannelInput {
  channelId: string | null;
  /** Offset to meeting time: channels.global_start_ms (CS-04 already applied the clock offset). 0 when times are already global. */
  offsetMs: number;
  /** 'diarized' = speaker labels from the provider; 'per_channel' = one speaker for the channel; 'none' = no speaker. */
  speakerMode: 'diarized' | 'per_channel' | 'none';
  /** Namespace for provider speaker labels (engine family), keeps labels from different engines apart. */
  speakerNamespace: string;
  segments: ChannelSegmentIn[];
}

export interface MergedSegment {
  segKey: string;
  channelId: string | null;
  speakerKey: string | null;
  startMs: number;
  endMs: number;
  text: string;
  words?: MergeWord[];
  confidence?: number | null;
  flags?: { gap?: boolean; edited?: boolean };
}

export interface MergeResult {
  segments: MergedSegment[];
  /** Lines removed because another microphone captured the same speech. */
  duplicatesMerged: number;
}

export function speakerKeyFor(input: Pick<ChannelInput, 'channelId' | 'speakerMode' | 'speakerNamespace'>, providerSpeaker: string | null | undefined): string | null {
  if (input.speakerMode === 'diarized' && providerSpeaker != null && providerSpeaker !== '') {
    return `${input.speakerNamespace}:${input.channelId ?? 'main'}:${providerSpeaker}`;
  }
  if (input.speakerMode === 'per_channel' || (input.speakerMode === 'diarized' && input.channelId)) {
    return input.channelId ? `channel:${input.channelId}` : null;
  }
  return null;
}

const norm = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s']/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

function similarity(a: string, b: string) {
  const A = new Set(norm(a));
  const B = new Set(norm(b));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const x of A) if (B.has(x)) inter++;
  return inter / (A.size + B.size - inter);
}

function overlapRatio(a: { startMs: number; endMs: number }, b: { startMs: number; endMs: number }) {
  const inter = Math.max(0, Math.min(a.endMs, b.endMs) - Math.max(a.startMs, b.startMs));
  const shorter = Math.max(1, Math.min(a.endMs - a.startMs, b.endMs - b.startMs));
  return inter / shorter;
}

export function mergeChannels(inputs: ChannelInput[], opts: { keepKeys?: boolean; dedupe?: boolean } = {}): MergeResult {
  const all: (MergedSegment & { order: number })[] = [];
  inputs.forEach((ch, order) => {
    for (const s of ch.segments) {
      const text = s.text.trim();
      if (!text && !s.flags?.gap) continue;
      all.push({
        order,
        segKey: s.segKey ?? '',
        channelId: ch.channelId,
        speakerKey: s.flags?.gap ? null : speakerKeyFor(ch, s.speaker),
        startMs: Math.max(0, Math.round(s.startMs + ch.offsetMs)),
        endMs: Math.max(0, Math.round(Math.max(s.endMs, s.startMs) + ch.offsetMs)),
        text,
        words: s.words?.map((w) => ({ ...w, s: Math.round(w.s + ch.offsetMs), e: Math.round(w.e + ch.offsetMs) })),
        confidence: s.confidence ?? null,
        flags: s.flags,
      });
    }
  });
  all.sort((a, b) => a.startMs - b.startMs || a.order - b.order || a.endMs - b.endMs);

  let duplicatesMerged = 0;
  let kept = all;
  if (opts.dedupe !== false && inputs.length > 1) {
    const drop = new Set<number>();
    for (let i = 0; i < all.length; i++) {
      if (drop.has(i) || all[i].flags?.gap) continue;
      for (let j = i + 1; j < all.length && all[j].startMs < all[i].endMs; j++) {
        if (drop.has(j) || all[j].channelId === all[i].channelId || all[j].flags?.gap) continue;
        if (overlapRatio(all[i], all[j]) >= 0.6 && similarity(all[i].text, all[j].text) >= 0.8) {
          const ci = all[i].confidence ?? 0;
          const cj = all[j].confidence ?? 0;
          drop.add(cj > ci ? i : j);
          duplicatesMerged++;
          if (cj > ci) break;
        }
      }
    }
    kept = all.filter((_, i) => !drop.has(i));
  }

  const width = Math.max(4, String(kept.length).length);
  const segments = kept.map((s, i) => {
    const { order, ...rest } = s;
    void order;
    return { ...rest, segKey: opts.keepKeys && rest.segKey ? rest.segKey : `s${String(i + 1).padStart(width, '0')}` };
  });
  return { segments, duplicatesMerged };
}
