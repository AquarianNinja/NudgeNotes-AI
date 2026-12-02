import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { assetDir, registerAsset } from '@/server/services/cs03-storage/media-store';
import { enqueue, getJob } from '@/server/services/cs05-processing/queue';
import type { JobContext } from '@/server/jobs/types';
import { wavHeader } from '@/server/services/cs06-media/wav';
import { createChannel } from '@/server/services/cs06-media/assets';

/** Shared fixtures for CS-06 / CS-07 tests (no network, no real provider keys). */

/** 16 kHz mono PCM16 WAV built in JS: tone segments and silences (`{ silence: sec }`). */
export function writeWav(file: string, pieces: ({ tone: number; sec: number; amp?: number } | { silence: number } | { noise: number; amp?: number })[], rate = 16_000) {
  const total = pieces.reduce((a, p) => a + Math.round(('sec' in p ? p.sec : 'silence' in p ? p.silence : p.noise) * rate), 0);
  const data = Buffer.alloc(total * 2);
  let o = 0;
  let seed = 7;
  const rand = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff - 0.5;
  };
  for (const p of pieces) {
    const n = Math.round(('sec' in p ? p.sec : 'silence' in p ? p.silence : p.noise) * rate);
    for (let i = 0; i < n; i++) {
      let v = 0;
      if ('tone' in p) v = Math.sin((2 * Math.PI * p.tone * i) / rate) * (p.amp ?? 0.4);
      else if ('noise' in p) v = rand() * 2 * (p.amp ?? 0.05);
      data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * 32767))), o);
      o += 2;
    }
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.concat([wavHeader(data.length, rate, 1, 16), data]));
  return { durationMs: Math.round((total / rate) * 1000) };
}

/** Register a canonical channel WAV for a meeting (what CS-04 finalize / CS-06 import produce). */
export function addCanonicalChannel(
  ownerId: string,
  meetingId: string,
  pieces: Parameters<typeof writeWav>[1],
  opts: { kind?: 'mic' | 'participant' | 'phone_mic' | 'import'; globalStartMs?: number; clockOffsetMs?: number; label?: string } = {},
) {
  const ch = createChannel({ meetingId, kind: opts.kind ?? 'mic', label: opts.label ?? null });
  if (opts.globalStartMs || opts.clockOffsetMs) db().run('UPDATE channels SET global_start_ms = ?, clock_offset_ms = ? WHERE id = ?', [opts.globalStartMs ?? 0, opts.clockOffsetMs ?? 0, ch.id]);
  const file = path.join(assetDir(ownerId, meetingId), `${ch.id}.wav`);
  const { durationMs } = writeWav(file, pieces);
  const asset = registerAsset({ ownerId, meetingId, role: 'canonical', mime: 'audio/wav', absPath: file, channelId: ch.id, durationMs, sampleRate: 16_000, channelsCount: 1, label: 'Canonical audio' });
  return { channel: ch, asset, durationMs };
}

/** A JobContext for calling a handler directly (no worker loop). */
export function jobCtx(kind: string, payload: Record<string, unknown>, userId: string, meetingId?: string | null, jobId?: string): JobContext {
  const job = jobId ? getJob(jobId)! : enqueue({ kind, userId, meetingId: meetingId ?? null, payload });
  return { job, payload: JSON.parse(job.payload_json), progress: () => undefined, heartbeat: () => undefined, signal: new AbortController().signal };
}

export type FetchCall = { url: string; init: RequestInit };

/** Install a fetch mock; returns the recorded calls. */
export function mockFetch(handler: (url: string, init: RequestInit, n: number) => Response | Promise<Response>) {
  const calls: FetchCall[] = [];
  const orig = globalThis.fetch;
  globalThis.fetch = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    calls.push({ url, init });
    return handler(url, init, calls.length);
  }) as typeof fetch;
  return { calls, restore: () => (globalThis.fetch = orig) };
}

export const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
