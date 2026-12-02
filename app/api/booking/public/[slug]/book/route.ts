import { z } from 'zod';
import { publicRoute } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { book } from '@/server/services/cs13-booking/service';
import { clientIp } from '@/server/services/cs13-booking/ip';

const Body = z.object({
  type: z.string().min(1).max(48),
  startsAt: z.number().int().positive(),
  name: z.string().min(1).max(100),
  email: z.string().min(3).max(200),
  timezone: z.string().min(1).max(64),
  answers: z.record(z.string().max(32), z.string().max(2000)).optional(),
  /** Honeypot (spam limit) — real people never see or fill this field. */
  website: z.string().max(200).optional(),
});

/** Create a booking (APP10-F003). Spam limits: per-IP and per-page rate limits, honeypot, per-email daily cap. */
export const POST = publicRoute<z.infer<typeof Body>, { slug: string }>({ body: Body }, async ({ req, params, body }) => {
  rateLimit(`booking-create:ip:${clientIp(req)}`, 10, 60 * 60_000);
  rateLimit(`booking-create:page:${params.slug.toLowerCase()}`, 60, 60 * 60_000);
  return book(params.slug, body);
});
