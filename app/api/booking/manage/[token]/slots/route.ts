import { badRequest, publicRoute } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { manageSlots } from '@/server/services/cs13-booking/service';
import { clientIp } from '@/server/services/cs13-booking/ip';

/** Slots for rescheduling (the booking's own time is not counted as busy). */
export const GET = publicRoute<undefined, { token: string }>({}, async ({ req, params }) => {
  rateLimit(`booking-slots:${clientIp(req)}`, 120, 60_000);
  const sp = req.nextUrl.searchParams;
  const from = Number(sp.get('from') ?? Date.now());
  const to = Number(sp.get('to') ?? from + 7 * 24 * 3600_000);
  if (!Number.isFinite(from) || !Number.isFinite(to) || to <= from) throw badRequest('from and to are required');
  return { slots: manageSlots(params.token, from, to) };
});
