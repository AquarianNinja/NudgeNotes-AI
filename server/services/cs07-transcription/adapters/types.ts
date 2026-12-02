import 'server-only';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import type { MeteringTicket } from '@/server/services/cs01-identity/metering';
import { readWavInfo, readWavSlice } from '@/server/services/cs06-media/wav';

/**
 * Speech-to-text adapter contract (CS-07). Adapters only run with a MeteringTicket (X-15): the key comes
 * from the ticket, never from callers. Times in results are relative to the audio handed in.
 */
export interface ProviderWord {
  w: string;
  s: number;
  e: number;
  c?: number;
}

export interface ProviderSegment {
  startMs: number;
  endMs: number;
  text: string;
  /** Provider speaker label inside this audio (diarization), e.g. "A" or "0". */
  speaker?: string | null;
  /** Provider channel index for multichannel responses. */
  channelIndex?: number | null;
  words?: ProviderWord[];
  confidence?: number | null;
}

export interface AdapterResult {
  segments: ProviderSegment[];
  /** Billable audio seconds reported by the provider (falls back to the audio length). */
  audioSeconds: number;
  model: string;
}

/** A time range of a canonical WAV file, loaded lazily so large channels can be streamed. */
export class AudioRef {
  constructor(
    public readonly path: string,
    public readonly startMs: number,
    public readonly endMs: number,
  ) {}
  readonly mime = 'audio/wav';
  get durationMs() {
    return Math.max(0, this.endMs - this.startMs);
  }
  /** True when the ref covers the whole file (stream it instead of slicing). */
  isWholeFile() {
    const info = readWavInfo(this.path);
    return this.startMs <= 0 && this.endMs >= info.durationMs - 5;
  }
  toBuffer(): Buffer {
    if (this.isWholeFile()) return fs.readFileSync(this.path);
    return readWavSlice(this.path, this.startMs, this.endMs);
  }
  /** Request body for large uploads: whole files stream from disk, slices are buffered. */
  toBody(): { body: BodyInit; length: number; streamed: boolean } {
    if (this.isWholeFile()) {
      const size = fs.statSync(this.path).size;
      if (size > 64 * 1024 * 1024) {
        const web = Readable.toWeb(fs.createReadStream(this.path)) as unknown as ReadableStream<Uint8Array>;
        return { body: web, length: size, streamed: true };
      }
    }
    const buf = this.toBuffer();
    return { body: new Uint8Array(buf), length: buf.length, streamed: false };
  }
}

export interface AdapterInput {
  ticket: MeteringTicket;
  model: string;
  audio: AudioRef;
  language: string;
  /** Dictionary hints already cut to the provider limit (APP01-F026/F027). */
  vocabulary: string[];
  diarize: boolean;
  signal?: AbortSignal;
}

export interface SttAdapter {
  transcribe(input: AdapterInput): Promise<AdapterResult>;
}

/** Provider HTTP failure. Never carries response bodies (they can echo audio content or keys). */
export class ProviderHttpError extends Error {
  constructor(
    public provider: string,
    public status: number,
    public kind: 'auth' | 'billing' | 'rate_limited' | 'server' | 'bad_request' | 'network' | 'timeout' | 'provider_failed',
    public retryAfterMs?: number,
  ) {
    super(`${provider}_${kind}`);
  }
}

export function classifyStatus(provider: string, status: number, retryAfter?: string | null): ProviderHttpError {
  const ra = retryAfter && Number.isFinite(Number(retryAfter)) ? Number(retryAfter) * 1000 : undefined;
  if (status === 401 || status === 403) return new ProviderHttpError(provider, status, 'auth');
  if (status === 402) return new ProviderHttpError(provider, status, 'billing');
  if (status === 429) return new ProviderHttpError(provider, status, 'rate_limited', ra ?? 60_000);
  if (status >= 500) return new ProviderHttpError(provider, status, 'server', ra);
  return new ProviderHttpError(provider, status, 'bad_request');
}

/** fetch with network errors classified (keys/bodies never surface in errors or logs). */
export async function providerFetch(provider: string, url: string, init: RequestInit & { duplex?: 'half' }): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(url, init);
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') throw err;
    throw new ProviderHttpError(provider, 0, 'network');
  }
  if (!res.ok) {
    // Drain the body so the socket is released; content is discarded.
    await res.text().catch(() => '');
    throw classifyStatus(provider, res.status, res.headers.get('retry-after'));
  }
  return res;
}

/** Group word timings into readable segments (sentence end or a pause ≥ gapMs, max ~30 s). */
export function wordsToSegments(words: (ProviderWord & { speaker?: string | null })[], opts: { gapMs?: number; maxMs?: number } = {}): ProviderSegment[] {
  const gap = opts.gapMs ?? 1200;
  const max = opts.maxMs ?? 30_000;
  const out: ProviderSegment[] = [];
  let cur: ProviderSegment | null = null;
  for (const w of words) {
    const speaker = w.speaker ?? null;
    const split =
      !cur ||
      (cur.speaker ?? null) !== speaker ||
      w.s - cur.endMs >= gap ||
      w.e - cur.startMs > max ||
      (/[.?!]$/.test(cur.text) && w.s - cur.endMs >= 300);
    if (split) {
      if (cur) out.push(cur);
      cur = { startMs: w.s, endMs: w.e, text: w.w, speaker, words: [{ w: w.w, s: w.s, e: w.e, c: w.c }] };
    } else if (cur) {
      cur.endMs = w.e;
      cur.text = `${cur.text} ${w.w}`;
      cur.words!.push({ w: w.w, s: w.s, e: w.e, c: w.c });
    }
  }
  if (cur) out.push(cur);
  for (const s of out) {
    const cs = (s.words ?? []).map((x) => x.c).filter((c): c is number => typeof c === 'number');
    s.confidence = cs.length ? cs.reduce((a, b) => a + b, 0) / cs.length : null;
  }
  return out;
}

export const sleep = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) return reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
    const t = setTimeout(resolve, ms);
    signal?.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(Object.assign(new Error('aborted'), { name: 'AbortError' }));
      },
      { once: true },
    );
  });
