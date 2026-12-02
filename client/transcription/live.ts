'use client';

/**
 * INTERFACE (owned by CS-07 transcription module): live transcription plug-in used by the recorder (CS-04).
 * The recorder pushes 16 kHz mono PCM frames; the transcriber emits provisional/final segments.
 * APP01-F006: the live transcript is kept as its own version when the recording stops.
 *
 * Engines:
 * - browser-whisper (on-device): audio is cut into 5–8 s windows at the quietest moment (VAD-ish), silent
 *   windows are skipped, each window is transcribed in the Whisper worker. Audio never leaves the device.
 * - deepgram (cloud): streams over Deepgram's websocket with a short-lived token minted by the server, so the
 *   user's key never reaches the browser. Usage is settled once on stop (X-15).
 * Importing this module on /record schedules the APP01-F012 model prewarm on idle.
 */
import { baseEngineId, getEngine } from './engines';
import { getModelState, isNonSpeech, loadModel, modelOf, onDeviceSupport, subscribeModels, transcribePcm } from './whisper-client';
import { findCut, float32ToInt16, int16ToFloat32, resample, rms, TARGET_RATE } from './pcm';
import { prewarmOnIdle } from './prewarm';

export interface LiveSegment {
  segKey: string;
  startMs: number;
  endMs: number;
  text: string;
  speakerKey?: string | null;
  final: boolean;
}

export interface LiveTranscriber {
  engine: string;
  /** PCM16 mono samples at `sampleRate` captured at recording time tMs (ms since meeting start). */
  pushPcm(samples: Int16Array, sampleRate: number, tMs: number): void;
  /** Flush and return all final segments. */
  stop(): Promise<LiveSegment[]>;
}

export interface LiveTranscriberOptions {
  engine: string;
  meetingId: string;
  onSegment: (s: LiveSegment) => void;
  onStatus?: (status: { state: 'loading' | 'ready' | 'error'; message?: string; progress?: number }) => void;
}

// ───────────────────────── On-device (Whisper) ─────────────────────────
class WhisperLive implements LiveTranscriber {
  readonly engine: string;
  private model: string;
  private chunks: Float32Array[] = [];
  private length = 0;
  private startMs: number | null = null;
  private expectedNextMs: number | null = null;
  private finals: LiveSegment[] = [];
  private queue: Promise<void> = Promise.resolve();
  private backlog = 0;
  private n = 0;
  private noiseFloor = 0.004;
  private stopped = false;
  private unsub: (() => void) | null = null;

  constructor(
    engineId: string,
    private opts: LiveTranscriberOptions,
  ) {
    this.engine = `live:${engineId}`;
    this.model = modelOf(engineId);
  }

  init() {
    const st = getModelState(this.model);
    if (st.status !== 'ready') {
      this.opts.onStatus?.({ state: 'loading', message: 'Preparing the on-device model…', progress: st.progress ?? undefined });
      this.unsub = subscribeModels((m, s) => {
        if (m === this.model && s.status === 'loading') this.opts.onStatus?.({ state: 'loading', message: 'Downloading the on-device model…', progress: s.progress ?? undefined });
      });
    }
    loadModel(this.model)
      .then(() => this.opts.onStatus?.({ state: 'ready' }))
      .catch(() => this.opts.onStatus?.({ state: 'error', message: 'The on-device model could not start in this browser. Recording continues; transcribe afterwards.' }))
      .finally(() => {
        this.unsub?.();
        this.unsub = null;
      });
  }

  pushPcm(samples: Int16Array, sampleRate: number, tMs: number) {
    if (this.stopped || !samples.length) return;
    const pcm = resample(int16ToFloat32(samples), sampleRate, TARGET_RATE);
    // A jump in capture time (pause/resume, dropped frames) closes the current window.
    if (this.expectedNextMs !== null && Math.abs(tMs - this.expectedNextMs) > 400) this.cut(this.length);
    if (this.startMs === null) this.startMs = tMs;
    this.chunks.push(pcm);
    this.length += pcm.length;
    this.expectedNextMs = tMs + (pcm.length / TARGET_RATE) * 1000;
    // Slow-adapting background level: drops quickly to quiet frames, creeps up slowly in speech.
    const r = rms(pcm);
    this.noiseFloor = r < this.noiseFloor ? this.noiseFloor * 0.9 + r * 0.1 : this.noiseFloor * 1.0005;
    this.noiseFloor = Math.max(0.001, Math.min(0.05, this.noiseFloor));
    const buf = this.buffer();
    const at = findCut(buf, TARGET_RATE, { minSec: 5, maxSec: 8, quiet: Math.max(0.008, this.noiseFloor * 2.5) });
    if (at !== null) this.cut(at);
  }

  private buffer(): Float32Array {
    if (this.chunks.length === 1) return this.chunks[0];
    const out = new Float32Array(this.length);
    let o = 0;
    for (const c of this.chunks) {
      out.set(c, o);
      o += c.length;
    }
    this.chunks = [out];
    return out;
  }

  private cut(at: number) {
    if (!this.length || this.startMs === null) return;
    const buf = this.buffer();
    const win = buf.slice(0, at);
    const rest = buf.slice(at);
    const winStart = this.startMs;
    this.chunks = rest.length ? [rest] : [];
    this.length = rest.length;
    this.startMs = rest.length ? winStart + (at / TARGET_RATE) * 1000 : null;
    if (!rest.length) this.expectedNextMs = null;
    // Skip silent windows (saves compute and avoids Whisper "hallucinating" text in silence).
    if (win.length < TARGET_RATE * 0.4 || rms(win) < Math.max(0.006, this.noiseFloor * 1.8)) return;
    this.backlog++;
    if (this.backlog > 6) this.opts.onStatus?.({ state: 'ready', message: 'The live transcript is catching up…' });
    this.queue = this.queue.then(async () => {
      try {
        const r = await transcribePcm(this.model, win, winStart);
        const winEnd = winStart + (win.length / TARGET_RATE) * 1000;
        const parts = r.chunks.length ? r.chunks : r.text ? [{ startMs: winStart, endMs: winEnd, text: r.text }] : [];
        for (const c of parts) {
          if (isNonSpeech(c.text)) continue;
          const seg: LiveSegment = { segKey: `l${String(++this.n).padStart(5, '0')}`, startMs: Math.round(c.startMs), endMs: Math.round(Math.min(winEnd, Math.max(c.endMs, c.startMs))), text: c.text, speakerKey: null, final: true };
          this.finals.push(seg);
          this.opts.onSegment(seg);
        }
      } catch {
        // A failed window is not fatal: the post-meeting transcript covers it.
      } finally {
        this.backlog--;
      }
    });
  }

  async stop() {
    if (!this.stopped) {
      this.stopped = true;
      this.cut(this.length);
    }
    await this.queue;
    this.unsub?.();
    return this.finals.slice();
  }
}

// ───────────────────────── Cloud (Deepgram streaming) ─────────────────────────
interface DgResults {
  type: 'Results';
  start: number;
  duration: number;
  is_final?: boolean;
  speech_final?: boolean;
  channel: { alternatives: { transcript: string; confidence?: number; words?: { word: string; punctuated_word?: string; start: number; end: number; speaker?: number }[] }[] };
}

class DeepgramLive implements LiveTranscriber {
  readonly engine: string;
  private ws: WebSocket | null = null;
  private sessionId: string | null = null;
  private keyterms: string[] = [];
  private url = 'wss://api.deepgram.com/v1/listen';
  private connStartMs: number | null = null;
  private pending: ArrayBuffer[] = [];
  private pendingBytes = 0;
  private totalSamples = 0;
  private finals: LiveSegment[] = [];
  private n = 0;
  private stopping = false;
  private retries = 0;
  private keepAlive: ReturnType<typeof setInterval> | null = null;
  private lastSend = 0;
  private closeWaiters: (() => void)[] = [];
  private settled = false;
  private onHide = () => void this.settle(true);

  constructor(
    private engineId: string,
    private model: string,
    private opts: LiveTranscriberOptions,
  ) {
    this.engine = `live:${engineId}`;
  }

  private async token(): Promise<string | null> {
    try {
      const res = await fetch('/api/transcription/live/token', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ meetingId: this.opts.meetingId, engine: this.engineId, sessionId: this.sessionId }),
      });
      const body = (await res.json().catch(() => ({}))) as { sessionId?: string; accessToken?: string; url?: string; keyterms?: string[]; error?: { message?: string } };
      if (!res.ok || !body.accessToken) {
        this.opts.onStatus?.({ state: 'error', message: body.error?.message ?? 'The cloud live transcript is not available.' });
        return null;
      }
      this.sessionId = body.sessionId ?? this.sessionId;
      this.keyterms = body.keyterms ?? [];
      if (body.url) this.url = body.url;
      return body.accessToken;
    } catch {
      this.opts.onStatus?.({ state: 'error', message: 'Could not reach the server for a live transcript. Recording continues.' });
      return null;
    }
  }

  async start(): Promise<boolean> {
    this.opts.onStatus?.({ state: 'loading', message: 'Connecting the cloud live transcript…' });
    const ok = await this.connect();
    if (ok) window.addEventListener('pagehide', this.onHide);
    return ok;
  }

  private async connect(): Promise<boolean> {
    const token = await this.token();
    if (!token) return false;
    const q = new URLSearchParams({
      model: this.model,
      language: 'en',
      encoding: 'linear16',
      sample_rate: String(TARGET_RATE),
      channels: '1',
      interim_results: 'true',
      punctuate: 'true',
      smart_format: 'true',
      diarize: 'true',
      endpointing: '300',
    });
    for (const k of this.keyterms.slice(0, 100)) q.append('keyterm', k);
    return new Promise((resolve) => {
      let opened = false;
      const ws = new WebSocket(`${this.url}?${q.toString()}`, ['bearer', token]);
      ws.binaryType = 'arraybuffer';
      this.ws = ws;
      this.connStartMs = null;
      ws.onopen = () => {
        opened = true;
        this.retries = 0;
        this.opts.onStatus?.({ state: 'ready' });
        for (const b of this.pending) ws.send(b);
        this.pending = [];
        this.pendingBytes = 0;
        this.keepAlive = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN && Date.now() - this.lastSend > 7000) ws.send(JSON.stringify({ type: 'KeepAlive' }));
        }, 4000);
        resolve(true);
      };
      ws.onmessage = (e) => this.onMessage(e.data);
      ws.onerror = () => {
        if (!opened) resolve(false);
      };
      ws.onclose = () => {
        if (this.keepAlive) clearInterval(this.keepAlive);
        this.keepAlive = null;
        this.closeWaiters.splice(0).forEach((f) => f());
        if (!opened) {
          this.opts.onStatus?.({ state: 'error', message: 'The cloud live transcript could not connect. Recording continues.' });
          resolve(false);
          return;
        }
        if (!this.stopping && this.retries < 5) {
          this.retries++;
          this.opts.onStatus?.({ state: 'loading', message: 'Reconnecting the live transcript…' });
          setTimeout(() => void this.connect(), Math.min(8000, 500 * 2 ** this.retries));
        }
      };
    });
  }

  private onMessage(data: unknown) {
    if (typeof data !== 'string') return;
    let msg: DgResults | { type?: string };
    try {
      msg = JSON.parse(data);
    } catch {
      return;
    }
    if (msg.type !== 'Results') return;
    const r = msg as DgResults;
    const alt = r.channel?.alternatives?.[0];
    const text = alt?.transcript?.trim();
    if (!text || this.connStartMs === null) return;
    const startMs = Math.round(this.connStartMs + r.start * 1000);
    const endMs = Math.round(startMs + r.duration * 1000);
    const counts = new Map<number, number>();
    for (const w of alt?.words ?? []) if (typeof w.speaker === 'number') counts.set(w.speaker, (counts.get(w.speaker) ?? 0) + 1);
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const speakerKey = top === undefined ? null : `deepgram:live:${top}`;
    const segKey = `d${String(this.n + 1).padStart(5, '0')}`;
    const seg: LiveSegment = { segKey, startMs, endMs, text, speakerKey, final: !!r.is_final };
    if (seg.final) {
      this.n++;
      this.finals.push(seg);
    }
    this.opts.onSegment(seg);
  }

  pushPcm(samples: Int16Array, sampleRate: number, tMs: number) {
    if (this.stopping || !samples.length) return;
    const pcm = sampleRate === TARGET_RATE ? samples : float32ToInt16(resample(int16ToFloat32(samples), sampleRate, TARGET_RATE));
    if (this.connStartMs === null) this.connStartMs = tMs;
    this.totalSamples += pcm.length;
    const buf = pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength) as ArrayBuffer;
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(buf);
      this.lastSend = Date.now();
    } else if (this.pendingBytes < TARGET_RATE * 2 * 30) {
      // Hold up to 30 s while (re)connecting; older audio is still covered by the post-meeting transcript.
      this.pending.push(buf);
      this.pendingBytes += buf.byteLength;
    }
  }

  private async settle(beacon = false) {
    if (this.settled || !this.sessionId) return;
    this.settled = true;
    window.removeEventListener('pagehide', this.onHide);
    try {
      await fetch('/api/transcription/live/settle', {
        method: 'POST',
        credentials: 'same-origin',
        keepalive: beacon,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: this.sessionId, audioSeconds: this.totalSamples / TARGET_RATE }),
      });
    } catch {
      /* the server caps usage by wall-clock time if this never arrives */
    }
  }

  async stop() {
    this.stopping = true;
    const ws = this.ws;
    if (ws && ws.readyState === WebSocket.OPEN) {
      await new Promise<void>((resolve) => {
        const t = setTimeout(resolve, 4000);
        this.closeWaiters.push(() => {
          clearTimeout(t);
          resolve();
        });
        try {
          ws.send(JSON.stringify({ type: 'Finalize' }));
          ws.send(JSON.stringify({ type: 'CloseStream' }));
        } catch {
          resolve();
        }
      });
    }
    try {
      ws?.close();
    } catch {
      /* already closed */
    }
    await this.settle();
    return this.finals.slice();
  }
}

/** Returns null when live transcription is unavailable for the chosen engine (UI explains why). */
export async function createLiveTranscriber(opts: LiveTranscriberOptions): Promise<LiveTranscriber | null> {
  const id = baseEngineId(opts.engine);
  const e = getEngine(id);
  if (!e || !e.live) {
    opts.onStatus?.({ state: 'error', message: 'This engine does not offer a live transcript. The recording will be transcribed afterwards.' });
    return null;
  }
  if (e.provider === 'browser-whisper') {
    const support = onDeviceSupport();
    if (!support.ok) {
      opts.onStatus?.({ state: 'error', message: support.reason });
      return null;
    }
    const t = new WhisperLive(e.id, opts);
    t.init();
    return t;
  }
  if (e.provider === 'deepgram') {
    if (typeof WebSocket === 'undefined') return null;
    const t = new DeepgramLive(e.id, e.model, opts);
    return (await t.start()) ? t : null;
  }
  return null;
}

// APP01-F012: the recorder imports this module, so the live model warms up while the user gets ready.
if (typeof window !== 'undefined') prewarmOnIdle();
