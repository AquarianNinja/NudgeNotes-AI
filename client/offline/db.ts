'use client';

import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

/**
 * On-device recording store (IndexedDB via idb). Continuous save (APP01-F007): every ~4 s chunk is
 * written here before upload, with a heartbeat for crash detection (APP01-F007.4). Local audio is
 * kept until the server reports it Verified (APP01-F007.3 "local audio kept until upload confirmed").
 */
export type LocalRecState = 'starting' | 'recording' | 'paused' | 'interrupted' | 'stopped' | 'recovering' | 'discarded';

export interface LocalRecording {
  key: string;
  ownerId: string;
  role: 'host' | 'channel';
  meetingId: string | null;
  sessionId: string | null;
  channelId: string | null;
  hostSessionId: string | null;
  title: string;
  createdAt: number;
  startedAt: number | null;
  updatedAt: number;
  lastHeartbeat: number;
  state: LocalRecState;
  stoppedAt: number | null;
  /** Meeting-timeline sample where this session starts (resume). */
  baseSample: number;
  nextSeq: number;
  totalSamples: number;
  /** Set when the device has queued the final "saved" declaration. */
  finalChunkCount: number | null;
  serverSaved: boolean;
  uploadPaused: boolean;
  manualUploadRequested: boolean;
  verified: boolean;
  verifiedAt: number | null;
  serverGone: boolean;
  /** APP01-F055.1 start context (template, mode, engine, preferences). */
  context: Record<string, unknown>;
  calendarEndsAt: number | null;
  shortPromptPending?: boolean;
}

export interface LocalChunk {
  key: string;
  seq: number;
  startSample: number;
  samples: number;
  sha256: string;
  data: ArrayBuffer | null;
  uploaded: 0 | 1;
  createdAt: number;
}

export type OutboxKind = 'create_session' | 'state' | 'bookmark' | 'thought' | 'photo' | 'photo_ocr' | 'live_transcript';

export interface OutboxItem {
  id: string;
  recKey: string;
  kind: OutboxKind;
  payload: Record<string, unknown>;
  blob?: Blob | null;
  createdAt: number;
  attempts: number;
  lastError: string | null;
  /** Server id returned for this item (photo → anchor id). */
  resultId?: string | null;
  done?: boolean;
}

interface CaptureDB extends DBSchema {
  recordings: { key: string; value: LocalRecording; indexes: { byState: string } };
  chunks: { key: [string, number]; value: LocalChunk; indexes: { byKey: string; byPending: [string, number] } };
  outbox: { key: string; value: OutboxItem; indexes: { byCreated: number; byRec: string } };
}

let dbp: Promise<IDBPDatabase<CaptureDB>> | null = null;

export function captureDb() {
  if (typeof indexedDB === 'undefined') return Promise.reject(new Error('indexeddb_unavailable'));
  dbp ??= openDB<CaptureDB>('nudge-capture', 1, {
    upgrade(db) {
      const rec = db.createObjectStore('recordings', { keyPath: 'key' });
      rec.createIndex('byState', 'state');
      const chunks = db.createObjectStore('chunks', { keyPath: ['key', 'seq'] });
      chunks.createIndex('byKey', 'key');
      chunks.createIndex('byPending', ['key', 'uploaded']);
      const out = db.createObjectStore('outbox', { keyPath: 'id' });
      out.createIndex('byCreated', 'createdAt');
      out.createIndex('byRec', 'recKey');
    },
    blocked() {
      /* another tab holds an old version; it will close on versionchange */
    },
  });
  return dbp;
}

// Cross-tab change notifications so lists stay live without polling hard.
const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('nudge-capture') : null;
const localListeners = new Set<(key: string | null) => void>();

export function notifyChange(key: string | null) {
  localListeners.forEach((fn) => fn(key));
  channel?.postMessage({ type: 'changed', key });
}

export function onCaptureChange(fn: (key: string | null) => void) {
  localListeners.add(fn);
  const h = (e: MessageEvent) => e.data?.type === 'changed' && fn(e.data.key ?? null);
  channel?.addEventListener('message', h);
  return () => {
    localListeners.delete(fn);
    channel?.removeEventListener('message', h);
  };
}

export function newLocalId() {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

// ───────────────────────── Recordings ─────────────────────────
export async function putRecording(r: LocalRecording) {
  await (await captureDb()).put('recordings', r);
  notifyChange(r.key);
}

export async function getRecording(key: string) {
  return (await captureDb()).get('recordings', key);
}

export async function updateRecording(key: string, patch: Partial<LocalRecording>) {
  const db = await captureDb();
  const tx = db.transaction('recordings', 'readwrite');
  const cur = await tx.store.get(key);
  if (!cur) {
    await tx.done;
    return undefined;
  }
  const next = { ...cur, ...patch, updatedAt: Date.now() };
  await tx.store.put(next);
  await tx.done;
  if (!('lastHeartbeat' in patch && Object.keys(patch).length === 1)) notifyChange(key);
  return next;
}

export async function listRecordings(ownerId?: string) {
  const all = await (await captureDb()).getAll('recordings');
  return all.filter((r) => !ownerId || r.ownerId === ownerId).sort((a, b) => b.createdAt - a.createdAt);
}

export async function findRecordingBySession(sessionId: string) {
  const all = await (await captureDb()).getAll('recordings');
  return all.find((r) => r.sessionId === sessionId);
}

/** Remove a recording and its audio from this device (only after Verified, or an explicit user choice). */
export async function deleteRecording(key: string) {
  const db = await captureDb();
  const tx = db.transaction(['recordings', 'chunks', 'outbox'], 'readwrite');
  const ck = await tx.objectStore('chunks').index('byKey').getAllKeys(key);
  for (const k of ck) await tx.objectStore('chunks').delete(k);
  const ok = await tx.objectStore('outbox').index('byRec').getAllKeys(key);
  for (const k of ok) await tx.objectStore('outbox').delete(k);
  await tx.objectStore('recordings').delete(key);
  await tx.done;
  notifyChange(key);
}

// ───────────────────────── Chunks ─────────────────────────
export async function putChunk(c: LocalChunk) {
  await (await captureDb()).put('chunks', c);
}

export async function pendingChunks(key: string, limit = 8) {
  const db = await captureDb();
  const out: LocalChunk[] = [];
  let cursor = await db.transaction('chunks').store.index('byPending').openCursor(IDBKeyRange.only([key, 0]));
  while (cursor && out.length < limit) {
    out.push(cursor.value);
    cursor = await cursor.continue();
  }
  return out.sort((a, b) => a.seq - b.seq);
}

export async function markChunkUploaded(key: string, seq: number, uploaded: 0 | 1 = 1) {
  const db = await captureDb();
  const tx = db.transaction('chunks', 'readwrite');
  const c = await tx.store.get([key, seq]);
  if (c) await tx.store.put({ ...c, uploaded });
  await tx.done;
}

export async function chunkCounts(key: string) {
  const db = await captureDb();
  const total = await db.countFromIndex('chunks', 'byKey', key);
  const pending = await db.countFromIndex('chunks', 'byPending', IDBKeyRange.only([key, 0]));
  return { total, pending, uploaded: total - pending };
}

export async function listChunkMeta(key: string) {
  const all = await (await captureDb()).getAllFromIndex('chunks', 'byKey', key);
  return all.map((c) => ({ seq: c.seq, startSample: c.startSample, samples: c.samples, uploaded: c.uploaded, hasData: !!c.data }));
}

/** Drop audio bytes once the server verified them (rows go with the recording later). */
export async function purgeChunkData(key: string) {
  const db = await captureDb();
  const tx = db.transaction('chunks', 'readwrite');
  let cursor = await tx.store.index('byKey').openCursor(key);
  while (cursor) {
    await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

// ───────────────────────── Outbox ─────────────────────────
export async function enqueueOutbox(item: Omit<OutboxItem, 'id' | 'createdAt' | 'attempts' | 'lastError'> & { id?: string }) {
  const full: OutboxItem = { id: item.id ?? newLocalId(), createdAt: Date.now(), attempts: 0, lastError: null, ...item } as OutboxItem;
  await (await captureDb()).put('outbox', full);
  notifyChange(item.recKey);
  return full;
}

export async function listOutbox() {
  return (await captureDb()).getAllFromIndex('outbox', 'byCreated');
}

export async function updateOutbox(id: string, patch: Partial<OutboxItem>) {
  const db = await captureDb();
  const tx = db.transaction('outbox', 'readwrite');
  const cur = await tx.store.get(id);
  if (cur) await tx.store.put({ ...cur, ...patch });
  await tx.done;
}

export async function removeOutbox(id: string) {
  await (await captureDb()).delete('outbox', id);
}

export async function findOutbox(id: string) {
  return (await captureDb()).get('outbox', id);
}

// ───────────────────────── Storage ─────────────────────────
export async function storageStatus(): Promise<{ persisted: boolean | null; usage: number | null; quota: number | null }> {
  try {
    const persisted = navigator.storage?.persisted ? await navigator.storage.persisted() : null;
    const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
    return { persisted, usage: est?.usage ?? null, quota: est?.quota ?? null };
  } catch {
    return { persisted: null, usage: null, quota: null };
  }
}

/** Ask the browser not to evict recordings under storage pressure (best effort). */
export async function requestPersistentStorage() {
  try {
    if (navigator.storage?.persist && !(await navigator.storage.persisted())) return await navigator.storage.persist();
    return true;
  } catch {
    return false;
  }
}
