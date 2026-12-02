import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { blockUser, unblockUser } from '@/server/services/cs18-chat/connections';

/** Block / unblock (OQ-53 placeholder rules). */
const Body = z.object({ userId: z.string().max(64) });

export const POST = authed({ body: Body }, async ({ user, body }) => {
  blockUser(user.id, body.userId);
  return { ok: true };
});

export const DELETE = authed({ body: Body }, async ({ user, body }) => {
  unblockUser(user.id, body.userId);
  return { ok: true };
});
