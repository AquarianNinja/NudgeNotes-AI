import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { ownerDecision } from '@/server/services/cs13-booking/service';

const Body = z.object({ action: z.enum(['approve', 'decline', 'cancel']) });

/** APP10-F003 approval step + owner cancellation. */
export const POST = authed<z.infer<typeof Body>, { bookingId: string }>({ body: Body }, async ({ user, params, body }) => {
  const b = await ownerDecision(user.id, params.bookingId, body.action);
  return { ok: true, status: b.status };
});
