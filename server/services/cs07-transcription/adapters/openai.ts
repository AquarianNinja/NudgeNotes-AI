import 'server-only';
import { providerFetch, wordsToSegments, type AdapterInput, type AdapterResult, type ProviderSegment, type SttAdapter } from './types';

/**
 * OpenAI audio transcriptions (POST /v1/audio/transcriptions, multipart).
 * - whisper-1: response_format=verbose_json + timestamp_granularities[]=segment,word → timed segments.
 * - gpt-4o-transcribe: response_format=json only (no timestamps) → one segment per section; the job keeps
 *   sections short (≤ 30 s at natural pauses) so timestamps stay useful.
 * No diarization: one speaker per channel (documented in the catalogue).
 */
export const OPENAI_URL = 'https://api.openai.com/v1/audio/transcriptions';

interface VerboseJson {
  text: string;
  duration?: number;
  segments?: { start: number; end: number; text: string; avg_logprob?: number; no_speech_prob?: number }[];
  words?: { word: string; start: number; end: number }[];
  usage?: { type?: string; seconds?: number };
}

interface PlainJson {
  text: string;
  usage?: { type?: string; seconds?: number; input_tokens?: number; output_tokens?: number };
}

/** Pure mapping — exported for tests. */
export function mapOpenAiResponse(model: string, body: VerboseJson | PlainJson, durationMs: number): AdapterResult {
  const seconds = body.usage?.type === 'duration' && typeof body.usage.seconds === 'number' ? body.usage.seconds : durationMs / 1000;
  const text = (body.text ?? '').trim();
  if (model === 'whisper-1' && 'segments' in body && body.segments?.length) {
    const words = (body.words ?? []).map((w) => ({ w: w.word.trim(), s: Math.round(w.start * 1000), e: Math.round(w.end * 1000) }));
    const segments: ProviderSegment[] = body.segments
      .filter((s) => s.text.trim() && (s.no_speech_prob ?? 0) < 0.9)
      .map((s) => {
        const startMs = Math.round(s.start * 1000);
        const endMs = Math.round(s.end * 1000);
        const own = words.filter((w) => w.s >= startMs - 20 && w.s < endMs);
        return {
          startMs,
          endMs,
          text: s.text.trim(),
          words: own.length ? own : undefined,
          // avg_logprob → rough 0..1 confidence; null when absent (never invented).
          confidence: typeof s.avg_logprob === 'number' ? Math.max(0, Math.min(1, Math.exp(s.avg_logprob))) : null,
        };
      });
    return { segments, audioSeconds: seconds, model };
  }
  if (model === 'whisper-1' && 'words' in body && body.words?.length) {
    return { segments: wordsToSegments(body.words.map((w) => ({ w: w.word.trim(), s: Math.round(w.start * 1000), e: Math.round(w.end * 1000) }))), audioSeconds: seconds, model };
  }
  return { segments: text ? [{ startMs: 0, endMs: durationMs, text, confidence: null }] : [], audioSeconds: seconds, model };
}

/** Whisper-family prompts are short: a plain glossary sentence (limit enforced by the catalogue). */
export function vocabularyPrompt(terms: string[]) {
  if (!terms.length) return null;
  return `Glossary: ${terms.join(', ')}.`;
}

export const openAiAdapter: SttAdapter = {
  async transcribe(input: AdapterInput) {
    const form = new FormData();
    const buf = input.audio.toBuffer();
    form.append('file', new Blob([new Uint8Array(buf)], { type: 'audio/wav' }), 'audio.wav');
    form.append('model', input.model);
    form.append('language', input.language.slice(0, 2));
    if (input.model === 'whisper-1') {
      form.append('response_format', 'verbose_json');
      form.append('timestamp_granularities[]', 'segment');
      form.append('timestamp_granularities[]', 'word');
    } else {
      form.append('response_format', 'json');
    }
    const prompt = vocabularyPrompt(input.vocabulary);
    if (prompt) form.append('prompt', prompt);
    const res = await providerFetch('openai', OPENAI_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${input.ticket.apiKey}` },
      body: form,
      signal: input.signal,
    });
    const body = (await res.json()) as VerboseJson | PlainJson;
    return mapOpenAiResponse(input.model, body, input.audio.durationMs);
  },
};
