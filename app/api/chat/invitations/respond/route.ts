import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { respondToInvitation } from '@/server/services/cs18-chat/connections';

/** Respond through the emailed link (token in the body, never logged). The signed-in email must match. */
const Body = z.object({ token: z.string().min(16).max(128), action: z.enum(['accept', 'decline']) });

export const POST = authed({ body: Body }, async ({ user, body }) => {
  rateLimit(`chat-invite-respond:${user.id}`, 30, 10 * 60_000);
  return respondToInvitation({ user, action: body.action, token: body.token });
});
