/**
 * On-device speaker detection worker (CS-08; APP01-F016 speaker identification, APP01-F018 local engine).
 * Runs @huggingface/transformers pyannote segmentation (onnx-community/pyannote-segmentation-3.0) on
 * 10 s windows, then clusters the local speakers of ONE meeting in memory (components/speakers/diarize-core).
 * - Audio never leaves the device; the worker returns only speaker turns (start, end, cluster key).
 * - Voice statistics used for clustering exist only in this worker's memory for this run: never
 *   posted, stored, cached or reused across meetings (persistent voice data = APP07-F012, flag-gated).
 * - ONNX Runtime WASM is served from /ort/; the model downloads once from the Hugging Face CDN and
 *   stays in the browser Cache API (same approach as the on-device Whisper worker).
 */
import { AutoModelForAudioFrameClassification, AutoProcessor, env } from '@huggingface/transformers';
import { SAMPLE_RATE, WINDOW_SECONDS, buildTurns, clusterItems, itemsFromTurns, powersetToLocalTurns, type LocalTurn, type OutTurn, type WindowSegment } from '@/components/speakers/diarize-core';

export const DIARIZATION_MODEL = 'onnx-community/pyannote-segmentation-3.0';

export type DiarizeIn = { type: 'run'; audio: Float32Array; numSpeakers?: number | null; threshold?: number } | { type: 'cancel' };

export type DiarizeOut =
  | { type: 'progress'; stage: 'loading_model' | 'segmenting' | 'clustering'; progress: number | null }
  | { type: 'result'; engine: string; turns: OutTurn[]; speakers: number; durationMs: number }
  | { type: 'error'; code: 'load_failed' | 'run_failed' | 'cancelled' | 'no_speech'; message: string };

const scope = self as unknown as {
  postMessage(msg: DiarizeOut): void;
  addEventListener(type: 'message', fn: (e: MessageEvent<DiarizeIn>) => void): void;
  crossOriginIsolated?: boolean;
  location: Location;
  navigator: Navigator;
};

env.allowLocalModels = false;
env.useBrowserCache = true;
const wasm = env.backends.onnx.wasm;
if (wasm) {
  wasm.wasmPaths = new URL('/ort/', scope.location.origin).href;
  wasm.numThreads = scope.crossOriginIsolated ? Math.max(1, Math.min(4, (scope.navigator.hardwareConcurrency || 2) - 1)) : 1;
}

type SegProcessor = ((audio: Float32Array) => Promise<Record<string, unknown>>) & {
  post_process_speaker_diarization(logits: unknown, numSamples: number): WindowSegment[][];
};
type SegModel = (inputs: Record<string, unknown>) => Promise<{ logits: unknown }>;

let loading: Promise<{ model: SegModel; processor: SegProcessor }> | null = null;
let cancelled = false;

function load() {
  if (loading) return loading;
  const files = new Map<string, number>();
  const progress_callback = (p: { file?: string; progress?: number }) => {
    if (p.file && typeof p.progress === 'number') files.set(p.file, p.progress);
    const vals = [...files.values()];
    scope.postMessage({ type: 'progress', stage: 'loading_model', progress: vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length / 100 : null });
  };
  loading = (async () => {
    const model = (await AutoModelForAudioFrameClassification.from_pretrained(DIARIZATION_MODEL, { device: 'wasm', progress_callback: progress_callback as never })) as unknown as SegModel;
    const processor = (await AutoProcessor.from_pretrained(DIARIZATION_MODEL, { progress_callback: progress_callback as never })) as unknown as SegProcessor;
    return { model, processor };
  })();
  loading.catch(() => {
    loading = null;
  });
  return loading;
}

async function run(msg: Extract<DiarizeIn, { type: 'run' }>) {
  cancelled = false;
  let parts: { model: SegModel; processor: SegProcessor };
  try {
    parts = await load();
  } catch {
    scope.postMessage({ type: 'error', code: 'load_failed', message: 'The speaker detection model could not be loaded. Check your connection and try again.' });
    return;
  }
  const { audio } = msg;
  const win = WINDOW_SECONDS * SAMPLE_RATE;
  const windows = Math.ceil(audio.length / win);
  const local: LocalTurn[] = [];
  try {
    for (let w = 0; w < windows; w++) {
      if (cancelled) {
        scope.postMessage({ type: 'error', code: 'cancelled', message: 'Speaker detection was cancelled.' });
        return;
      }
      const chunk = audio.slice(w * win, Math.min(audio.length, (w + 1) * win));
      if (chunk.length < SAMPLE_RATE / 2) break;
      const inputs = await parts.processor(chunk);
      const { logits } = await parts.model(inputs);
      const [segs] = parts.processor.post_process_speaker_diarization(logits, chunk.length);
      local.push(...powersetToLocalTurns(w, w * WINDOW_SECONDS, segs ?? []));
      scope.postMessage({ type: 'progress', stage: 'segmenting', progress: (w + 1) / windows });
    }
    if (!local.length) {
      scope.postMessage({ type: 'error', code: 'no_speech', message: 'No speech was detected in this recording.' });
      return;
    }
    scope.postMessage({ type: 'progress', stage: 'clustering', progress: null });
    const items = itemsFromTurns(audio, local);
    const assignment = clusterItems(items, { threshold: msg.threshold, numSpeakers: msg.numSpeakers ?? null });
    const turns = buildTurns(local, assignment);
    // Drop every in-memory voice statistic before answering: nothing outlives this run.
    items.length = 0;
    scope.postMessage({
      type: 'result',
      engine: 'pyannote-segmentation-3.0',
      turns,
      speakers: new Set(turns.map((t) => t.speaker)).size,
      durationMs: Math.round((audio.length / SAMPLE_RATE) * 1000),
    });
  } catch {
    scope.postMessage({ type: 'error', code: 'run_failed', message: 'Speaker detection failed on this device. You can still name and merge speakers by hand.' });
  }
}

scope.addEventListener('message', (e) => {
  const msg = e.data;
  if (msg.type === 'cancel') cancelled = true;
  else if (msg.type === 'run') void run(msg);
});
