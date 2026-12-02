import { ApiError } from '@/server/lib/http';
import { cliRoute } from '@/server/services/cs19-integrations/cli';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { renderMeetingDocument, type DocFormat, type DocPart } from '@/server/services/cs16-lifecycle/render';

const FORMATS: DocFormat[] = ['md', 'txt', 'html'];
const PARTS: DocPart[] = ['summary', 'notes', 'transcript', 'actions', 'bookmarks'];

/** APP01-F076 `nudge export <id> --format md` (text formats; Word/PDF stay in the app's export module). */
export const GET = cliRoute<{ meetingId: string }>('export:read', async ({ req, params, auth }) => {
  getOwnedMeeting(params.meetingId, auth.user.id);
  const sp = req.nextUrl.searchParams;
  const format = (sp.get('format') ?? 'md') as DocFormat;
  if (!FORMATS.includes(format)) throw new ApiError(400, 'bad_format', 'Supported formats: md, txt, html.');
  const parts = (sp.get('parts') ?? 'summary,notes,actions,transcript').split(',').filter((p): p is DocPart => PARTS.includes(p as DocPart));
  const doc = await renderMeetingDocument(auth.user.id, params.meetingId, { format, parts });
  return new Response(new Uint8Array(doc.buffer), {
    headers: { 'Content-Type': doc.mime, 'Content-Disposition': `attachment; filename="${doc.filename.replace(/[^\w.\- ]/g, '_')}"`, 'Cache-Control': 'no-store' },
  });
});
