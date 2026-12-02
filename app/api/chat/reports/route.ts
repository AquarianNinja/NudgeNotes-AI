import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { reportUser } from '@/server/services/cs18-chat/connections';

/** Report a person or message (OQ-53 placeholder: stored for operator review; optional block). */
const Body = z.object({
  userId: z.string().max(64),
  reason: z.enum(['spam', 'harassment', 'inappropriate', 'other']),
  conversationId: z.string().max(64).nullish(),
  messageId: z.string().max(64).nullish(),
  block: z.boolean().default(false),
});

export const POST = authed({ body: Body }, async ({ user, body }) => {
  rateLimit(`chat-report:${user.id}`, 20, 60 * 60_000);
  return reportUser({ reporterId: user.id, ...body });
});
