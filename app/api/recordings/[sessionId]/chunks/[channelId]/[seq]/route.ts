import { authed, badRequest } from '@/server/lib/http';
import { putChunk } from '@/server/services/cs04-capture/chunks';
import { CAPTURE } from '@/server/services/cs04-capture/config';
import { readRawBody } from '@/server/services/cs04-capture/http-body';

type P = { sessionId: string; channelId: string; seq: string };

/**
 * PUT one PCM16 chunk (raw body ≤ 8 MB). Idempotent per (session, channel, seq) — retries never
 * duplicate audio (APP01-F007, APP01-F007.5). Headers:
 *   x-chunk-sha256        hex sha-256 of the body
 *   x-chunk-start-sample  meeting-timeline sample index (16 kHz) of the first sample
 *   x-sample-rate         16000
 */
export const PUT = authed<undefined, P>({}, async ({ req, user, params }) => {
  const seq = Number(params.seq);
  if (!/^\d{1,7}$/.test(params.seq)) throw badRequest('Invalid chunk number');
  const body = await readRawBody(req, CAPTURE.maxChunkBytes, 'Chunk is larger than 8 MB');
  const res = putChunk({
    userId: user.id,
    sessionId: params.sessionId,
    channelId: params.channelId,
    seq,
    startSample: Number(req.headers.get('x-chunk-start-sample') ?? 'NaN'),
    sha256: (req.headers.get('x-chunk-sha256') ?? '').toLowerCase(),
    sampleRate: Number(req.headers.get('x-sample-rate') ?? CAPTURE.sampleRate),
    body,
  });
  return Response.json(res, { status: res.status === 'stored' ? 201 : 200 });
});
