import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { discardMeeting } from '@/server/services/cs16-lifecycle/deletion';

type P = { meetingId: string };

/**
 * POST /api/meetings/[meetingId]/discard — move to Recently Discarded (APP01-F060, F060.1, F060.2).
 * The UI shows the mandatory confirmation first. Empty body is valid (MeetingHeader, short-recording prompt).
 */
const Body = z.object({
  includeThoughts: z.boolean().optional(),
  reason: z.enum(['user', 'short_recording']).optional(),
});

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const r = discardMeeting(user.id, params.meetingId, { includeThoughts: body?.includeThoughts, reason: body?.reason ?? 'user' });
  return { ok: true, state: r.state, purgeAfter: r.purgeAfter, revokedShares: r.revoked };
});
