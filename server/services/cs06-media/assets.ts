import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { link } from '@/server/services/cs02-core/lineage';
import { absolutePath, assetDir, getAsset, listAssets, mediaRoot, registerAsset, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { CANONICAL } from './config';
import { detectSilences, toCanonicalWav } from './ffmpeg';
import { computePeaks, readWavInfo } from './wav';
import type { SilenceSpan } from './sections';

/**
 * Media helpers shared by import, enhancement and transcription (CS-06). Canonical audio is 16 kHz mono
 * PCM WAV with one asset per channel; originals are never modified (APP01-F025, APP09-F001).
 */
export interface ChannelRow {
  id: string;
  meeting_id: string;
  session_id: string | null;
  kind: 'mic' | 'phone_mic' | 'bot_mixed' | 'participant' | 'import';
  device_label: string | null;
  owner_user_id: string | null;
  clock_offset_ms: number;
  global_start_ms: number;
  duration_ms: number;
  sample_rate: number | null;
  status: string;
  created_at: number;
}

export function listChannels(meetingId: string) {
  return db().all<ChannelRow>('SELECT * FROM channels WHERE meeting_id = ? ORDER BY created_at, id', [meetingId]);
}

export function getChannel(id: string) {
  return db().get<ChannelRow>('SELECT * FROM channels WHERE id = ?', [id]);
}

export function createChannel(input: { meetingId: string; kind: ChannelRow['kind']; label?: string | null; durationMs?: number; sampleRate?: number; ownerUserId?: string | null }) {
  const id = newId();
  db().run(
    `INSERT INTO channels (id, meeting_id, kind, device_label, owner_user_id, clock_offset_ms, global_start_ms, duration_ms, sample_rate, status, created_at)
     VALUES (?, ?, ?, ?, ?, 0, 0, ?, ?, 'complete', ?)`,
    [id, input.meetingId, input.kind, input.label ?? null, input.ownerUserId ?? null, input.durationMs ?? 0, input.sampleRate ?? null, Date.now()],
  );
  return getChannel(id)!;
}

export function channelLabel(c: Pick<ChannelRow, 'kind' | 'device_label'>, index: number) {
  if (c.device_label) return c.device_label;
  const kind: Record<ChannelRow['kind'], string> = {
    mic: 'Microphone',
    phone_mic: 'Phone microphone',
    bot_mixed: 'Meeting bot',
    participant: 'Participant',
    import: 'Imported audio',
  };
  return `${kind[c.kind] ?? 'Channel'} ${index + 1}`;
}

/**
 * Offset that maps channel-local time to meeting time (APP01-F020 merge).
 * CS-04 places every device's samples on the host's meeting timeline using the device clock offset
 * before assembling, so global_start_ms is already meeting time. clock_offset_ms is kept for
 * diagnostics only and must not be added again (redaction and export use global_start_ms alone too).
 */
export function channelOffsetMs(c: Pick<ChannelRow, 'global_start_ms' | 'clock_offset_ms'>) {
  return c.global_start_ms ?? 0;
}

export function assetData<T = Record<string, unknown>>(a: Pick<MediaAssetRow, 'data_json'>): T {
  try {
    return (a.data_json ? JSON.parse(a.data_json) : {}) as T;
  } catch {
    return {} as T;
  }
}

export function mergeAssetData(assetId: string, patch: Record<string, unknown>) {
  const a = getAsset(assetId);
  if (!a) return;
  const next = { ...assetData(a), ...patch };
  db().run('UPDATE media_assets SET data_json = ? WHERE id = ?', [JSON.stringify(next), assetId]);
}

export function isCanonicalWav(a: MediaAssetRow) {
  return (a.role === 'canonical' || a.role === 'enhanced') && a.mime === CANONICAL.mime && a.sample_rate === CANONICAL.sampleRate && (a.channels_count ?? 1) === 1;
}

/** Canonical asset for a channel (or for the meeting when audio has no channel row). */
export function canonicalAssetFor(meetingId: string, channelId: string | null): MediaAssetRow | undefined {
  const rows = listAssets(meetingId, ['canonical']);
  return channelId ? rows.find((r) => r.channel_id === channelId) : (rows.find((r) => !r.channel_id) ?? rows[0]);
}

/**
 * Make sure a canonical 16 kHz mono WAV exists for an audio asset (e.g. a recorder's original WebM).
 * Idempotent: an existing canonical child is reused.
 */
export async function ensureCanonical(asset: MediaAssetRow, signal?: AbortSignal): Promise<MediaAssetRow> {
  if (isCanonicalWav(asset)) return asset;
  const existing = db().get<MediaAssetRow>("SELECT * FROM media_assets WHERE parent_asset_id = ? AND role = 'canonical' LIMIT 1", [asset.id]);
  if (existing) return existing;
  const out = path.join(assetDir(asset.owner_id, asset.meeting_id), `${newId()}.wav`);
  await toCanonicalWav(absolutePath(asset.path), out, { signal });
  const info = readWavInfo(out);
  return registerMediaAsset({
    ownerId: asset.owner_id,
    meetingId: asset.meeting_id,
    role: 'canonical',
    mime: CANONICAL.mime,
    absPath: out,
    channelId: asset.channel_id,
    durationMs: info.durationMs,
    sampleRate: info.sampleRate,
    channelsCount: info.channels,
    parentAssetId: asset.id,
    label: 'Canonical audio',
  });
}

/** Natural pauses for an asset, cached in its data_json. */
export async function assetSilences(asset: MediaAssetRow, signal?: AbortSignal): Promise<SilenceSpan[]> {
  const cached = assetData<{ silences?: [number, number][] }>(asset).silences;
  if (cached) return cached.map(([startMs, endMs]) => ({ startMs, endMs }));
  const silences = await detectSilences(absolutePath(asset.path), { signal, durationMs: asset.duration_ms });
  mergeAssetData(asset.id, { silences: silences.map((s) => [s.startMs, s.endMs]) });
  return silences;
}

/** Precompute waveform peaks JSON next to the asset (Audio tab). */
export function ensurePeaks(asset: MediaAssetRow): string | null {
  if (asset.peaks_path) {
    try {
      if (fs.existsSync(absolutePath(asset.peaks_path))) return asset.peaks_path;
    } catch {
      /* fall through and recompute */
    }
  }
  if (!isCanonicalWav(asset)) return null;
  const abs = absolutePath(asset.path);
  const peaks = computePeaks(abs);
  const out = abs.replace(/\.wav$/i, '') + '.peaks.json';
  fs.writeFileSync(out, JSON.stringify(peaks));
  // Stored relative to the media root, like `path` (media-store resolves it with absolutePath()).
  const relFromRoot = path.join(path.dirname(asset.path), path.basename(out));
  db().run('UPDATE media_assets SET peaks_path = ? WHERE id = ?', [relFromRoot, asset.id]);
  return relFromRoot;
}

export function sha256File(file: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const h = crypto.createHash('sha256');
    fs.createReadStream(file)
      .on('data', (d) => h.update(d))
      .on('error', reject)
      .on('end', () => resolve(h.digest('hex')));
  });
}

/** Files above this size are hashed as a stream (CS-03 registerAsset reads the whole file into memory). */
const IN_MEMORY_HASH_LIMIT = 256 * 1024 * 1024;

/**
 * registerAsset() for media of any size (multi-GB imports). Small files go through CS-03's registerAsset;
 * large ones get the same row + lineage edges with a streamed sha256.
 */
export async function registerMediaAsset(input: Parameters<typeof registerAsset>[0]): Promise<MediaAssetRow> {
  const size = fs.statSync(input.absPath).size;
  if (size <= IN_MEMORY_HASH_LIMIT) return registerAsset(input);
  const id = input.id ?? newId();
  const hash = await sha256File(input.absPath);
  const rel = path.relative(mediaRoot(), input.absPath);
  db().run(
    `INSERT INTO media_assets (id, meeting_id, owner_id, channel_id, role, mime, path, bytes, duration_ms, sample_rate, channels_count, sha256, label, parent_asset_id, data_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.meetingId,
      input.ownerId,
      input.channelId ?? null,
      input.role,
      input.mime,
      rel,
      size,
      input.durationMs ?? null,
      input.sampleRate ?? null,
      input.channelsCount ?? null,
      hash,
      input.label ?? null,
      input.parentAssetId ?? null,
      input.data ? JSON.stringify(input.data) : null,
      Date.now(),
    ],
  );
  if (input.meetingId) link({ kind: 'meeting', id: input.meetingId }, { kind: 'media_asset', id }, 'contains');
  if (input.parentAssetId) link({ kind: 'media_asset', id: input.parentAssetId }, { kind: 'media_asset', id }, 'derived_from');
  return getAsset(id)!;
}

/** Owner-scoped asset lookup for streaming routes. */
export function getOwnedAsset(assetId: string, ownerId: string): MediaAssetRow | undefined {
  const a = getAsset(assetId);
  if (!a || a.owner_id !== ownerId) return undefined;
  if (a.meeting_id) {
    const m = db().get<{ lifecycle_state: string; owner_id: string }>('SELECT lifecycle_state, owner_id FROM meetings WHERE id = ?', [a.meeting_id]);
    if (!m || m.owner_id !== ownerId || m.lifecycle_state === 'permanently_deleted') return undefined;
  }
  return a;
}
