import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { listActivity, markActivityRead, unreadActivityCount } from '@/server/services/cs18-chat/activity';

/** Activity Center (UF-02 R1): mentions, invitations, connections, shares, being added to rooms/groups. */
export const GET = authed({}, async ({ user }) => ({ items: listActivity(user.id), unread: unreadActivityCount(user.id) }));

const Body = z.object({ read: z.union([z.literal('all'), z.array(z.string().max(64)).max(200)]) });

export const POST = authed({ body: Body }, async ({ user, body }) => {
  markActivityRead(user.id, body.read);
  return { ok: true };
});
