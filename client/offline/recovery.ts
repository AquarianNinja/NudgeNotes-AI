'use client';

import { enqueueOutbox, listChunkMeta, listRecordings, updateRecording, type LocalRecording } from './db';
import { uploadAgent } from './uploader';

/**
 * Crash recovery on reopen (APP01-F007.4). A recording whose heartbeat stopped while it was live,
 * and which no open tab is running, is "Recovery Available". Recovering never touches the
 * microphone: it saves the audio already on this device and uploads it.
 */
const LIVE: LocalRecording['state'][] = ['starting', 'recording', 'paused', 'interrupted', 'recovering'];
const STALE_MS = 6_000;

async function heldLocks(): Promise<Set<string>> {
  try {
    const locks = (navigator as Navigator & { locks?: LockManager }).locks;
    const q = await locks?.query();
    return new Set((q?.held ?? []).map((l) => l.name ?? '').filter(Boolean));
  } catch {
    return new Set();
  }
}

export interface RecoverableRecording {
  rec: LocalRecording;
  chunks: number;
  recordedMs: number;
  missingChunks: number;
  /** No audio survived on this device (storage was cleared). */
  unavailable: boolean;
}

export async function findRecoverable(ownerId: string, liveKeys: Set<string>): Promise<RecoverableRecording[]> {
  const recs = await listRecordings(ownerId);
  const locks = await heldLocks();
  const now = Date.now();
  const out: RecoverableRecording[] = [];
  for (const rec of recs) {
    if (!LIVE.includes(rec.state)) continue;
    if (liveKeys.has(rec.key) || locks.has(`nudge-rec-${rec.key}`)) continue;
    if (now - rec.lastHeartbeat < STALE_MS) continue;
    const meta = await listChunkMeta(rec.key);
    const maxSeq = meta.reduce((m, c) => Math.max(m, c.seq), -1);
    const recordedSamples = meta.reduce((s, c) => s + c.samples, 0);
    out.push({
      rec,
      chunks: meta.length,
      recordedMs: Math.round(recordedSamples / 16),
      missingChunks: Math.max(0, maxSeq + 1 - meta.length),
      unavailable: meta.length === 0 && rec.nextSeq > 0,
    });
  }
  return out;
}

/** Recover: declare what survived, then save and upload. The microphone is NEVER reactivated here. */
export async function recoverRecording(r: RecoverableRecording) {
  const meta = await listChunkMeta(r.rec.key);
  const chunkCount = meta.reduce((m, c) => Math.max(m, c.seq), -1) + 1;
  const sampleCount = meta.reduce((s, c) => s + c.samples, 0);
  await updateRecording(r.rec.key, { state: 'recovering' });
  await enqueueOutbox({
    recKey: r.rec.key,
    kind: 'state',
    payload: { to: 'recovered', clientAtMs: Date.now(), reason: 'device_recovered', recovery: { incomplete: r.missingChunks > 0, missingChunks: r.missingChunks } },
  });
  await enqueueOutbox({
    recKey: r.rec.key,
    kind: 'state',
    payload: {
      to: 'saved',
      clientAtMs: Date.now(),
      reason: 'device_recovered',
      tMs: Math.round((r.rec.baseSample + sampleCount) / 16),
      channels: [{ channelId: '$channel', chunkCount, sampleCount }],
    },
  });
  await updateRecording(r.rec.key, { state: 'stopped', stoppedAt: Date.now(), finalChunkCount: chunkCount, totalSamples: sampleCount });
  uploadAgent.kick();
}
