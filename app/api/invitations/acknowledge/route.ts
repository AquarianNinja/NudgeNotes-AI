import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { acknowledgeRemoved } from '@/server/services/cs15-access/grants';

const Body = z.object({ grantId: z.string().max(64) });

/** Recipient dismisses an "access removed" notice in Shared with me. */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  acknowledgeRemoved(user.id, body.grantId);
  return { ok: true };
});
