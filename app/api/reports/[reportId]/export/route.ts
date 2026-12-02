import { authed, notFound } from '@/server/lib/http';
import { env } from '@/server/config/env';
import { reportToMarkdown, reportVersion, reportView } from '@/server/services/cs10-ai/reports';

type P = { reportId: string };

/** Cited report export as Markdown (PDF through the report page's print stylesheet). Owner only. */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const versionId = req.nextUrl.searchParams.get('versionId');
  const r = versionId ? reportVersion(user.id, params.reportId, versionId) : reportView(user.id, params.reportId).latest;
  if (!r) throw notFound('This report has not been generated yet');
  const md = reportToMarkdown(r.content, { linkBase: env().APP_URL });
  const safe = r.content.title.replace(/[^\p{L}\p{N} _-]+/gu, '').trim().slice(0, 80) || 'report';
  return new Response(md, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `attachment; filename="report.md"; filename*=UTF-8''${encodeURIComponent(safe)}.md`,
      'Cache-Control': 'private, no-store',
    },
  });
});
