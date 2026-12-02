import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deletePhotoMoment, updatePhotoMoment, MAX_OCR_CHARS } from '@/server/services/cs04-capture/photos';

type P = { meetingId: string; anchorId: string };

/** On-device OCR text arrives here and becomes searchable (APP13-F001, CS-11 `photo_ocr`). */
const Patch = z.object({
  ocrText: z.string().max(MAX_OCR_CHARS).nullable().optional(),
  ocrStatus: z.enum(['done', 'none']).optional(),
  label: z.string().max(120).nullable().optional(),
  tMs: z.number().min(0).nullable().optional(),
});

export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => ({
  photo: updatePhotoMoment(user.id, params.meetingId, params.anchorId, body),
}));

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  deletePhotoMoment(user.id, params.meetingId, params.anchorId);
  return { ok: true };
});
