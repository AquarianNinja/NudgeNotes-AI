import fs from 'node:fs';
import { authed, notFound } from '@/server/lib/http';
import { absolutePath } from '@/server/services/cs03-storage/media-store';
import { ensurePeaks, getOwnedAsset } from '@/server/services/cs06-media/assets';

type P = { assetId: string };

/** Precomputed waveform peaks (computed once on demand for assets that predate the import pipeline). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const a = getOwnedAsset(params.assetId, user.id);
  if (!a) throw notFound('Audio not found');
  const rel = ensurePeaks(a);
  if (!rel) return Response.json({ peaks: null, reason: 'Waveform is available once the audio has been converted.' });
  const json = fs.readFileSync(absolutePath(rel), 'utf8');
  return new Response(json, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, max-age=3600' } });
});
