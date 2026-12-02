import { ApiError, authed, badRequest } from '@/server/lib/http';
import { UPLOAD_CHUNK_BYTES } from '@/server/services/cs06-media/config';
import { getOwnedUpload, receiveChunk } from '@/server/services/cs06-media/uploads';

type P = { uploadId: string; seq: string };

/**
 * PUT one ≤ 8 MB chunk as the raw request body (route handlers, not server actions — those cap at 1 MB).
 * `X-Chunk-Sha256` lets the server reject corrupted chunks so the client re-sends them.
 */
export const PUT = authed<undefined, P>({}, async ({ req, user, params }) => {
  const u = getOwnedUpload(params.uploadId, user.id);
  const seq = Number(params.seq);
  if (!Number.isInteger(seq)) throw badRequest('Bad chunk number');
  const len = Number(req.headers.get('content-length') ?? 0);
  if (len > UPLOAD_CHUNK_BYTES) throw new ApiError(413, 'chunk_too_large', 'Chunks are limited to 8 MB.');
  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.byteLength > UPLOAD_CHUNK_BYTES) throw new ApiError(413, 'chunk_too_large', 'Chunks are limited to 8 MB.');
  const res = receiveChunk(u, seq, buf, req.headers.get('x-chunk-sha256'));
  return { ok: true, ...res };
});
