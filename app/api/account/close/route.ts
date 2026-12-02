import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { clearSession } from '@/server/services/cs01-identity/auth';
import { requestClosure } from '@/server/services/cs16-lifecycle/closure';

const Body = z.object({ password: z.string().min(1).max(200), confirm: z.string() });

/**
 * POST /api/account/close — request account closure (APP02-F036). Password re-entry + typed
 * confirmation. Starts the 30-day grace period, revokes access immediately and signs out.
 */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  rateLimit(`account-close:${user.id}`, 5, 15 * 60_000);
  if (body.confirm !== 'CLOSE') throw badRequest('Type CLOSE to confirm.');
  const status = requestClosure(user.id, body.password);
  await clearSession();
  return { ok: true, ...status };
});
