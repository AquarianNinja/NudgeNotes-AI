import { authed } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { parseSearchParams } from '@/server/services/cs11-knowledge/params';
import { searchInMeeting, searchLibrary, type SearchOptions } from '@/server/services/cs11-knowledge/search';
import { enqueueStaleReindexes } from '@/server/services/cs11-knowledge/indexer';
import { listSharedWithMe } from '@/server/services/cs15-access/grants';
import type { SessionUser } from '@/server/services/cs01-identity/auth';

/**
 * GET /api/search — keyword search (APP07-F047, APP02-F019/F020). Free: no AI credits.
 * ?q= &mode=approximate|exact &source=phone,bot,shared… &kind=transcript,notes… &tag= &from= &to= &speaker= &meetingId= &speakerId=
 */
function sharedContext(user: SessionUser): SearchOptions['shared'] {
  try {
    const items = listSharedWithMe(user).shared;
    const grant = new Map(items.map((s) => [s.meetingId, s.grantId]));
    return { meetingIds: [...grant.keys()], href: (meetingId) => (grant.has(meetingId) ? `/v/${grant.get(meetingId)}` : '/shared') };
  } catch (err) {
    // Sharing unavailable → no shared candidates (never widen access on failure).
    log.errorOf('search.shared_context_failed', err, { userId: user.id });
    return { meetingIds: [], href: () => '/shared' };
  }
}

export const GET = authed({}, async ({ req, user }) => {
  const { q, mode, filters, meetingId } = parseSearchParams(req.nextUrl.searchParams);
  const updating = enqueueStaleReindexes(user.id);
  const shared = q ? sharedContext(user) : undefined;
  const res = meetingId ? searchInMeeting(user.id, meetingId, { q, mode, filters, shared }) : searchLibrary(user.id, { q, mode, filters, shared });
  return { ...res, updating };
});
