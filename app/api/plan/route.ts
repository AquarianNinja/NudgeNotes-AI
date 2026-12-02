import { z } from 'zod';
import { authed, ApiError } from '@/server/lib/http';
import { db } from '@/server/db';
import { env } from '@/server/config/env';
import { ensureMonthlyGrant } from '@/server/services/cs01-identity/metering';
import { wakeWaiting } from '@/server/services/cs05-processing/queue';

/**
 * Plan assignment. No billing provider is chosen yet (pricing research pending, APP01-F071), so in
 * development the operator can switch plans here; in production this endpoint is disabled.
 * Downgrades never delete data.
 */
export const POST = authed({ body: z.object({ plan: z.enum(['free', 'pro']) }) }, async ({ user, body }) => {
  if (env().NODE_ENV === 'production') throw new ApiError(403, 'billing_not_configured', 'Plan changes need a billing provider, which is not configured yet.');
  db().run('UPDATE users SET plan = ?, updated_at = ? WHERE id = ?', [body.plan, Date.now(), user.id]);
  if (body.plan === 'pro') {
    ensureMonthlyGrant(user.id);
    wakeWaiting(user.id);
  }
  return { ok: true };
});
