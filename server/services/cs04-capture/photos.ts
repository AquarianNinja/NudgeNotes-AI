import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { ApiError, badRequest, notFound } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { createAnchor, updateAnchor, type AnchorRow } from '@/server/services/cs02-core/anchors';
import { removeEdgesFor } from '@/server/services/cs02-core/lineage';
import { absolutePath, assetDir, deleteAssetFile, extFor, getAsset, registerAsset } from '@/server/services/cs03-storage/media-store';
import { indexDocs, removeDocs } from '@/server/services/cs11-knowledge/index-writer';
import { CAPTURE } from './config';
import { findClientOp, saveClientOp } from './client-ops';
import { liveTimelineMs } from './bookmarks';

/**
 * Photo moments (APP13-F001, T-4.9): user-taken photos (whiteboards, slides) pinned to the meeting
 * timeline as Anchors with on-device OCR text, searchable through the knowledge index
 * (`photo_ocr`). The photo is a media asset with lineage meeting → asset → anchor, so redaction
 * (APP05-F003) and deletion reach it. Not video.
 */
export const PHOTO_MIMES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type PhotoMime = (typeof PHOTO_MIMES)[number];
export const MAX_OCR_CHARS = 20_000;

export interface PhotoMomentDto {
  id: string;
  meetingId: string;
  tMs: number | null;
  label: string | null;
  ocrText: string | null;
  ocrStatus: 'pending' | 'done' | 'none';
  mime: string;
  bytes: number;
  width: number | null;
  height: number | null;
  createdAt: number;
}

function sniffMime(buf: Buffer): PhotoMime | null {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function parseData(a: AnchorRow): { ocrStatus?: PhotoMomentDto['ocrStatus']; width?: number; height?: number } {
  try {
    return a.data_json ? JSON.parse(a.data_json) : {};
  } catch {
    return {};
  }
}

function toDto(a: AnchorRow): PhotoMomentDto {
  const asset = a.media_asset_id ? getAsset(a.media_asset_id) : undefined;
  const d = parseData(a);
  return {
    id: a.id,
    meetingId: a.meeting_id!,
    tMs: a.t_ms,
    label: a.label,
    ocrText: a.ocr_text,
    ocrStatus: a.ocr_text ? 'done' : (d.ocrStatus ?? 'pending'),
    mime: asset?.mime ?? 'image/jpeg',
    bytes: asset?.bytes ?? 0,
    width: d.width ?? null,
    height: d.height ?? null,
    createdAt: a.created_at,
  };
}

function indexOcr(a: AnchorRow) {
  if (a.ocr_text?.trim()) {
    indexDocs([{ kind: 'photo_ocr', id: a.id, meetingId: a.meeting_id, ownerId: a.owner_id, title: a.label ?? 'Photo moment', body: a.ocr_text, tMs: a.t_ms }]);
  } else {
    removeDocs('photo_ocr', [a.id]);
  }
}

export function addPhotoMoment(input: {
  userId: string;
  meetingId: string;
  bytes: Buffer;
  declaredMime?: string | null;
  tMs?: number | null;
  label?: string | null;
  clientId?: string | null;
  width?: number | null;
  height?: number | null;
}): PhotoMomentDto {
  const meeting = getOwnedMeeting(input.meetingId, input.userId);
  const prior = findClientOp(input.userId, input.clientId, 'photo');
  if (prior) {
    const a = db().get<AnchorRow>('SELECT * FROM anchors WHERE id = ? AND owner_id = ?', [prior, input.userId]);
    if (a) return toDto(a);
  }
  if (!input.bytes.length) throw badRequest('The photo is empty.');
  if (input.bytes.length > CAPTURE.maxPhotoBytes) throw new ApiError(413, 'photo_too_large', 'Photos must be 15 MB or smaller.');
  const mime = sniffMime(input.bytes);
  if (!mime) throw new ApiError(415, 'unsupported_image', 'Use a JPEG, PNG or WebP photo.');
  let tMs = input.tMs ?? null;
  if (tMs == null) tMs = liveTimelineMs(meeting.id, input.userId);
  if (tMs != null && (!Number.isFinite(tMs) || tMs < 0)) throw badRequest('Invalid timestamp');

  const assetId = newId();
  const abs = path.join(assetDir(input.userId, meeting.id), `${assetId}.${extFor(mime)}`);
  fs.writeFileSync(abs, input.bytes);
  const anchor = db().tx(() => {
    registerAsset({ id: assetId, ownerId: input.userId, meetingId: meeting.id, role: 'photo', mime, absPath: abs, label: 'Photo moment' });
    const a = createAnchor({
      ownerId: input.userId,
      meetingId: meeting.id,
      type: 'photo_moment',
      tMs: tMs == null ? null : Math.round(tMs),
      label: input.label?.trim().slice(0, 120) || null,
      mediaAssetId: assetId,
      targetKind: 'media_asset',
      targetId: assetId,
      data: { ocrStatus: 'pending', width: input.width ?? null, height: input.height ?? null },
    });
    saveClientOp(input.userId, input.clientId, 'photo', a.id);
    return a;
  });
  return toDto(anchor);
}

function ownedPhoto(userId: string, meetingId: string, anchorId: string) {
  const a = db().get<AnchorRow>("SELECT * FROM anchors WHERE id = ? AND owner_id = ? AND meeting_id = ? AND type = 'photo_moment'", [anchorId, userId, meetingId]);
  if (!a) throw notFound('Photo not found');
  return a;
}

export function listPhotoMoments(userId: string, meetingId: string): PhotoMomentDto[] {
  getOwnedMeeting(meetingId, userId, { includeDiscarded: true });
  return db()
    .all<AnchorRow>("SELECT * FROM anchors WHERE meeting_id = ? AND owner_id = ? AND type = 'photo_moment' ORDER BY COALESCE(t_ms, 0), created_at", [meetingId, userId])
    .map(toDto);
}

/** OCR runs on the device (tesseract.js); the text arrives here and becomes searchable. */
export function updatePhotoMoment(userId: string, meetingId: string, anchorId: string, patch: { ocrText?: string | null; ocrStatus?: 'done' | 'none'; label?: string | null; tMs?: number | null }) {
  getOwnedMeeting(meetingId, userId);
  const a = ownedPhoto(userId, meetingId, anchorId);
  const p: Parameters<typeof updateAnchor>[2] = {};
  if (patch.ocrText !== undefined) {
    const text = patch.ocrText?.replace(/\r\n/g, '\n').trim() ?? '';
    if (text.length > MAX_OCR_CHARS) throw badRequest(`Recognised text is too long (max ${MAX_OCR_CHARS} characters).`);
    p.ocr_text = text || null;
  }
  if (patch.label !== undefined) p.label = patch.label?.trim().slice(0, 120) || null;
  if (patch.tMs !== undefined) {
    if (patch.tMs != null && (!Number.isFinite(patch.tMs) || patch.tMs < 0)) throw badRequest('Invalid timestamp');
    p.t_ms = patch.tMs == null ? null : Math.round(patch.tMs);
  }
  db().tx(() => {
    updateAnchor(a.id, userId, p);
    if (patch.ocrText !== undefined || patch.ocrStatus) {
      const d = parseData(a);
      const status = patch.ocrStatus ?? (p.ocr_text ? 'done' : 'none');
      db().run('UPDATE anchors SET data_json = ? WHERE id = ?', [JSON.stringify({ ...d, ocrStatus: status }), a.id]);
    }
    indexOcr(ownedPhoto(userId, meetingId, anchorId));
  });
  return toDto(ownedPhoto(userId, meetingId, anchorId));
}

export function deletePhotoMoment(userId: string, meetingId: string, anchorId: string) {
  getOwnedMeeting(meetingId, userId, { includeDiscarded: true });
  const a = ownedPhoto(userId, meetingId, anchorId);
  const asset = a.media_asset_id ? getAsset(a.media_asset_id) : undefined;
  db().tx(() => {
    removeDocs('photo_ocr', [a.id]);
    db().run('DELETE FROM anchors WHERE id = ? AND owner_id = ?', [a.id, userId]);
    removeEdgesFor({ kind: 'anchor', id: a.id });
    if (asset) {
      db().run('DELETE FROM media_assets WHERE id = ?', [asset.id]);
      removeEdgesFor({ kind: 'media_asset', id: asset.id });
    }
  });
  if (asset) deleteAssetFile(asset);
}

export function photoFile(userId: string, meetingId: string, anchorId: string) {
  getOwnedMeeting(meetingId, userId, { includeDiscarded: true });
  const a = ownedPhoto(userId, meetingId, anchorId);
  const asset = a.media_asset_id ? getAsset(a.media_asset_id) : undefined;
  if (!asset || asset.owner_id !== userId) throw notFound('Photo not found');
  return { absPath: absolutePath(asset.path), mime: asset.mime, bytes: asset.bytes, sha256: asset.sha256 };
}
