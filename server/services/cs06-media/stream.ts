import 'server-only';
import fs from 'node:fs';
import { Readable } from 'node:stream';
import type { MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { absolutePath } from '@/server/services/cs03-storage/media-store';

/**
 * HTTP Range streaming for media assets (Audio tab player, seeking). Pure range parsing is exported for
 * tests. Responses are private (owner-checked by the route) and never cached by shared caches.
 */
export function parseRange(header: string | null, size: number): { start: number; end: number } | 'unsatisfiable' | null {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  let start: number;
  let end: number;
  if (m[1] === '') {
    const suffix = Number(m[2]);
    if (suffix <= 0) return 'unsatisfiable';
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (start >= size || start > end) return 'unsatisfiable';
  return { start, end };
}

export function streamAsset(asset: MediaAssetRow, req: Request, opts: { download?: boolean } = {}): Response {
  const abs = absolutePath(asset.path);
  let size: number;
  try {
    size = fs.statSync(abs).size;
  } catch {
    return Response.json({ error: { code: 'media_missing', message: 'This audio file is no longer available.' } }, { status: 410 });
  }
  const etag = asset.sha256 ? `"${asset.sha256.slice(0, 32)}"` : undefined;
  const base: Record<string, string> = {
    'Content-Type': asset.mime,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=0, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    ...(etag ? { ETag: etag } : {}),
    ...(opts.download ? { 'Content-Disposition': `attachment; filename="audio-${asset.id.slice(0, 8)}.${asset.mime.split('/')[1] ?? 'bin'}"` } : {}),
  };
  if (etag && req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: base });
  const range = parseRange(req.headers.get('range'), size);
  if (range === 'unsatisfiable') return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${size}` } });
  const head = req.method === 'HEAD';
  if (!range) {
    const body = head ? null : (Readable.toWeb(fs.createReadStream(abs)) as unknown as ReadableStream<Uint8Array>);
    return new Response(body, { status: 200, headers: { ...base, 'Content-Length': String(size) } });
  }
  const length = range.end - range.start + 1;
  const body = head ? null : (Readable.toWeb(fs.createReadStream(abs, { start: range.start, end: range.end })) as unknown as ReadableStream<Uint8Array>);
  return new Response(body, { status: 206, headers: { ...base, 'Content-Length': String(length), 'Content-Range': `bytes ${range.start}-${range.end}/${size}` } });
}
