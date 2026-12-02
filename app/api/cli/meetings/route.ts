import { cliRoute } from '@/server/services/cs19-integrations/cli';
import { listMeetings, parseTags } from '@/server/services/cs02-core/meetings';

/** APP01-F076 `nudge meetings list`. */
export const GET = cliRoute('meetings:read', async ({ req, auth }) => {
  const sp = req.nextUrl.searchParams;
  const limit = Math.min(200, Math.max(1, Number(sp.get('limit') ?? 20) || 20));
  const items = listMeetings(auth.user.id, { limit, q: sp.get('q') ?? undefined });
  return {
    items: items.map((m) => ({ id: m.id, title: m.title, source: m.source, status: m.status, startedAt: m.started_at, durationMs: m.duration_ms, tags: parseTags(m) })),
  };
});
