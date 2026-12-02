import { ApiError, authed } from '@/server/lib/http';
import { isSharePart } from '@/server/services/cs15-access/config';
import { recipientMarkdown } from '@/server/services/cs15-access/content';
import { resolveViewer, viewerHeaders, viewerView } from '@/server/services/cs15-access/viewer';
import { partDecision } from '@/server/services/cs15-access/request';

type P = { shareId: string };

/** Download one shared text part as Markdown — only when the owner allowed downloads (APP07-F032 rights). */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const part = new URL(req.url).searchParams.get('part');
  if (!isSharePart(part) || part === 'audio') throw new ApiError(400, 'bad_part', 'Choose summary, notes, actions or transcript.');
  const ctx = resolveViewer(params.shareId, user);
  const d = partDecision(ctx, user, part);
  if (!d.allowed) throw new ApiError(403, 'part_not_shared', 'That part was not shared with you.');
  if (!d.rights.download) throw new ApiError(403, 'download_not_allowed', 'Downloading was not allowed by the owner.');
  const view = viewerView(ctx, user);
  const payload = view[part];
  if (!payload || payload.status !== 'ready') throw new ApiError(404, 'not_ready', 'That part is not available yet.');
  return new Response(recipientMarkdown(view, part), {
    headers: viewerHeaders({
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="shared-${part}.md"`,
    }),
  });
});
