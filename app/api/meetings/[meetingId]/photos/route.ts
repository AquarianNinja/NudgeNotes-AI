import { authed } from '@/server/lib/http';
import { addPhotoMoment, listPhotoMoments } from '@/server/services/cs04-capture/photos';
import { CAPTURE } from '@/server/services/cs04-capture/config';
import { readRawBody } from '@/server/services/cs04-capture/http-body';

type P = { meetingId: string };

/** Photo moments (APP13-F001). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ photos: listPhotoMoments(user.id, params.meetingId) }));

/**
 * POST the image as the raw body (JPEG/PNG/WebP ≤ 15 MB; the recorder re-encodes photos on the
 * device, which also strips location metadata). Metadata travels in headers:
 *   x-t-ms, x-client-id, x-width, x-height
 */
export const POST = authed<undefined, P>({}, async ({ req, user, params }) => {
  const bytes = await readRawBody(req, CAPTURE.maxPhotoBytes, 'Photos must be 15 MB or smaller.');
  const num = (h: string) => {
    const v = req.headers.get(h);
    return v == null || v === '' ? null : Number(v);
  };
  const photo = addPhotoMoment({
    userId: user.id,
    meetingId: params.meetingId,
    bytes,
    declaredMime: req.headers.get('content-type'),
    tMs: num('x-t-ms'),
    clientId: req.headers.get('x-client-id'),
    width: num('x-width'),
    height: num('x-height'),
  });
  return Response.json({ photo }, { status: 201 });
});
