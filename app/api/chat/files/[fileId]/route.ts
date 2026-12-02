import fs from 'node:fs';
import { authed } from '@/server/lib/http';
import { fileForDownload, INLINE_SAFE } from '@/server/services/cs18-chat/files';

type P = { fileId: string };

/**
 * Download a chat file — requires current membership of its conversation (404 otherwise).
 * Only known image types may render inline; everything else is a forced download with a sandbox CSP,
 * so an uploaded HTML/SVG file can never execute in the app's origin.
 */
export const GET = authed<undefined, P>({}, async ({ req, params, user }) => {
  const f = fileForDownload(params.fileId, user.id);
  const data = await fs.promises.readFile(f.absPath);
  const inline = req.nextUrl.searchParams.get('inline') === '1' && INLINE_SAFE.has(f.mime);
  const encoded = encodeURIComponent(f.name);
  const ascii = f.name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': INLINE_SAFE.has(f.mime) ? f.mime : 'application/octet-stream',
      'Content-Length': String(data.byteLength),
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="${ascii}"; filename*=UTF-8''${encoded}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; sandbox",
    },
  });
});
