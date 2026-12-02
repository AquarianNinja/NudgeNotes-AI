import 'server-only';
import { ProviderHttpError, providerFetch, sleep, wordsToSegments, type AdapterInput, type AdapterResult, type ProviderSegment, type SttAdapter } from './types';

/**
 * AssemblyAI (v2): POST /v2/upload (raw bytes) → POST /v2/transcript → poll GET /v2/transcript/{id}.
 * speaker_labels gives diarization; word/utterance times are in milliseconds; audio_duration in seconds.
 * keyterms_prompt carries dictionary hints (≤ 200 terms, ≤ 6 words each).
 */
export const ASSEMBLY_BASE = 'https://api.assemblyai.com/v2';

interface AaiWord {
  text: string;
  start: number;
  end: number;
  confidence?: number;
  speaker?: string | null;
}

export interface AaiTranscript {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'error';
  text?: string | null;
  error?: string | null;
  audio_duration?: number | null;
  words?: AaiWord[] | null;
  utterances?: { speaker: string; start: number; end: number; text: string; confidence?: number; words?: AaiWord[] }[] | null;
  speech_model?: string | null;
}

/** Pure mapping — exported for tests. */
export function mapAssemblyResponse(body: AaiTranscript, durationMs: number, model: string): AdapterResult {
  let segments: ProviderSegment[];
  if (body.utterances?.length) {
    segments = body.utterances
      .filter((u) => u.text?.trim())
      .map((u) => ({
        startMs: u.start,
        endMs: u.end,
        text: u.text.trim(),
        speaker: u.speaker ?? null,
        confidence: u.confidence ?? null,
        words: u.words?.map((w) => ({ w: w.text, s: w.start, e: w.end, c: w.confidence })),
      }));
  } else if (body.words?.length) {
    segments = wordsToSegments(body.words.map((w) => ({ w: w.text, s: w.start, e: w.end, c: w.confidence, speaker: w.speaker ?? null })));
  } else {
    const text = (body.text ?? '').trim();
    segments = text ? [{ startMs: 0, endMs: durationMs, text, confidence: null }] : [];
  }
  const seconds = typeof body.audio_duration === 'number' && body.audio_duration > 0 ? body.audio_duration : durationMs / 1000;
  return { segments, audioSeconds: seconds, model: body.speech_model ?? model };
}

export const assemblyTiming = { pollMs: 3000 };

export const assemblyAdapter: SttAdapter = {
  async transcribe(input: AdapterInput) {
    const auth = { authorization: input.ticket.apiKey };
    const { body, length, streamed } = input.audio.toBody();
    const up = await providerFetch('assemblyai', `${ASSEMBLY_BASE}/upload`, {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/octet-stream', ...(streamed ? { 'content-length': String(length) } : {}) },
      body,
      signal: input.signal,
      ...(streamed ? { duplex: 'half' as const } : {}),
    });
    const { upload_url } = (await up.json()) as { upload_url: string };
    const terms = input.vocabulary.filter((t) => t.trim().split(/\s+/).length <= 6).slice(0, 200);
    const create = await providerFetch('assemblyai', `${ASSEMBLY_BASE}/transcript`, {
      method: 'POST',
      headers: { ...auth, 'content-type': 'application/json' },
      body: JSON.stringify({
        audio_url: upload_url,
        language_code: input.language.slice(0, 2),
        punctuate: true,
        format_text: true,
        speaker_labels: input.diarize,
        ...(terms.length ? { keyterms_prompt: terms } : {}),
      }),
      signal: input.signal,
    });
    const created = (await create.json()) as AaiTranscript;
    const deadline = Date.now() + Math.max(15 * 60_000, input.audio.durationMs * 2);
    let cur = created;
    while (cur.status === 'queued' || cur.status === 'processing') {
      if (Date.now() > deadline) throw new ProviderHttpError('assemblyai', 0, 'timeout');
      await sleep(assemblyTiming.pollMs, input.signal);
      const r = await providerFetch('assemblyai', `${ASSEMBLY_BASE}/transcript/${encodeURIComponent(created.id)}`, { headers: auth, signal: input.signal });
      cur = (await r.json()) as AaiTranscript;
    }
    if (cur.status === 'error') throw new ProviderHttpError('assemblyai', 200, 'provider_failed');
    return mapAssemblyResponse(cur, input.audio.durationMs, input.model);
  },
};
