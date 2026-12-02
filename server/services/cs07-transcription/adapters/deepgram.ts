import 'server-only';
import { providerFetch, wordsToSegments, type AdapterInput, type AdapterResult, type ProviderSegment, type SttAdapter } from './types';

/**
 * Deepgram pre-recorded: POST /v1/listen?model=nova-3&diarize=true&utterances=true… with raw audio and
 * `Authorization: Token <key>`. Times are seconds. `keyterm` (nova-3 keyterm prompting) carries dictionary
 * hints. Multichannel responses (channels[] / utterances[].channel) are mapped with their channel index.
 * Live streaming uses short-lived tokens from /v1/auth/grant (see ../live.ts).
 */
export const DEEPGRAM_BASE = 'https://api.deepgram.com/v1';

interface DgWord {
  word: string;
  punctuated_word?: string;
  start: number;
  end: number;
  confidence?: number;
  speaker?: number;
}

export interface DgResponse {
  metadata?: { duration?: number; channels?: number; request_id?: string; models?: string[] };
  results?: {
    channels?: { alternatives?: { transcript?: string; confidence?: number; words?: DgWord[] }[] }[];
    utterances?: { start: number; end: number; confidence?: number; channel?: number; transcript: string; speaker?: number; words?: DgWord[] }[];
  };
}

export function deepgramListenUrl(opts: { model: string; language: string; diarize: boolean; multichannel?: boolean; keyterms: string[] }) {
  const q = new URLSearchParams({
    model: opts.model,
    language: opts.language.slice(0, 2),
    smart_format: 'true',
    punctuate: 'true',
    utterances: 'true',
    diarize: String(opts.diarize),
  });
  if (opts.multichannel) q.set('multichannel', 'true');
  for (const t of opts.keyterms.slice(0, 100)) q.append('keyterm', t);
  return `${DEEPGRAM_BASE}/listen?${q.toString()}`;
}

const ms = (s: number) => Math.round(s * 1000);
const wordText = (w: DgWord) => (w.punctuated_word ?? w.word).trim();

/** Pure mapping — exported for tests. */
export function mapDeepgramResponse(body: DgResponse, durationMs: number, model: string): AdapterResult {
  const seconds = typeof body.metadata?.duration === 'number' && body.metadata.duration > 0 ? body.metadata.duration : durationMs / 1000;
  const multi = (body.results?.channels?.length ?? 0) > 1;
  let segments: ProviderSegment[] = [];
  const utts = body.results?.utterances ?? [];
  if (utts.length) {
    segments = utts
      .filter((u) => u.transcript?.trim())
      .map((u) => ({
        startMs: ms(u.start),
        endMs: ms(u.end),
        text: u.transcript.trim(),
        speaker: typeof u.speaker === 'number' ? String(u.speaker) : null,
        channelIndex: multi ? (u.channel ?? 0) : null,
        confidence: u.confidence ?? null,
        words: u.words?.map((w) => ({ w: wordText(w), s: ms(w.start), e: ms(w.end), c: w.confidence })),
      }));
  } else {
    (body.results?.channels ?? []).forEach((ch, idx) => {
      const words = ch.alternatives?.[0]?.words ?? [];
      const segs = words.length
        ? wordsToSegments(words.map((w) => ({ w: wordText(w), s: ms(w.start), e: ms(w.end), c: w.confidence, speaker: typeof w.speaker === 'number' ? String(w.speaker) : null })))
        : (ch.alternatives?.[0]?.transcript ?? '').trim()
          ? [{ startMs: 0, endMs: durationMs, text: (ch.alternatives?.[0]?.transcript ?? '').trim(), confidence: ch.alternatives?.[0]?.confidence ?? null }]
          : [];
      for (const s of segs) segments.push({ ...s, channelIndex: multi ? idx : null });
    });
  }
  segments.sort((a, b) => a.startMs - b.startMs || (a.channelIndex ?? 0) - (b.channelIndex ?? 0));
  return { segments, audioSeconds: seconds, model };
}

export const deepgramAdapter: SttAdapter = {
  async transcribe(input: AdapterInput) {
    const { body, length, streamed } = input.audio.toBody();
    const res = await providerFetch('deepgram', deepgramListenUrl({ model: input.model, language: input.language, diarize: input.diarize, keyterms: input.vocabulary }), {
      method: 'POST',
      headers: { Authorization: `Token ${input.ticket.apiKey}`, 'Content-Type': 'audio/wav', ...(streamed ? { 'Content-Length': String(length) } : {}) },
      body,
      signal: input.signal,
      ...(streamed ? { duplex: 'half' as const } : {}),
    });
    return mapDeepgramResponse((await res.json()) as DgResponse, input.audio.durationMs, input.model);
  },
};
