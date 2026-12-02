import { authed } from '@/server/lib/http';
import { parseSearchParams } from '@/server/services/cs11-knowledge/params';
import { topicTimeline } from '@/server/services/cs11-knowledge/search';

/** GET /api/search/timeline?q= — Topic History Timeline across the user's meetings (APP07-F047). */
export const GET = authed({}, async ({ req, user }) => {
  const { q, mode, filters } = parseSearchParams(req.nextUrl.searchParams);
  return topicTimeline(user.id, q, mode, filters);
});
