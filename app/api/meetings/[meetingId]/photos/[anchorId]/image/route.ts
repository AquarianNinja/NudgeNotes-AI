import fs from 'node:fs';
import { authed } from '@/server/lib/http';
import { photoFile } from '@/server/services/cs04-capture/photos';

type P = { meetingId: string; anchorId: string };

/** Owner-only photo bytes (private cache; recipients never reach this route). */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const f = photoFile(user.id, params.meetingId, params.anchorId);
  const etag = f.sha256 ? `"${f.sha256.slice(0, 32)}"` : null;
  if (etag && req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: { ETag: etag } });
  const data = await fs.promises.readFile(f.absPath);
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': f.mime,
      'Content-Length': String(data.length),
      'Cache-Control': 'private, max-age=3600',
      'Cross-Origin-Resource-Policy': 'same-origin',
      ...(etag ? { ETag: etag } : {}),
    },
  });
});
