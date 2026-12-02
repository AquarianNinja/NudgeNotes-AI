import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { listNotifications, markRead } from '@/server/services/cs20-notify/notifications';

export const GET = authed({}, async ({ user }) => ({ items: listNotifications(user.id) }));

export const POST = authed({ body: z.object({ read: z.union([z.literal('all'), z.array(z.string())]) }) }, async ({ user, body }) => {
  markRead(user.id, body.read);
  return { ok: true };
});
