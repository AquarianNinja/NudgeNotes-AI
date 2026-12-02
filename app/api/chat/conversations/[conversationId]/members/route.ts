import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { addMembers, removeMember } from '@/server/services/cs18-chat/conversations';

type P = { conversationId: string };

const AddBody = z.object({ userIds: z.array(z.string().max(64)).min(1).max(49) });

/** Add connected people to a group, or (owner only) to a Meeting Room. */
export const POST = authed<z.infer<typeof AddBody>, P>({ body: AddBody }, async ({ params, user, body }) =>
  addMembers({ actorId: user.id, conversationId: params.conversationId, userIds: body.userIds }),
);

const RemoveBody = z.object({ userId: z.string().max(64) });

/** Leave (own id) or remove a member (owner only). */
export const DELETE = authed<z.infer<typeof RemoveBody>, P>({ body: RemoveBody }, async ({ params, user, body }) =>
  removeMember({ actorId: user.id, conversationId: params.conversationId, userId: body.userId }),
);
