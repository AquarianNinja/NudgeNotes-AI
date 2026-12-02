import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { dataDir } from '@/server/config/env';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { link } from '@/server/services/cs02-core/lineage';

/**
 * Media store (CS-03). Files live under <data>/media/<owner>/<meeting|_unfiled>/<asset>.<ext>.
 * Paths are generated server-side only (never from user input). Originals are never modified
 * except by authorised redaction (APP05-F003).
 */
export type MediaRole = 'original' | 'canonical' | 'enhanced' | 'redacted' | 'extracted' | 'section' | 'photo' | 'attachment' | 'export';

export interface MediaAssetRow {
  id: string;
  meeting_id: string | null;
  owner_id: string;
  channel_id: string | null;
  role: MediaRole;
  mime: string;
  path: string;
  bytes: number;
  duration_ms: number | null;
  sample_rate: number | null;
  channels_count: number | null;
  sha256: string | null;
  peaks_path: string | null;
  label: string | null;
  parent_asset_id: string | null;
  data_json: string | null;
  created_at: number;
}

export function mediaRoot() {
  return path.join(dataDir(), 'media');
}

export function tmpDir() {
  const d = path.join(dataDir(), 'tmp');
  fs.mkdirSync(d, { recursive: true });
  return d;
}

export function assetDir(ownerId: string, meetingId: string | null) {
  const dir = path.join(mediaRoot(), ownerId, meetingId ?? '_unfiled');
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Resolve a stored relative path safely inside the media root. */
export function absolutePath(relPath: string) {
  const abs = path.resolve(mediaRoot(), relPath);
  if (!abs.startsWith(path.resolve(mediaRoot()) + path.sep)) throw new Error('Path escapes media root');
  return abs;
}

const EXT: Record<string, string> = {
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/flac': 'flac',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
  'audio/aac': 'aac',
  'audio/opus': 'opus',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'application/json': 'json',
  'text/plain': 'txt',
};

export function extFor(mime: string, fallbackName?: string) {
  if (EXT[mime]) return EXT[mime];
  const fromName = fallbackName ? path.extname(fallbackName).replace('.', '').toLowerCase() : '';
  return /^[a-z0-9]{1,5}$/.test(fromName) ? fromName : 'bin';
}

/** SHA-256 of a file read in 1 MB blocks, so multi-GB imports never load into memory (APP02-F033). */
export function hashFileSync(absPath: string): string {
  const h = crypto.createHash('sha256');
  const fd = fs.openSync(absPath, 'r');
  try {
    const buf = Buffer.allocUnsafe(1 << 20);
    let n: number;
    while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) h.update(n === buf.length ? buf : buf.subarray(0, n));
  } finally {
    fs.closeSync(fd);
  }
  return h.digest('hex');
}

export function registerAsset(input: {
  ownerId: string;
  meetingId: string | null;
  role: MediaRole;
  mime: string;
  absPath: string;
  channelId?: string | null;
  durationMs?: number | null;
  sampleRate?: number | null;
  channelsCount?: number | null;
  label?: string | null;
  parentAssetId?: string | null;
  data?: Record<string, unknown>;
  id?: string;
}): MediaAssetRow {
  const id = input.id ?? newId();
  const stat = fs.statSync(input.absPath);
  const hash = hashFileSync(input.absPath);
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
      stat.size,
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

export function getAsset(id: string) {
  return db().get<MediaAssetRow>('SELECT * FROM media_assets WHERE id = ?', [id]);
}

export function listAssets(meetingId: string, roles?: MediaRole[]) {
  const params: string[] = [meetingId];
  let sql = 'SELECT * FROM media_assets WHERE meeting_id = ?';
  if (roles?.length) {
    sql += ` AND role IN (${roles.map(() => '?').join(',')})`;
    params.push(...roles);
  }
  return db().all<MediaAssetRow>(`${sql} ORDER BY created_at`, params);
}

export function deleteAssetFile(asset: MediaAssetRow) {
  try {
    fs.rmSync(absolutePath(asset.path), { force: true });
    if (asset.peaks_path) fs.rmSync(absolutePath(asset.peaks_path), { force: true });
  } catch {
    /* already gone */
  }
}
