/**
 * PCM helpers for on-device transcription (isomorphic, pure). Whisper expects 16 kHz mono Float32.
 */
export const TARGET_RATE = 16_000;

export function int16ToFloat32(src: Int16Array): Float32Array {
  const out = new Float32Array(src.length);
  for (let i = 0; i < src.length; i++) out[i] = src[i] / 32768;
  return out;
}

export function float32ToInt16(src: Float32Array): Int16Array {
  const out = new Int16Array(src.length);
  for (let i = 0; i < src.length; i++) {
    const v = Math.max(-1, Math.min(1, src[i]));
    out[i] = v < 0 ? v * 32768 : v * 32767;
  }
  return out;
}

/** Linear-interpolation resampler (speech-band quality is plenty for ASR). */
export function resample(src: Float32Array, from: number, to = TARGET_RATE): Float32Array {
  if (from === to || !src.length) return src;
  const ratio = from / to;
  const n = Math.floor(src.length / ratio);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i * ratio;
    const i0 = Math.floor(x);
    const i1 = Math.min(src.length - 1, i0 + 1);
    const f = x - i0;
    out[i] = src[i0] * (1 - f) + src[i1] * f;
  }
  return out;
}

export function rms(src: Float32Array, from = 0, to = src.length): number {
  let s = 0;
  const n = Math.max(1, to - from);
  for (let i = from; i < to; i++) s += src[i] * src[i];
  return Math.sqrt(s / n);
}

/** Parse a 16-bit PCM WAV (the server's canonical slices) into Float32 mono at its own sample rate. */
export function parseWavPcm16(buf: ArrayBuffer): { sampleRate: number; samples: Float32Array } {
  const v = new DataView(buf);
  const tag = (o: number) => String.fromCharCode(v.getUint8(o), v.getUint8(o + 1), v.getUint8(o + 2), v.getUint8(o + 3));
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not_wav');
  let pos = 12;
  let rate = TARGET_RATE;
  let channels = 1;
  while (pos + 8 <= v.byteLength) {
    const id = tag(pos);
    const len = v.getUint32(pos + 4, true);
    if (id === 'fmt ') {
      channels = v.getUint16(pos + 10, true);
      rate = v.getUint32(pos + 12, true);
    } else if (id === 'data') {
      const start = pos + 8;
      const end = Math.min(v.byteLength, start + len);
      const frames = Math.floor((end - start) / (2 * channels));
      const out = new Float32Array(frames);
      for (let i = 0; i < frames; i++) {
        let sum = 0;
        for (let c = 0; c < channels; c++) sum += v.getInt16(start + (i * channels + c) * 2, true);
        out[i] = sum / channels / 32768;
      }
      return { sampleRate: rate, samples: out };
    }
    pos += 8 + len + (len % 2);
  }
  throw new Error('wav_no_data');
}

/**
 * Where to cut a live window (APP01-F006 "VAD-ish" 5–8 s windows): the quietest 30 ms frame between
 * `minSec` and `maxSec`, so words are not split. Returns a sample index, or null if no cut is due yet.
 */
export function findCut(buf: Float32Array, rate: number, opts: { minSec?: number; maxSec?: number; quiet?: number } = {}): number | null {
  const min = Math.floor((opts.minSec ?? 5) * rate);
  const max = Math.floor((opts.maxSec ?? 8) * rate);
  if (buf.length < min) return null;
  const frame = Math.floor(rate * 0.03);
  const quiet = opts.quiet ?? 0.01;
  // Early cut: the tail is already quiet (a natural pause after ≥ minSec of audio).
  if (buf.length < max) {
    const tail = rms(buf, Math.max(0, buf.length - frame * 10), buf.length);
    return tail < quiet ? buf.length : null;
  }
  let best = max;
  let bestRms = Infinity;
  for (let i = min; i + frame <= max; i += frame) {
    const r = rms(buf, i, i + frame);
    if (r < bestRms) {
      bestRms = r;
      best = i + Math.floor(frame / 2);
    }
  }
  return best;
}
