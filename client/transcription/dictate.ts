'use client';

/**
 * INTERFACE (owned by CS-07): short-form dictation for My Thoughts (APP07-F024, fulfils CF-02).
 * Dictated audio is never stored with meeting audio. Returns null when unavailable.
 *
 * On-device only: microphone → Web Audio capture in memory → Whisper worker. Partial text is refreshed
 * every few seconds; long dictations are committed in ~25 s pieces at natural pauses. The audio buffer is
 * discarded on stop — nothing is uploaded or saved.
 */
import { getModelState, isNonSpeech, loadModel, onDeviceSupport, transcribePcm } from './whisper-client';
import { findCut, resample, rms, TARGET_RATE } from './pcm';

export interface Dictation {
  stop(): Promise<string>;
}

const MODEL = 'base.en';
const PARTIAL_EVERY_MS = 2500;

const WORKLET = `
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch && ch.length) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('nudge-dictation-tap', Tap);
`;

export async function startDictation(opts: { onPartial?: (text: string) => void; onStatus?: (s: string) => void }): Promise<Dictation | null> {
  if (!onDeviceSupport().ok || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    opts.onStatus?.('Dictation is not available in this browser.');
    return null;
  }
  if (getModelState(MODEL).status !== 'ready') opts.onStatus?.('Preparing on-device dictation…');
  const modelReady = loadModel(MODEL).catch(() => null);

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
  } catch {
    opts.onStatus?.('Microphone access was blocked. Allow it in your browser to dictate.');
    return null;
  }
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) {
    stream.getTracks().forEach((t) => t.stop());
    return null;
  }
  const ctx = new AC();
  const source = ctx.createMediaStreamSource(stream);
  const captured: Float32Array[] = [];
  let capturedLen = 0;
  const onFrame = (f: Float32Array) => {
    captured.push(f);
    capturedLen += f.length;
  };

  let node: AudioNode | null = null;
  let url: string | null = null;
  try {
    url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    await ctx.audioWorklet.addModule(url);
    const w = new AudioWorkletNode(ctx, 'nudge-dictation-tap');
    w.port.onmessage = (e: MessageEvent<Float32Array>) => onFrame(e.data);
    source.connect(w);
    node = w;
  } catch {
    // Fallback for browsers without AudioWorklet.
    const sp = ctx.createScriptProcessor(4096, 1, 1);
    sp.onaudioprocess = (e) => onFrame(e.inputBuffer.getChannelData(0).slice(0));
    source.connect(sp);
    sp.connect(ctx.destination);
    node = sp;
  }
  const silentSink = ctx.createGain();
  silentSink.gain.value = 0;
  node?.connect(silentSink).connect(ctx.destination);

  const committed: string[] = [];
  let pendingFrom = 0; // samples (at ctx rate) already committed
  let busy = false;
  let stopped = false;
  opts.onStatus?.('Listening…');

  const take = () => {
    const out = new Float32Array(capturedLen);
    let o = 0;
    for (const c of captured) {
      out.set(c, o);
      o += c.length;
    }
    captured.length = 0;
    captured.push(out);
    return out;
  };

  const text = async (pcm: Float32Array) => {
    if (pcm.length < TARGET_RATE * 0.3 || rms(pcm) < 0.004) return '';
    const r = await transcribePcm(MODEL, pcm, 0);
    return isNonSpeech(r.text) ? '' : r.text.trim();
  };

  const tick = async () => {
    if (busy || stopped || !(await modelReady)) return;
    busy = true;
    try {
      const all = take();
      let pending = resample(all.subarray(pendingFrom), ctx.sampleRate, TARGET_RATE);
      // Commit long stretches at a natural pause so each Whisper pass stays short.
      const cut = pending.length > TARGET_RATE * 25 ? findCut(pending, TARGET_RATE, { minSec: 18, maxSec: 25 }) : null;
      if (cut) {
        const t = await text(pending.slice(0, cut));
        if (t) committed.push(t);
        pendingFrom += Math.round((cut / TARGET_RATE) * ctx.sampleRate);
        pending = pending.slice(cut);
      }
      const partial = await text(pending);
      opts.onPartial?.([...committed, partial].filter(Boolean).join(' '));
    } catch {
      /* next tick retries */
    } finally {
      busy = false;
    }
  };
  const timer = setInterval(() => void tick(), PARTIAL_EVERY_MS);

  return {
    async stop() {
      stopped = true;
      clearInterval(timer);
      stream.getTracks().forEach((t) => t.stop());
      try {
        source.disconnect();
        node?.disconnect();
      } catch {
        /* ignore */
      }
      const all = take();
      await ctx.close().catch(() => undefined);
      if (url) URL.revokeObjectURL(url);
      while (busy) await new Promise((r) => setTimeout(r, 50));
      if (!(await modelReady)) {
        opts.onStatus?.('The on-device model could not start, so nothing was transcribed.');
        return committed.join(' ');
      }
      opts.onStatus?.('Finishing…');
      let finalText = '';
      try {
        finalText = await text(resample(all.subarray(pendingFrom), ctx.sampleRate, TARGET_RATE));
      } catch {
        opts.onStatus?.('The last part could not be transcribed.');
      }
      // Drop the audio buffer: dictated audio is never stored.
      captured.length = 0;
      capturedLen = 0;
      return [...committed, finalText].filter(Boolean).join(' ');
    },
  };
}
