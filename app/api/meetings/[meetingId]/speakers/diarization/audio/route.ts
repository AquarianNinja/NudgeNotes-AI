import fs from 'node:fs';
import { Readable } from 'node:stream';
import { authed, notFound } from '@/server/lib/http';
import { db } from '@/server/db';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { absolutePath } from '@/server/services/cs03-storage/media-store';

type P = { meetingId: string };

/**
 * Owner-only audio for ON-DEVICE speaker detection (APP01-F018): the browser decodes it locally and
 * runs pyannote segmentation in a worker. Nothing is analysed on the server.
 */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const asset = db().get<{ path: string; mime: string; bytes: number }>(
    "SELECT path, mime, bytes FROM media_assets WHERE meeting_id = ? AND role IN ('canonical','enhanced','original','extracted') AND mime LIKE 'audio/%' ORDER BY CASE role WHEN 'canonical' THEN 0 WHEN 'enhanced' THEN 1 WHEN 'extracted' THEN 2 ELSE 3 END LIMIT 1",
    [m.id],
  );
  if (!asset) throw notFound('No audio is stored for this meeting.');
  let abs: string;
  try {
    abs = absolutePath(asset.path);
  } catch {
    throw notFound('No audio is stored for this meeting.');
  }
  if (!fs.existsSync(abs)) throw notFound('The audio file is not available.');
  const stream = Readable.toWeb(fs.createReadStream(abs)) as ReadableStream;
  return new Response(stream, {
    headers: {
      'Content-Type': asset.mime,
      'Content-Length': String(fs.statSync(abs).size),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});
