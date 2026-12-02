import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { afterMeetingPrompt, confirmAfterMeetingShare, dismissAfterMeetingPrompt } from '@/server/services/cs15-access/after-meeting';
import type { SharePart } from '@/server/services/cs15-access/policy';

type P = { meetingId: string };

/** C-10 'Ask After Each Meeting' prompt state for the owner. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => afterMeetingPrompt(user.id, params.meetingId));

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('dismiss') }),
  z.object({
    action: z.literal('share'),
    emails: z.array(z.string().trim().max(320)).min(1).max(100),
    parts: z.array(z.string().max(32)).max(5).optional(),
    confirmed: z.boolean(),
  }),
]);

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  if (body.action === 'dismiss') {
    dismissAfterMeetingPrompt(user.id, params.meetingId);
    return { ok: true };
  }
  const result = confirmAfterMeetingShare(user.id, params.meetingId, { emails: body.emails, parts: body.parts as SharePart[] | undefined, confirmed: body.confirmed });
  return { result };
});
