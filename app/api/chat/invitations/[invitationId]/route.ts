import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { respondToInvitation, revokeInvitation } from '@/server/services/cs18-chat/connections';

type P = { invitationId: string };

const Body = z.object({ action: z.enum(['accept', 'decline', 'revoke']) });

/** In-app response by the invitee (verified email must match) or revocation by the inviter. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ params, user, body }) => {
  if (body.action === 'revoke') {
    revokeInvitation(user.id, params.invitationId);
    return { status: 'revoked' };
  }
  return respondToInvitation({ user, action: body.action, invitationId: params.invitationId });
});
