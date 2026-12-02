'use client';

import { ApiClientError, api, post } from '@/lib/api';
import { fileKey } from './probe';

/**
 * Chunked, resumable import upload (APP01-F014, APP02-F033; reliability per APP01-F007.3).
 * - Raw ≤ 8 MB chunks are PUT through route handlers with a SHA-256 per chunk (server rejects corrupt ones).
 * - Two chunks in flight; transient failures retry with backoff; offline waits for the connection.
 * - Pause / resume / cancel. After a reload the same file resumes: only the chunks the server is missing
 *   are sent again (upload ids are remembered per file in localStorage).
 * File bytes are never logged.
 */
export interface UploadTarget {
  importId: string;
  uploadId: string;
  chunkSize: number;
  chunkCount: number;
}

export type UploadPhase = 'queued' | 'checking' | 'uploading' | 'waiting_for_connection' | 'paused' | 'completing' | 'done' | 'failed' | 'cancelled';

export interface UploadProgress {
  phase: UploadPhase;
  sentBytes: number;
  totalBytes: number;
  message?: string;
}

export interface CompleteResult {
  meetingId: string;
  jobId: string;
}

// ───────────────────────── Resume memory (per viewer, best-effort) ─────────────────────────
const STORE_KEY = 'nudge.import.uploads.v1';
type Saved = Record<string, UploadTarget & { savedAt: number }>;

function readSaved(): Saved {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Saved) : {};
    const cutoff = Date.now() - 7 * 86_400_000;
    for (const k of Object.keys(parsed)) if (parsed[k].savedAt < cutoff) delete parsed[k];
    return parsed;
  } catch {
    return {};
  }
}

function writeSaved(s: Saved) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable (private mode) — resume after reload just won't be offered */
  }
}

export function rememberUpload(file: File, t: UploadTarget) {
  const s = readSaved();
  s[fileKey(file)] = { ...t, savedAt: Date.now() };
  writeSaved(s);
}

export function findSavedUpload(file: File): UploadTarget | null {
  const s = readSaved()[fileKey(file)];
  return s ? { importId: s.importId, uploadId: s.uploadId, chunkSize: s.chunkSize, chunkCount: s.chunkCount } : null;
}

export function forgetUpload(file: File) {
  const s = readSaved();
  delete s[fileKey(file)];
  writeSaved(s);
}

/** A remembered upload for this file that the server still accepts chunks for (resume after reload). */
export async function resumableUpload(file: File): Promise<UploadTarget | null> {
  const saved = findSavedUpload(file);
  if (!saved) return null;
  try {
    const { upload } = await api<{ upload: { status: string; chunkCount: number; chunkSize: number } }>(`/api/import/uploads/${saved.uploadId}`);
    if (['verified'].includes(upload.status) || upload.chunkSize !== saved.chunkSize) {
      forgetUpload(file);
      return null;
    }
    return saved;
  } catch {
    forgetUpload(file);
    return null;
  }
}

// ───────────────────────── Helpers ─────────────────────────
async function sha256Hex(buf: ArrayBuffer) {
  const d = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException('aborted', 'AbortError'));
    const t = setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(t);
        reject(new DOMException('aborted', 'AbortError'));
      },
      { once: true },
    );
  });

export class UploadFailure extends Error {
  constructor(
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

const isAbort = (e: unknown) => (e as { name?: string })?.name === 'AbortError';

// ───────────────────────── Uploader ─────────────────────────
/**
 * One file's upload. `start()` resolves when the server has created the meeting. `pause()` stops the
 * current transfer and makes `start()` reject with code 'paused'; calling `start()` again resumes from the
 * chunks the server is missing. `cancel()` stops for good.
 */
export class ChunkedUpload {
  private controller: AbortController | null = null;
  private queue: number[] = [];
  private sent = new Set<number>();
  private sentBytes = 0;
  private phase: UploadPhase = 'queued';
  private paused = false;
  private cancelled = false;
  private running = false;

  constructor(
    private file: File,
    readonly target: UploadTarget,
    private opts: { onProgress?: (p: UploadProgress) => void; concurrency?: number } = {},
  ) {}

  private emit(phase: UploadPhase, message?: string) {
    this.phase = phase;
    this.opts.onProgress?.({ phase, sentBytes: this.sentBytes, totalBytes: this.file.size, message });
  }

  private chunkLen(seq: number) {
    const start = seq * this.target.chunkSize;
    return Math.max(0, Math.min(this.file.size, start + this.target.chunkSize) - start);
  }

  get state() {
    return this.phase;
  }

  get isRunning() {
    return this.running;
  }

  pause() {
    if (['done', 'failed', 'cancelled', 'completing', 'paused'].includes(this.phase)) return;
    this.paused = true;
    this.controller?.abort();
    if (!this.running) this.emit('paused', 'Paused — your progress is kept.');
  }

  cancel() {
    if (this.phase === 'done') return;
    this.cancelled = true;
    this.controller?.abort();
    forgetUpload(this.file);
    if (!this.running) this.emit('cancelled', 'Upload cancelled.');
  }

  private async waitOnline(signal: AbortSignal) {
    if (typeof navigator === 'undefined' || navigator.onLine !== false) return;
    this.emit('waiting_for_connection', 'Waiting for a connection — the upload continues automatically.');
    await new Promise<void>((resolve, reject) => {
      const on = () => {
        window.removeEventListener('online', on);
        resolve();
      };
      window.addEventListener('online', on);
      signal.addEventListener(
        'abort',
        () => {
          window.removeEventListener('online', on);
          reject(new DOMException('aborted', 'AbortError'));
        },
        { once: true },
      );
    });
    this.emit('uploading');
  }

  /** Ask the server which chunks are missing (resume after pause, reload or a network drop). */
  private async syncMissing(signal: AbortSignal) {
    this.emit('checking', 'Checking what has already arrived…');
    const { upload } = await api<{ upload: { status: string; missing: number[]; chunkCount: number } }>(`/api/import/uploads/${this.target.uploadId}`, { signal });
    this.queue = [];
    this.sent = new Set();
    this.sentBytes = 0;
    if (upload.status === 'uploaded' || upload.status === 'verified') {
      this.sentBytes = this.file.size;
      return;
    }
    const missing = new Set(upload.missing);
    for (let i = 0; i < upload.chunkCount; i++) {
      if (missing.has(i)) this.queue.push(i);
      else {
        this.sent.add(i);
        this.sentBytes += this.chunkLen(i);
      }
    }
  }

  private async sendChunk(seq: number, signal: AbortSignal) {
    const start = seq * this.target.chunkSize;
    const buf = await this.file.slice(start, start + this.chunkLen(seq)).arrayBuffer();
    const hash = await sha256Hex(buf);
    for (let attempt = 0; ; attempt++) {
      await this.waitOnline(signal);
      let res: Response;
      try {
        res = await fetch(`/api/import/uploads/${this.target.uploadId}/chunks/${seq}`, {
          method: 'PUT',
          body: buf,
          headers: { 'Content-Type': 'application/octet-stream', 'X-Chunk-Sha256': hash },
          credentials: 'same-origin',
          signal,
        });
      } catch (err) {
        if (isAbort(err)) throw err;
        if (attempt >= 8) throw new UploadFailure('network', 'The connection keeps dropping. Resume when you are back online.');
        await sleep(Math.min(30_000, 1000 * 2 ** attempt), signal);
        continue;
      }
      if (res.ok) {
        await res.text().catch(() => '');
        return;
      }
      const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
      const code = body?.error?.code ?? `http_${res.status}`;
      if (res.status === 409) return; // the server already has the whole file
      if (res.status === 401) throw new UploadFailure('unauthenticated', 'Your session ended. Sign in again, then resume.');
      if (res.status === 422 || res.status === 429 || res.status >= 500) {
        // 422 chunk_corrupt: the bytes were damaged on the way — send them again.
        if (attempt >= 6) throw new UploadFailure(code, body?.error?.message ?? 'The server could not accept part of the file.');
        await sleep(Math.min(30_000, 1000 * 2 ** attempt), signal);
        continue;
      }
      throw new UploadFailure(code, body?.error?.message ?? 'The upload was rejected.');
    }
  }

  private async sendQueue(signal: AbortSignal) {
    const concurrency = Math.max(1, this.opts.concurrency ?? 2);
    this.emit('uploading');
    const worker = async () => {
      while (this.queue.length && !signal.aborted) {
        const seq = this.queue.shift()!;
        try {
          await this.sendChunk(seq, signal);
        } catch (err) {
          this.queue.unshift(seq);
          throw err;
        }
        if (!this.sent.has(seq)) {
          this.sent.add(seq);
          this.sentBytes = Math.min(this.file.size, this.sentBytes + this.chunkLen(seq));
        }
        this.emit('uploading');
      }
    };
    await Promise.all(Array.from({ length: Math.min(concurrency, Math.max(1, this.queue.length)) }, worker));
  }

  /** Upload whatever is missing, then ask the server to create the meeting (idempotent). */
  async start(): Promise<CompleteResult> {
    if (this.running) throw new UploadFailure('busy', 'This upload is already running.');
    if (this.cancelled) throw new UploadFailure('cancelled', 'Upload cancelled.');
    this.running = true;
    this.paused = false;
    this.controller = new AbortController();
    const signal = this.controller.signal;
    rememberUpload(this.file, this.target);
    try {
      for (let round = 0; round < 3; round++) {
        await this.syncMissing(signal);
        await this.sendQueue(signal);
        if (signal.aborted) throw new DOMException('aborted', 'AbortError');
        this.emit('completing', 'Finishing upload…');
        try {
          const res = await post<CompleteResult>(`/api/import/${this.target.importId}/complete`);
          this.sentBytes = this.file.size;
          forgetUpload(this.file);
          this.emit('done', 'Uploaded. Processing has started.');
          return res;
        } catch (err) {
          if (err instanceof ApiClientError && err.code === 'upload_incomplete') continue;
          throw err;
        }
      }
      throw new UploadFailure('upload_incomplete', 'Some parts of the file did not arrive. Resume to try again.');
    } catch (err) {
      if (this.cancelled) {
        this.emit('cancelled', 'Upload cancelled.');
        throw new UploadFailure('cancelled', 'Upload cancelled.');
      }
      if (this.paused && isAbort(err)) {
        this.emit('paused', 'Paused — your progress is kept.');
        throw new UploadFailure('paused', 'Paused');
      }
      const message = err instanceof UploadFailure || err instanceof ApiClientError ? err.message : 'The upload stopped. You can resume it.';
      this.emit('failed', message);
      throw err instanceof UploadFailure ? err : new UploadFailure('failed', message);
    } finally {
      this.running = false;
    }
  }
}
