import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { indexState, scheduleReindex } from '@/server/services/cs11-knowledge/indexer';

/** GET ?meetingId= — honest index state for in-meeting search. POST { meetingId } — rebuild that meeting's index. */
export const GET = authed({}, async ({ req, user }) => {
  const m = getOwnedMeeting(req.nextUrl.searchParams.get('meetingId') ?? '', user.id);
  return { meetingId: m.id, localOnly: !!m.local_only, state: indexState(m.id) };
});

const Body = z.object({ meetingId: z.string().min(1).max(64) });
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  const m = getOwnedMeeting(body.meetingId, user.id);
  const job = scheduleReindex(m.id, 'manual');
  return { queued: !!job, jobId: job?.id ?? null };
});
