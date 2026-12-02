/**
 * On-device Whisper (CS-07; APP01-F001 on-device engines, APP01-F006 live, APP01-F012 prewarm).
 * Runs @huggingface/transformers 4.x in a Web Worker: WebGPU when available, otherwise WASM.
 * - ONNX Runtime WASM files are served from /ort/ (copied by scripts/copy-ort-wasm.mjs) — no third-party
 *   CDN for runtime code. Models (onnx-community/whisper-*.en) download once from the Hugging Face CDN
 *   and stay in the browser Cache API.
 * - Audio never leaves the device: the worker receives Float32 PCM (16 kHz mono) and returns text.
 */
import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers';

type Device = 'webgpu' | 'wasm';

export type WorkerIn =
  | { type: 'load'; model: string }
  | { type: 'transcribe'; id: number; model: string; audio: Float32Array; offsetMs: number };

export type WorkerOut =
  | { type: 'progress'; model: string; progress: number | null; status: string }
  | { type: 'ready'; model: string; device: Device }
  | { type: 'result'; id: number; text: string; chunks: { startMs: number; endMs: number; text: string }[] }
  | { type: 'error'; id?: number; model?: string; code: 'load_failed' | 'transcribe_failed' | 'unsupported'; message: string };

const scope = self as unknown as {
  postMessage(msg: WorkerOut): void;
  addEventListener(type: 'message', fn: (e: MessageEvent<WorkerIn>) => void): void;
  crossOriginIsolated?: boolean;
  location: Location;
  navigator: Navigator & { gpu?: { requestAdapter(): Promise<unknown | null> } };
};

const MODELS: Record<string, string> = {
  'tiny.en': 'onnx-community/whisper-tiny.en',
  'base.en': 'onnx-community/whisper-base.en',
  'small.en': 'onnx-community/whisper-small.en',
};

env.allowLocalModels = false;
env.useBrowserCache = true;
const wasm = env.backends.onnx.wasm;
if (wasm) {
  wasm.wasmPaths = new URL('/ort/', scope.location.origin).href;
  // Threads need cross-origin isolation (only /record and /join send COOP/COEP); otherwise single-threaded.
  wasm.numThreads = scope.crossOriginIsolated ? Math.max(1, Math.min(4, (scope.navigator.hardwareConcurrency || 2) - 1)) : 1;
}

const loaded = new Map<string, Promise<{ asr: AutomaticSpeechRecognitionPipeline; device: Device }>>();

async function hasWebGpu() {
  try {
    return !!(scope.navigator.gpu && (await scope.navigator.gpu.requestAdapter()));
  } catch {
    return false;
  }
}

function load(model: string) {
  const existing = loaded.get(model);
  if (existing) return existing;
  const repo = MODELS[model];
  if (!repo) return Promise.reject(new Error('unknown_model'));
  const files = new Map<string, number>();
  const progress_callback = (p: { status?: string; file?: string; progress?: number; loaded?: number; total?: number }) => {
    if (p.file && typeof p.progress === 'number') files.set(p.file, p.progress);
    const vals = [...files.values()];
    const overall = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length / 100 : null;
    scope.postMessage({ type: 'progress', model, progress: overall, status: p.status ?? 'progress' });
  };
  const attempt = async (): Promise<{ asr: AutomaticSpeechRecognitionPipeline; device: Device }> => {
    const tries: { device: Device; dtype?: unknown }[] = [];
    if (await hasWebGpu()) tries.push({ device: 'webgpu', dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' } });
    tries.push({ device: 'wasm', dtype: 'q8' }, { device: 'wasm' });
    let lastErr: unknown;
    for (const t of tries) {
      try {
        const asr = (await pipeline('automatic-speech-recognition', repo, {
          device: t.device,
          ...(t.dtype ? { dtype: t.dtype as never } : {}),
          progress_callback,
        })) as AutomaticSpeechRecognitionPipeline;
        return { asr, device: t.device };
      } catch (err) {
        lastErr = err;
      }
    }
    throw lastErr ?? new Error('load_failed');
  };
  const p = attempt();
  loaded.set(model, p);
  p.catch(() => loaded.delete(model));
  return p;
}

interface AsrChunk {
  timestamp: [number, number | null];
  text: string;
}

scope.addEventListener('message', async (e: MessageEvent<WorkerIn>) => {
  const msg = e.data;
  if (msg.type === 'load') {
    try {
      const { device } = await load(msg.model);
      scope.postMessage({ type: 'ready', model: msg.model, device });
    } catch {
      scope.postMessage({ type: 'error', model: msg.model, code: 'load_failed', message: 'The on-device model could not be loaded on this browser.' });
    }
    return;
  }
  if (msg.type === 'transcribe') {
    try {
      const { asr } = await load(msg.model);
      const durationMs = (msg.audio.length / 16_000) * 1000;
      // English-only (.en) models take no language/task options.
      const out = (await asr(msg.audio, { return_timestamps: true, chunk_length_s: 30, stride_length_s: 5 })) as { text: string; chunks?: AsrChunk[] };
      const chunks = (out.chunks ?? [])
        .map((c) => ({
          startMs: Math.round((c.timestamp[0] ?? 0) * 1000) + msg.offsetMs,
          endMs: Math.round((c.timestamp[1] ?? durationMs / 1000) * 1000) + msg.offsetMs,
          text: c.text.trim(),
        }))
        .filter((c) => c.text);
      scope.postMessage({ type: 'result', id: msg.id, text: (out.text ?? '').trim(), chunks });
    } catch {
      scope.postMessage({ type: 'error', id: msg.id, code: 'transcribe_failed', message: 'On-device transcription failed for this part of the audio.' });
    }
  }
});
