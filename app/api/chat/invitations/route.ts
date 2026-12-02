import { z } from 'zod';
import { ApiError, authed } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { createInvitation } from '@/server/services/cs18-chat/connections';

/**
 * Invite by email (UF-02 R1). The emailed tokenised link works for people without an account: they
 * register first, then accept. Same response whether or not the address has an account.
 */
const Body = z.object({ email: z.email().max(254) });

export const POST = authed({ body: Body }, async ({ user, body }) => {
  // OQ-53 placeholder anti-spam: verified senders only, 20 invitations per hour.
  if (!user.emailVerified) throw new ApiError(403, 'email_unverified', 'Confirm your email address before inviting people.');
  rateLimit(`chat-invite:${user.id}`, 20, 60 * 60_000);
  return createInvitation(user, body.email);
});
