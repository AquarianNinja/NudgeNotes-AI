import { authed, notFound } from '@/server/lib/http';
import { getOwnedAsset } from '@/server/services/cs06-media/assets';
import { streamAsset } from '@/server/services/cs06-media/stream';

type P = { assetId: string };

/** Owner-only media streaming with HTTP Range support (Audio tab player, seeking from timestamps). */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const a = getOwnedAsset(params.assetId, user.id);
  if (!a || !/^(audio|video)\//.test(a.mime)) throw notFound('Audio not found');
  return streamAsset(a, req, { download: req.nextUrl.searchParams.get('download') === '1' });
});

export const HEAD = GET;
