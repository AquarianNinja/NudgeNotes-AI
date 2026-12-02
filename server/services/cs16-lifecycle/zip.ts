import 'server-only';
import fs from 'node:fs';
import archiver from 'archiver';

/** ZIP writer (APP01-F023 complete package, APP01-F023.3 account archive). Streams to disk. */
export type ZipEntry = { name: string; data: Buffer | string } | { name: string; path: string };

export async function writeZip(outPath: string, entries: ZipEntry[] | AsyncIterable<ZipEntry>, onEntry?: (n: number) => void): Promise<number> {
  const output = fs.createWriteStream(outPath);
  const zip = archiver('zip', { zlib: { level: 6 } });
  const finished = new Promise<void>((resolve, reject) => {
    output.on('close', () => resolve());
    output.on('error', reject);
    zip.on('error', reject);
    zip.on('warning', (err: NodeJS.ErrnoException) => {
      if (err.code !== 'ENOENT') reject(err);
    });
  });
  zip.pipe(output);
  let n = 0;
  for await (const e of entries as AsyncIterable<ZipEntry>) {
    if ('path' in e) {
      if (fs.existsSync(e.path)) zip.file(e.path, { name: e.name });
    } else {
      zip.append(typeof e.data === 'string' ? Buffer.from(e.data, 'utf8') : e.data, { name: e.name });
    }
    onEntry?.(++n);
  }
  await zip.finalize();
  await finished;
  return fs.statSync(outPath).size;
}

/** Safe file/folder name: no path separators, reserved characters or control characters. */
export function safeName(s: string, max = 120) {
  const cleaned = s
    .normalize('NFC')
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .trim();
  const reserved = /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(cleaned) ? `_${cleaned}` : cleaned;
  return (reserved || 'untitled').slice(0, max).trim();
}
