import { authed, badRequest, notFound } from '@/server/lib/http';
import { absolutePath } from '@/server/services/cs03-storage/media-store';
import { getOwnedAsset, isCanonicalWav } from '@/server/services/cs06-media/assets';
import { readWavSlice } from '@/server/services/cs06-media/wav';

type P = { assetId: string };

const MAX_SLICE_MS = 20 * 60_000;

/**
 * A time range of a canonical WAV as its own small WAV file. Used for phased on-device transcription of
 * long meetings, so the browser never has to decode hours of audio at once (APP02-F033).
 */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const a = getOwnedAsset(params.assetId, user.id);
  if (!a || !isCanonicalWav(a)) throw notFound('Audio not found');
  const sp = req.nextUrl.searchParams;
  const startMs = Math.max(0, Number(sp.get('startMs') ?? 0));
  const endMs = Math.min(a.duration_ms ?? Number.MAX_SAFE_INTEGER, Number(sp.get('endMs') ?? startMs + MAX_SLICE_MS));
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) throw badRequest('Invalid range');
  if (endMs - startMs > MAX_SLICE_MS) throw badRequest('Ranges are limited to 20 minutes');
  const buf = readWavSlice(absolutePath(a.path), startMs, endMs);
  return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'audio/wav', 'Cache-Control': 'private, no-store', 'Content-Length': String(buf.length) } });
});
