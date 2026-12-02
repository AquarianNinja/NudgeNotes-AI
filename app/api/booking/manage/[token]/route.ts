import { z } from 'zod';
import { publicRoute } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { manageCancel, manageReschedule, manageView } from '@/server/services/cs13-booking/service';
import { clientIp } from '@/server/services/cs13-booking/ip';

/** Tokenised reschedule / cancel (APP10-F003). Only the token hash is stored. */
export const GET = publicRoute<undefined, { token: string }>({}, async ({ req, params }) => {
  rateLimit(`booking-manage:${clientIp(req)}`, 60, 60_000);
  return { booking: manageView(params.token) };
});

const Body = z.discriminatedUnion('action', [z.object({ action: z.literal('cancel') }), z.object({ action: z.literal('reschedule'), startsAt: z.number().int().positive() })]);

export const POST = publicRoute<z.infer<typeof Body>, { token: string }>({ body: Body }, async ({ req, params, body }) => {
  rateLimit(`booking-manage-post:${clientIp(req)}`, 10, 60 * 60_000);
  if (body.action === 'cancel') return { booking: await manageCancel(params.token) };
  return { booking: await manageReschedule(params.token, body.startsAt) };
});
