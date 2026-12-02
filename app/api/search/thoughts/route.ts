import { authed } from '@/server/lib/http';
import { parseSearchParams } from '@/server/services/cs11-knowledge/params';
import { searchThoughts } from '@/server/services/cs11-knowledge/search';

/** GET /api/search/thoughts?q= — My Thoughts search: separate, owner-only (APP07-F047, X-07). */
export const GET = authed({}, async ({ req, user }) => {
  const { q, mode } = parseSearchParams(req.nextUrl.searchParams);
  return searchThoughts(user.id, q, mode);
});
