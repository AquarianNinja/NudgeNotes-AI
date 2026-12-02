'use client';

import { ApiClientError, api } from '@/lib/api';
import { backoffMs, diagnoseUploadFailure, uploadGate, type UploadDiagnosis } from '@/client/audio/policy';
import {
  chunkCounts,
  deleteRecording,
  enqueueOutbox,
  findOutbox,
  listChunkMeta,
  listOutbox,
  listRecordings,
  markChunkUploaded,
  onCaptureChange,
  pendingChunks,
  purgeChunkData,
  removeOutbox,
  updateOutbox,
  updateRecording,
  type LocalRecording,
  type OutboxItem,
} from './db';
import { cachedPrefs, netSnapshot, onNetworkChange } from './network';

/**
 * Upload agent (APP01-F007.3, F007.5, F007.6). One per browser profile (Web Locks), it:
 *  1. replays the offline outbox in order (session create, state changes, bookmarks, thoughts, photos),
 *  2. uploads pending chunks with idempotent PUTs, respecting the upload preference,
 *  3. confirms Verified with the server before deleting local audio.
 * Failures are diagnosed (offline / blocked network / slow / server) and retried with backoff;
 * a retry always reuses the same upload, so nothing is duplicated.
 */
export type ClientUploadState = 'saved_offline' | 'waiting_for_connection' | 'queued' | 'uploading' | 'uploaded' | 'verified' | 'paused' | 'upload_failed';

export interface RecUploadStatus {
  key: string;
  state: ClientUploadState;
  uploaded: number;
  total: number;
  diagnosis: UploadDiagnosis | null;
  /** 'waiting_for_wifi' | 'manual' | 'data_saver' | 'wifi_unverifiable' | 'other_tab' | 'consent' | null */
  note: string | null;
  nextRetryAt: number | null;
  bytesPerSec: number | null;
  missingLocally: number;
}

export interface AgentSnapshot {
  holder: 'this' | 'other' | 'none';
  online: boolean;
  statuses: Record<string, RecUploadStatus>;
  outboxPending: number;
  outboxBlocked: { kind: string; error: string }[];
}

const SLOW_BYTES_PER_SEC = 32_000; // real-time PCM16 @ 16 kHz

class UploadAgent {
  private started = false;
  private wakeFn: (() => void) | null = null;
  private listeners = new Set<() => void>();
  private failures = 0;
  private nextRetryAt = 0;
  private lastVerifyCheck = new Map<string, number>();
  private snap: AgentSnapshot = { holder: 'none', online: true, statuses: {}, outboxPending: 0, outboxBlocked: [] };
  private pendingWork = false;
  private recorderProbe: () => boolean = () => false;

  setRecorderProbe(fn: () => boolean) {
    this.recorderProbe = fn;
  }

  start() {
    if (this.started || typeof window === 'undefined') return;
    this.started = true;
    // APP01-F007.6 / APP02-F042: "Leave page?" while recording in the browser or while audio is uploading.
    window.addEventListener('beforeunload', (e) => {
      if (this.recorderProbe() || this.pendingWork) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
    onNetworkChange(() => this.kick());
    onCaptureChange(() => this.kick());
    document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.kick());
    this.acquire();
  }

  private acquire() {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    if (!locks?.request) {
      this.setSnap({ holder: 'this' });
      void this.loop();
      return;
    }
    void locks.request('nudge-upload-agent', { ifAvailable: true }, async (lock) => {
      if (!lock) {
        this.setSnap({ holder: 'other' });
        setTimeout(() => this.acquire(), 5_000);
        return;
      }
      this.setSnap({ holder: 'this' });
      await this.loop();
    });
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  snapshot() {
    return this.snap;
  }

  hasPendingWork() {
    return this.pendingWork;
  }

  kick() {
    this.wakeFn?.();
  }

  /** User actions from the Processing Center. */
  async pause(key: string) {
    await updateRecording(key, { uploadPaused: true });
    this.kick();
  }
  async resume(key: string) {
    await updateRecording(key, { uploadPaused: false });
    this.kick();
  }
  async uploadNow(key: string) {
    await updateRecording(key, { manualUploadRequested: true, uploadPaused: false });
    this.retryNow();
  }
  retryNow() {
    this.failures = 0;
    this.nextRetryAt = 0;
    this.kick();
  }

  private setSnap(patch: Partial<AgentSnapshot>) {
    this.snap = { ...this.snap, ...patch };
    this.listeners.forEach((fn) => fn());
  }

  private setStatus(s: RecUploadStatus) {
    const prev = this.snap.statuses[s.key];
    if (prev && JSON.stringify(prev) === JSON.stringify(s)) return;
    this.setSnap({ statuses: { ...this.snap.statuses, [s.key]: s } });
  }

  private async loop() {
    for (;;) {
      let delay = 5_000;
      try {
        delay = await this.tick();
      } catch {
        delay = 10_000;
      }
      await new Promise<void>((resolve) => {
        const t = setTimeout(resolve, Math.max(30, delay));
        this.wakeFn = () => {
          clearTimeout(t);
          resolve();
        };
      });
      this.wakeFn = null;
    }
  }

  private fail(diag: UploadDiagnosis) {
    this.failures++;
    const wait = diag === 'offline' ? 15_000 : backoffMs(this.failures);
    this.nextRetryAt = Date.now() + wait;
    return { diag, wait };
  }

  private async tick(): Promise<number> {
    const net = netSnapshot();
    const recs = await listRecordings();
    const outbox = await listOutbox();
    this.setSnap({ online: net.online, outboxPending: outbox.length });
    await this.cleanupVerified(recs);
    await this.defaultKeepAbandonedPrompts(recs);
    const active = recs.filter((r) => !r.verified && !r.serverGone && r.state !== 'discarded');
    // Leaving is only worth a warning while something is actually being sent (local audio is safe either way).
    this.pendingWork = net.online && (outbox.some((o) => !o.done) || Object.values(this.snap.statuses).some((s) => s.state === 'uploading' && active.some((r) => r.key === s.key)));
    if (!active.length && !outbox.length) return 15_000;

    if (!net.online) {
      for (const r of active) await this.publishStatus(r, 'waiting_for_connection', { diagnosis: 'offline' });
      return 15_000;
    }
    if (Date.now() < this.nextRetryAt) {
      for (const r of active) {
        const cur = this.snap.statuses[r.key];
        if (cur) this.setStatus({ ...cur, nextRetryAt: this.nextRetryAt });
      }
      return this.nextRetryAt - Date.now();
    }

    const outboxOk = await this.processOutbox(outbox);
    if (!outboxOk) return Math.max(1_000, this.nextRetryAt - Date.now());

    const prefs = cachedPrefs();
    // Active recordings first (F007.1 priority), then oldest.
    const ordered = [...active].sort((a, b) => Number(b.state === 'recording') - Number(a.state === 'recording') || a.createdAt - b.createdAt);
    let busy = false;
    for (const r0 of ordered) {
      const r = (await listRecordings()).find((x) => x.key === r0.key) ?? r0;
      if (!r.sessionId || !r.channelId) {
        await this.publishStatus(r, 'queued', { note: 'awaiting_session' });
        continue;
      }
      if (r.uploadPaused) {
        await this.publishStatus(r, 'paused');
        continue;
      }
      const gate = uploadGate(prefs.uploadPreference, net, { manualOverride: r.manualUploadRequested });
      if (!gate.allowed) {
        await this.publishStatus(r, gate.state, { note: gate.reason, diagnosis: gate.reason === 'offline' ? 'offline' : null });
        continue;
      }
      const counts = await chunkCounts(r.key);
      if (counts.pending > 0) {
        busy = true;
        await this.publishStatus(r, 'uploading', { note: gate.note === 'wifi_unverifiable' ? 'wifi_unverifiable' : null });
        const res = await this.uploadSome(r);
        if (!res.ok) {
          await this.publishStatus(r, this.failures >= 3 ? 'upload_failed' : 'uploading', { diagnosis: res.diag, nextRetryAt: this.nextRetryAt });
          return Math.max(1_000, this.nextRetryAt - Date.now());
        }
        await this.publishStatus(r, 'uploading', { bytesPerSec: res.bytesPerSec, diagnosis: res.bytesPerSec != null && res.bytesPerSec < SLOW_BYTES_PER_SEC && r.state === 'recording' ? 'slow_connection' : null });
      } else if (r.state === 'stopped' && r.serverSaved) {
        await this.publishStatus(r, 'uploaded');
        await this.checkVerified(r);
      } else if (r.state === 'stopped') {
        await this.publishStatus(r, 'queued', { note: 'awaiting_save' });
      } else {
        await this.publishStatus(r, 'uploading');
      }
    }
    this.failures = 0;
    return busy ? 30 : 4_000;
  }

  private async publishStatus(r: LocalRecording, state: ClientUploadState, extra: Partial<RecUploadStatus> = {}) {
    const counts = await chunkCounts(r.key).catch(() => ({ total: 0, pending: 0, uploaded: 0 }));
    const prev = this.snap.statuses[r.key];
    this.setStatus({
      key: r.key,
      state,
      uploaded: counts.uploaded,
      total: Math.max(counts.total, r.finalChunkCount ?? 0),
      diagnosis: extra.diagnosis !== undefined ? extra.diagnosis : null,
      note: extra.note !== undefined ? extra.note : null,
      nextRetryAt: extra.nextRetryAt ?? null,
      bytesPerSec: extra.bytesPerSec !== undefined ? extra.bytesPerSec : (prev?.bytesPerSec ?? null),
      missingLocally: extra.missingLocally ?? prev?.missingLocally ?? 0,
    });
  }

  // ───────────────────────── Chunks ─────────────────────────
  private async uploadSome(r: LocalRecording): Promise<{ ok: true; bytesPerSec: number | null } | { ok: false; diag: UploadDiagnosis }> {
    const batch = await pendingChunks(r.key, 6);
    let bytes = 0;
    const started = performance.now();
    for (const c of batch) {
      if (!c.data) {
        await markChunkUploaded(r.key, c.seq, 1);
        continue;
      }
      let res: Response;
      try {
        res = await fetchWithTimeout(`/api/recordings/${r.sessionId}/chunks/${r.channelId}/${c.seq}`, {
          method: 'PUT',
          body: c.data,
          headers: {
            'Content-Type': 'application/octet-stream',
            'x-chunk-sha256': c.sha256,
            'x-chunk-start-sample': String(c.startSample),
            'x-sample-rate': '16000',
          },
          credentials: 'same-origin',
        }, 60_000);
      } catch (err) {
        const timeout = (err as Error)?.name === 'AbortError' || (err as Error)?.name === 'TimeoutError';
        const probeOk = timeout ? null : await probe();
        return { ok: false, ...this.fail(diagnoseUploadFailure({ online: navigator.onLine, kind: timeout ? 'timeout' : 'network', probeOk })) };
      }
      if (res.ok) {
        await markChunkUploaded(r.key, c.seq, 1);
        bytes += c.data.byteLength;
        continue;
      }
      const isJson = (res.headers.get('content-type') ?? '').includes('application/json');
      const body = isJson ? ((await res.json().catch(() => null)) as { error?: { code?: string } } | null) : null;
      const code = body?.error?.code;
      if (res.status === 410) {
        await updateRecording(r.key, { serverGone: true });
        return { ok: true, bytesPerSec: null };
      }
      if (code === 'checksum_mismatch' || code === 'session_not_started' || res.status >= 500 || res.status === 429) {
        return { ok: false, ...this.fail(diagnoseUploadFailure({ online: true, kind: 'http', status: res.status >= 500 ? res.status : 503, jsonBody: isJson })) };
      }
      if (code === 'chunk_conflict' || code === 'consent_required') {
        // Not fixable automatically: pause this recording's upload and keep the local copy.
        await updateRecording(r.key, { uploadPaused: true });
        await this.publishStatus(r, 'upload_failed', { diagnosis: 'rejected', note: code === 'consent_required' ? 'consent' : null });
        return { ok: true, bytesPerSec: null };
      }
      return { ok: false, ...this.fail(diagnoseUploadFailure({ online: true, kind: 'http', status: res.status, jsonBody: isJson })) };
    }
    const secs = (performance.now() - started) / 1000;
    return { ok: true, bytesPerSec: bytes && secs > 0.05 ? Math.round(bytes / secs) : null };
  }

  /** Uploaded vs Verified: only purge local audio after the server verified the canonical audio (F007.6). */
  private async checkVerified(r: LocalRecording) {
    const last = this.lastVerifyCheck.get(r.key) ?? 0;
    if (Date.now() - last < 8_000) return;
    this.lastVerifyCheck.set(r.key, Date.now());
    let st: { channels: { channelId: string; verified: boolean; missing: number[]; expected: number | null }[] };
    try {
      st = await api(`/api/recordings/${r.sessionId}/status`);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 404) await updateRecording(r.key, { serverGone: true });
      return;
    }
    const ch = st.channels.find((c) => c.channelId === r.channelId);
    if (!ch) return;
    if (ch.verified) {
      await purgeChunkData(r.key);
      await updateRecording(r.key, { verified: true, verifiedAt: Date.now() });
      await this.publishStatus(r, 'verified');
      return;
    }
    if (ch.missing.length) {
      // The server lost or rejected some chunks: send them again from the local copy.
      const meta = await listChunkMeta(r.key);
      let missingLocally = 0;
      for (const seq of ch.missing) {
        const m = meta.find((x) => x.seq === seq);
        if (m?.hasData) await markChunkUploaded(r.key, seq, 0);
        else missingLocally++;
      }
      if (missingLocally) await this.publishStatus(r, 'uploaded', { diagnosis: 'storage_missing', missingLocally });
      this.kick();
    }
  }

  /** A Keep/Discard prompt left unanswered (tab closed): Keep is the default (APP01-F060.1). */
  private async defaultKeepAbandonedPrompts(recs: LocalRecording[]) {
    for (const r of recs) {
      if (r.state !== 'stopped' || !r.shortPromptPending || Date.now() - (r.stoppedAt ?? 0) < 90_000) continue;
      await updateRecording(r.key, { shortPromptPending: false });
      await enqueueOutbox({
        recKey: r.key,
        kind: 'state',
        payload: { to: 'saved', clientAtMs: r.stoppedAt, reason: 'kept_by_default', channels: [{ channelId: '$channel', chunkCount: r.finalChunkCount ?? r.nextSeq, sampleCount: r.totalSamples }] },
      });
    }
  }

  private async cleanupVerified(recs: LocalRecording[]) {
    const dayAgo = Date.now() - 24 * 3600_000;
    for (const r of recs) if (r.verified && (r.verifiedAt ?? 0) < dayAgo) await deleteRecording(r.key);
  }

  // ───────────────────────── Outbox ─────────────────────────
  private async processOutbox(items: OutboxItem[]): Promise<boolean> {
    const recs = await listRecordings();
    const blockedRecs = new Set<string>();
    const blocked: { kind: string; error: string }[] = [];
    for (const item of items) {
      if (item.done) {
        if (Date.now() - item.createdAt > 30 * 60_000) await removeOutbox(item.id);
        continue;
      }
      if (blockedRecs.has(item.recKey)) continue;
      const rec = recs.find((r) => r.key === item.recKey);
      if (!rec) {
        await removeOutbox(item.id);
        continue;
      }
      try {
        const outcome = await this.send(item, rec);
        if (outcome === 'blocked') {
          blockedRecs.add(item.recKey);
          continue;
        }
        if (outcome === 'kept') continue;
        await removeOutbox(item.id);
      } catch (err) {
        if (err instanceof ApiClientError) {
          if (err.status >= 500 || err.status === 429) {
            this.fail('server_unavailable');
            return false;
          }
          if (err.status === 401) {
            this.fail('signed_out');
            return false;
          }
          // Needs the user (e.g. consent wording changed) — keep it and block this recording's queue.
          if (err.code === 'consent_wording_changed' || err.code === 'consent_required') {
            await updateOutbox(item.id, { lastError: err.code, attempts: item.attempts + 1 });
            blocked.push({ kind: item.kind, error: err.code });
            blockedRecs.add(item.recKey);
            continue;
          }
          // Other 4xx: the server already has it or cannot take it. Drop so the queue keeps moving.
          await removeOutbox(item.id);
          continue;
        }
        const probeOk = await probe();
        this.fail(diagnoseUploadFailure({ online: navigator.onLine, kind: 'network', probeOk }));
        return false;
      }
    }
    this.setSnap({ outboxBlocked: blocked });
    return true;
  }

  private async send(item: OutboxItem, rec: LocalRecording): Promise<'sent' | 'blocked' | 'kept'> {
    const p = item.payload;
    switch (item.kind) {
      case 'create_session': {
        if (rec.sessionId) return 'sent';
        try {
          const { session } = await api<{ session: { id: string; meetingId: string; channel: { id: string } | null; baseSample: number; hostSessionId: string | null } }>(
            '/api/recordings',
            { method: 'POST', json: p },
          );
          await updateRecording(rec.key, {
            sessionId: session.id,
            meetingId: session.meetingId,
            channelId: session.channel?.id ?? null,
            hostSessionId: session.hostSessionId,
            baseSample: session.baseSample,
          });
          return 'sent';
        } catch (err) {
          // Recording already happened offline: never lose it because another meeting is running.
          if (err instanceof ApiClientError && err.code === 'active_meeting' && !p.allowConcurrent) {
            await updateOutbox(item.id, { payload: { ...p, allowConcurrent: true } });
            return 'blocked';
          }
          throw err;
        }
      }
      case 'state': {
        if (!rec.sessionId) return 'blocked';
        const channels = Array.isArray(p.channels)
          ? (p.channels as { channelId: string; chunkCount: number; sampleCount: number }[]).map((c) => ({ ...c, channelId: c.channelId === '$channel' ? rec.channelId : c.channelId }))
          : undefined;
        if (channels?.some((c) => !c.channelId)) return 'blocked';
        try {
          await api(`/api/recordings/${rec.sessionId}/state`, { method: 'POST', json: { ...p, channels } });
        } catch (err) {
          if (err instanceof ApiClientError && ['invalid_state', 'session_closed', 'cannot_cancel', 'has_audio'].includes(err.code)) {
            // Out-of-date replay: the server is already past this state.
            if (p.to === 'saved') await updateRecording(rec.key, { serverSaved: true });
            return 'sent';
          }
          throw err;
        }
        if (p.to === 'saved') await updateRecording(rec.key, { serverSaved: true });
        return 'sent';
      }
      case 'bookmark': {
        if (!rec.meetingId) return 'blocked';
        await api(`/api/meetings/${rec.meetingId}/bookmarks`, { method: 'POST', json: p });
        return 'sent';
      }
      case 'thought': {
        if (!rec.sessionId) return 'blocked';
        await api(`/api/recordings/${rec.sessionId}/thoughts`, { method: 'POST', json: p });
        return 'sent';
      }
      case 'photo': {
        if (!rec.meetingId) return 'blocked';
        if (!item.blob) return 'sent';
        const res = await fetchWithTimeout(`/api/meetings/${rec.meetingId}/photos`, {
          method: 'POST',
          body: item.blob,
          credentials: 'same-origin',
          headers: {
            'Content-Type': item.blob.type || 'image/jpeg',
            'x-client-id': String(p.clientId ?? ''),
            ...(p.tMs != null ? { 'x-t-ms': String(p.tMs) } : {}),
            ...(p.width ? { 'x-width': String(p.width) } : {}),
            ...(p.height ? { 'x-height': String(p.height) } : {}),
          },
        }, 120_000);
        if (!res.ok) {
          const body = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
          throw new ApiClientError(res.status, body?.error?.code ?? 'http_error', body?.error?.message ?? 'Upload failed');
        }
        const { photo } = (await res.json()) as { photo: { id: string } };
        await updateOutbox(item.id, { done: true, resultId: photo.id, blob: null });
        return 'kept';
      }
      case 'photo_ocr': {
        if (!rec.meetingId) return 'blocked';
        let anchorId = (p.anchorId as string | undefined) ?? null;
        if (!anchorId && p.photoItemId) anchorId = (await findOutbox(String(p.photoItemId)))?.resultId ?? null;
        if (!anchorId) return 'blocked';
        await api(`/api/meetings/${rec.meetingId}/photos/${anchorId}`, { method: 'PATCH', json: { ocrText: p.ocrText ?? null, ocrStatus: p.ocrText ? 'done' : 'none' } });
        return 'sent';
      }
      case 'live_transcript': {
        if (!rec.meetingId) return 'blocked';
        const segments = Array.isArray(p.segments) ? (p.segments as Record<string, unknown>[]).map((seg) => ({ ...seg, channelId: rec.channelId })) : [];
        try {
          await api(`/api/meetings/${rec.meetingId}/transcripts`, { method: 'POST', json: { ...p, segments } });
        } catch (err) {
          // Owned by the transcription module; tolerate it not existing yet.
          if (err instanceof ApiClientError && (err.status === 404 || err.status === 405)) return 'sent';
          throw err;
        }
        return 'sent';
      }
    }
  }
}

async function fetchWithTimeout(url: string, init: RequestInit, ms: number) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

/** Is the app reachable at all? Distinguishes a blocked network from a server hiccup. */
async function probe(): Promise<boolean | null> {
  try {
    const res = await fetchWithTimeout('/api/time', { cache: 'no-store', credentials: 'same-origin' }, 5_000);
    return res.ok || res.status === 401;
  } catch {
    return false;
  }
}

type G = { __nudgeUploadAgent?: UploadAgent };
const g = globalThis as unknown as G;
export const uploadAgent: UploadAgent = (g.__nudgeUploadAgent ??= new UploadAgent());

export function ensureUploadAgent() {
  uploadAgent.start();
  return uploadAgent;
}
