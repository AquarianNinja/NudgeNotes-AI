import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createGroup, getOrCreateDirect, listConversations } from '@/server/services/cs18-chat/conversations';

/** UF-02 R1: conversation list (DMs, groups, Meeting Rooms) and creation of DMs / groups. */
export const GET = authed({}, async ({ user }) => ({ items: listConversations(user.id) }));

const Body = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('direct'), userId: z.string().max(64) }),
  z.object({ kind: z.literal('group'), title: z.string().max(120), memberIds: z.array(z.string().max(64)).min(1).max(49) }),
]);

export const POST = authed({ body: Body }, async ({ user, body }) => {
  const conv = body.kind === 'direct' ? getOrCreateDirect(user.id, body.userId) : createGroup({ creatorId: user.id, title: body.title, memberIds: body.memberIds });
  return { id: conv.id };
});
