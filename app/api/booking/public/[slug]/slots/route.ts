import { badRequest, publicRoute } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { publicSlots } from '@/server/services/cs13-booking/service';
import { clientIp } from '@/server/services/cs13-booking/ip';

/** Available slots only (free/busy) for one meeting type. */
export const GET = publicRoute<undefined, { slug: string }>({}, async ({ req, params }) => {
  rateLimit(`booking-slots:${clientIp(req)}`, 120, 60_000);
  const sp = req.nextUrl.searchParams;
  const type = sp.get('type');
  const from = Number(sp.get('from') ?? Date.now());
  const to = Number(sp.get('to') ?? from + 7 * 24 * 3600_000);
  if (!type || !Number.isFinite(from) || !Number.isFinite(to) || to <= from) throw badRequest('type, from and to are required');
  return { slots: publicSlots(params.slug, type, from, to) };
});
