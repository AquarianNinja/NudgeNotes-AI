import fs from 'node:fs';
import { Readable } from 'node:stream';
import { ApiError, authed } from '@/server/lib/http';
import { absolutePath } from '@/server/services/cs03-storage/media-store';
import { shareableAudio } from '@/server/services/cs15-access/content';
import { resolveViewer, viewerHeaders } from '@/server/services/cs15-access/viewer';
import { partDecision } from '@/server/services/cs15-access/request';

type P = { shareId: string };

/**
 * Shared audio stream (APP07-F032 part 'audio'), with Range support for seeking. Always inline and
 * no-store; the attachment form is only used when the recipient has download rights (and not online-only).
 */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const ctx = resolveViewer(params.shareId, user);
  const d = partDecision(ctx, user, 'audio');
  if (!d.allowed) throw new ApiError(403, 'part_not_shared', 'Audio was not shared with you.');
  const asset = shareableAudio(ctx.meeting.id);
  if (!asset) throw new ApiError(404, 'not_ready', 'Audio is not available yet.');
  const file = absolutePath(asset.path);
  const size = fs.statSync(file).size;
  const wantsDownload = new URL(req.url).searchParams.get('download') === '1';
  if (wantsDownload && !d.rights.download) throw new ApiError(403, 'download_not_allowed', 'Downloading was not allowed by the owner.');
  const disposition = wantsDownload ? `attachment; filename="meeting-audio.${asset.mime.split('/')[1] ?? 'audio'}"` : 'inline';
  const range = req.headers.get('range');
  const m = range ? /^bytes=(\d*)-(\d*)$/.exec(range) : null;
  if (m) {
    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    if (!(start >= 0 && start <= end && end < size)) {
      return new Response(null, { status: 416, headers: viewerHeaders({ 'Content-Range': `bytes */${size}` }) });
    }
    const body = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new Response(body, {
      status: 206,
      headers: viewerHeaders({
        'Content-Type': asset.mime,
        'Content-Length': String(end - start + 1),
        'Content-Range': `bytes ${start}-${end}/${size}`,
        'Accept-Ranges': 'bytes',
        'Content-Disposition': disposition,
      }),
    });
  }
  const body = Readable.toWeb(fs.createReadStream(file)) as ReadableStream;
  return new Response(body, {
    headers: viewerHeaders({ 'Content-Type': asset.mime, 'Content-Length': String(size), 'Accept-Ranges': 'bytes', 'Content-Disposition': disposition }),
  });
});
