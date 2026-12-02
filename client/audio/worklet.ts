'use client';

/**
 * AudioWorklet processor (served as a Blob URL — same-origin, works under COEP credentialless on
 * /record and /join). Converts the microphone stream at the context rate to 16 kHz mono PCM16 in
 * 100 ms frames with level statistics. Decimation uses a box (moving-average) filter as a simple
 * anti-alias low-pass, which is adequate for speech recognition.
 */
const PROCESSOR_SOURCE = `
class NudgeCaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / 16000;
    this.pos = 0;
    this.sum = 0;
    this.count = 0;
    this.frame = new Int16Array(1600);
    this.n = 0;
    this.peak = 0;
    this.sq = 0;
    this.allZero = true;
    this.capturing = false;
    this.port.onmessage = (e) => {
      const t = e.data && e.data.type;
      if (t === 'capture') {
        this.capturing = true;
        this.port.postMessage({ type: 'capturing', at: currentTime });
      } else if (t === 'hold') {
        this.flush();
        this.capturing = false;
        this.port.postMessage({ type: 'held', at: currentTime });
      } else if (t === 'flush') {
        this.flush();
        this.port.postMessage({ type: 'flushed', at: currentTime });
      }
    };
  }
  flush() {
    if (this.n === 0) return;
    const out = this.frame.slice(0, this.n);
    this.port.postMessage({ type: 'frame', pcm: out.buffer, peak: this.peak, rms: Math.sqrt(this.sq / this.n), allZero: this.allZero, at: currentTime }, [out.buffer]);
    this.n = 0; this.peak = 0; this.sq = 0; this.allZero = true;
  }
  push(v) {
    if (v > 1) v = 1; else if (v < -1) v = -1;
    const s = v < 0 ? Math.round(v * 32768) : Math.round(v * 32767);
    this.frame[this.n++] = s;
    const a = v < 0 ? -v : v;
    if (a > this.peak) this.peak = a;
    this.sq += v * v;
    if (s !== 0) this.allZero = false;
    if (this.n === 1600) {
      const out = this.frame;
      this.frame = new Int16Array(1600);
      this.port.postMessage({ type: 'frame', pcm: out.buffer, peak: this.peak, rms: Math.sqrt(this.sq / 1600), allZero: this.allZero, at: currentTime }, [out.buffer]);
      this.n = 0; this.peak = 0; this.sq = 0; this.allZero = true;
    }
  }
  process(inputs) {
    const input = inputs[0];
    const ch = input && input[0];
    if (!ch || !this.capturing) return true;
    for (let i = 0; i < ch.length; i++) {
      this.sum += ch[i];
      this.count++;
      this.pos += 1;
      if (this.pos >= this.ratio) {
        this.pos -= this.ratio;
        this.push(this.sum / this.count);
        this.sum = 0;
        this.count = 0;
      }
    }
    return true;
  }
}
registerProcessor('nudge-capture', NudgeCaptureProcessor);
`;

let url: string | null = null;

export function captureWorkletUrl() {
  if (!url) url = URL.createObjectURL(new Blob([PROCESSOR_SOURCE], { type: 'application/javascript' }));
  return url;
}

export interface WorkletFrame {
  type: 'frame';
  pcm: ArrayBuffer;
  peak: number;
  rms: number;
  allZero: boolean;
  at: number;
}
