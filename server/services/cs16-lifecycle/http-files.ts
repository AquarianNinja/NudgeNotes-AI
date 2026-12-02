import 'server-only';
import fs from 'node:fs';
import { Readable } from 'node:stream';

/**
 * File responses for export downloads (APP01-F023), archives (APP01-F023.3) and the Redaction Studio
 * audio player (APP05-F003). Private, never cached, never sniffed; temporary files are removed once
 * streamed.
 */
export function contentDisposition(filename: string, kind: 'attachment' | 'inline' = 'attachment') {
  const ascii = filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

const PRIVATE_HEADERS = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };

export function bufferResponse(buffer: Buffer, mime: string, filename: string) {
  return new Response(new Uint8Array(buffer), {
    headers: { ...PRIVATE_HEADERS, 'Content-Type': mime, 'Content-Length': String(buffer.length), 'Content-Disposition': contentDisposition(filename) },
  });
}

export function fileResponse(input: { path: string; mime: string; filename: string; temporary?: boolean }) {
  const size = fs.statSync(input.path).size;
  const stream = fs.createReadStream(input.path);
  if (input.temporary) stream.on('close', () => fs.rm(input.path, { force: true }, () => {}));
  return new Response(Readable.toWeb(stream) as ReadableStream<Uint8Array>, {
    headers: { ...PRIVATE_HEADERS, 'Content-Type': input.mime, 'Content-Length': String(size), 'Content-Disposition': contentDisposition(input.filename) },
  });
}

/** Byte-range streaming for <audio> seeking (inline, owner only). */
export function rangeResponse(req: Request, absPath: string, mime: string) {
  const size = fs.statSync(absPath).size;
  const range = req.headers.get('range');
  const base = { ...PRIVATE_HEADERS, 'Content-Type': mime, 'Accept-Ranges': 'bytes' };
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
  if (!m || (!m[1] && !m[2])) {
    return new Response(Readable.toWeb(fs.createReadStream(absPath)) as ReadableStream<Uint8Array>, { headers: { ...base, 'Content-Length': String(size) } });
  }
  let start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  let end = m[1] && m[2] ? Number(m[2]) : size - 1;
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${size}` } });
  end = Math.min(end, size - 1);
  start = Math.max(0, start);
  return new Response(Readable.toWeb(fs.createReadStream(absPath, { start, end })) as ReadableStream<Uint8Array>, {
    status: 206,
    headers: { ...base, 'Content-Length': String(end - start + 1), 'Content-Range': `bytes ${start}-${end}/${size}` },
  });
}
