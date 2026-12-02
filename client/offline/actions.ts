'use client';

import { enqueueOutbox, findOutbox, newLocalId } from './db';
import { uploadAgent } from './uploader';

/**
 * Recorder actions that must survive being offline: each is written to the on-device outbox first
 * (that is the confirmed state change that triggers feedback), then sent with an idempotent client id.
 */
export async function queueBookmark(recKey: string, tMs: number, label?: string | null) {
  const clientId = newLocalId();
  await enqueueOutbox({ recKey, kind: 'bookmark', payload: { tMs: Math.round(tMs), label: label ?? null, clientId, source: 'web' } });
  uploadAgent.kick();
  return clientId;
}

export async function queueThought(recKey: string, body: string, tMs: number | null) {
  const clientId = newLocalId();
  await enqueueOutbox({ recKey, kind: 'thought', payload: { body, tMs: tMs == null ? null : Math.round(tMs), clientId } });
  uploadAgent.kick();
  return clientId;
}

export async function queuePhoto(recKey: string, blob: Blob, meta: { tMs: number | null; width: number; height: number }) {
  const clientId = newLocalId();
  const item = await enqueueOutbox({ recKey, kind: 'photo', blob, payload: { clientId, tMs: meta.tMs == null ? null : Math.round(meta.tMs), width: meta.width, height: meta.height } });
  uploadAgent.kick();
  return item.id;
}

export async function queuePhotoOcr(recKey: string, photoItemId: string, ocrText: string) {
  const photo = await findOutbox(photoItemId);
  await enqueueOutbox({
    recKey,
    kind: 'photo_ocr',
    payload: { photoItemId, anchorId: photo?.done ? (photo.resultId ?? null) : null, ocrText: ocrText.slice(0, 20_000) },
  });
  uploadAgent.kick();
}
