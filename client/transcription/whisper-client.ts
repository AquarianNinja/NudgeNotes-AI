'use client';

import type { WorkerIn, WorkerOut } from '@/client/workers/whisper.worker';
import { getEngine } from './engines';

/**
 * Main-thread wrapper around the Whisper worker (one worker per tab, shared by live captions, dictation,
 * on-device post-meeting transcription and prewarm). Requests are queued in the worker in order.
 */
export type ModelState = { status: 'idle' | 'loading' | 'ready' | 'error'; progress: number | null; device: 'webgpu' | 'wasm' | null; error: string | null };
export interface WhisperChunk {
  startMs: number;
  endMs: number;
  text: string;
}

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, { resolve: (r: { text: string; chunks: WhisperChunk[] }) => void; reject: (e: Error) => void }>();
const loadWaiters = new Map<string, { resolve: (d: 'webgpu' | 'wasm') => void; reject: (e: Error) => void }[]>();
const states = new Map<string, ModelState>();
const subscribers = new Set<(model: string, s: ModelState) => void>();

function setState(model: string, patch: Partial<ModelState>) {
  const prev = states.get(model) ?? { status: 'idle', progress: null, device: null, error: null };
  const next = { ...prev, ...patch };
  states.set(model, next);
  subscribers.forEach((fn) => fn(model, next));
}

export function onDeviceSupport(): { ok: true } | { ok: false; reason: string } {
  if (typeof window === 'undefined') return { ok: false, reason: 'Not in a browser.' };
  if (typeof Worker === 'undefined') return { ok: false, reason: 'This browser cannot run background workers.' };
  if (typeof WebAssembly === 'undefined') return { ok: false, reason: 'This browser does not support WebAssembly, which on-device transcription needs.' };
  return { ok: true };
}

function getWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(new URL('../workers/whisper.worker.ts', import.meta.url), { type: 'module' });
  worker.addEventListener('message', (e: MessageEvent<WorkerOut>) => {
    const m = e.data;
    if (m.type === 'progress') setState(m.model, { status: 'loading', progress: m.progress });
    else if (m.type === 'ready') {
      setState(m.model, { status: 'ready', progress: 1, device: m.device, error: null });
      loadWaiters.get(m.model)?.forEach((w) => w.resolve(m.device));
      loadWaiters.delete(m.model);
    } else if (m.type === 'result') {
      pending.get(m.id)?.resolve({ text: m.text, chunks: m.chunks });
      pending.delete(m.id);
    } else if (m.type === 'error') {
      if (m.id !== undefined) {
        pending.get(m.id)?.reject(new Error(m.message));
        pending.delete(m.id);
      } else if (m.model) {
        setState(m.model, { status: 'error', error: m.message });
        loadWaiters.get(m.model)?.forEach((w) => w.reject(new Error(m.message)));
        loadWaiters.delete(m.model);
      }
    }
  });
  worker.addEventListener('error', () => {
    for (const [, p] of pending) p.reject(new Error('The on-device engine stopped unexpectedly.'));
    pending.clear();
    for (const [model, ws] of loadWaiters) {
      setState(model, { status: 'error', error: 'The on-device engine stopped unexpectedly.' });
      ws.forEach((w) => w.reject(new Error('worker_crashed')));
    }
    loadWaiters.clear();
    worker = null;
  });
  return worker;
}

/** 'browser-whisper:base.en' → 'base.en' */
export function modelOf(engineId: string): string {
  const e = getEngine(engineId);
  return e?.provider === 'browser-whisper' ? e.model : 'base.en';
}

const IDLE: ModelState = Object.freeze({ status: 'idle', progress: null, device: null, error: null }) as ModelState;

/** Stable snapshot (same object until the state changes) — safe for useSyncExternalStore. */
export function getModelState(model: string): ModelState {
  return states.get(model) ?? IDLE;
}

export function subscribeModels(fn: (model: string, s: ModelState) => void) {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
}

export function loadModel(model: string): Promise<'webgpu' | 'wasm'> {
  const s = getModelState(model);
  if (s.status === 'ready' && s.device) return Promise.resolve(s.device);
  return new Promise((resolve, reject) => {
    const list = loadWaiters.get(model) ?? [];
    list.push({ resolve, reject });
    loadWaiters.set(model, list);
    if (list.length === 1) {
      setState(model, { status: 'loading', progress: s.progress ?? null, error: null });
      getWorker().postMessage({ type: 'load', model } satisfies WorkerIn);
    }
  });
}

/** Transcribe 16 kHz mono PCM. Chunk times come back in ms, shifted by `offsetMs`. */
export function transcribePcm(model: string, audio: Float32Array, offsetMs = 0): Promise<{ text: string; chunks: WhisperChunk[] }> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    const copy = audio.slice();
    getWorker().postMessage({ type: 'transcribe', id, model, audio: copy, offsetMs } satisfies WorkerIn, [copy.buffer]);
  });
}

/** Whether a model's files are already in the browser cache (APP01-F012 "pre-loaded"). */
export async function isModelCached(engineId: string): Promise<boolean> {
  const hf = getEngine(engineId)?.hfModel;
  if (!hf || typeof caches === 'undefined') return false;
  try {
    const names = await caches.keys();
    for (const n of names) {
      const c = await caches.open(n);
      const keys = await c.keys();
      if (keys.some((k) => k.url.includes(`/${hf}/`) && /\.onnx/.test(k.url))) return true;
    }
  } catch {
    /* storage blocked (private mode) */
  }
  return false;
}

/** Text Whisper emits for silence/noise; never stored as transcript. */
export function isNonSpeech(text: string) {
  const t = text.trim();
  return !t || /^[[(（].*[\])）]$/.test(t) || /^(\.|…|-)+$/.test(t) || /^\[?blank_audio\]?$/i.test(t);
}
