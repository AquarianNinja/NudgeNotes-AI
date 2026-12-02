import { z } from 'zod';
import { publicRoute, ApiError } from '@/server/lib/http';
import { db } from '@/server/db';
import { hashPassword } from '@/server/lib/crypto';
import { env } from '@/server/config/env';
import { getUserByEmail, validatePassword, AuthError } from '@/server/services/cs01-identity/auth';
import { consumeToken, issueToken } from '@/server/services/cs01-identity/email-verification';
import { queueEmail } from '@/server/services/cs20-notify/outbox';
import { rateLimit } from '@/server/lib/rate-limit';
import { PRODUCT_NAME } from '@/lib/brand';

const Body = z.union([
  z.object({ action: z.literal('request'), email: z.string().min(3).max(320) }),
  z.object({ action: z.literal('complete'), token: z.string().min(10), password: z.string().min(1).max(200) }),
]);

export const POST = publicRoute({ body: Body }, async ({ body }) => {
  if (body.action === 'request') {
    rateLimit(`reset:${body.email.toLowerCase()}`, 5, 3600_000);
    const user = getUserByEmail(body.email);
    // Same response whether or not the account exists.
    if (user) {
      const token = issueToken({ userId: user.id, email: user.email, purpose: 'reset', ttlMs: 3600_000 });
      queueEmail({
        to: user.email,
        subject: `Reset your ${PRODUCT_NAME} password`,
        text: `Reset your password using this link (valid for 1 hour):\n\n${env().APP_URL}/reset?token=${token}`,
        kind: 'auth.reset',
        userId: user.id,
      });
    }
    return { ok: true };
  }
  const row = consumeToken(body.token, 'reset');
  if (!row?.user_id) throw new ApiError(400, 'invalid_token', 'This reset link is invalid or has expired.');
  try {
    validatePassword(body.password);
  } catch (err) {
    if (err instanceof AuthError) throw new ApiError(400, 'weak_password', 'Use at least 10 characters for your password.');
    throw err;
  }
  db().run('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [hashPassword(body.password), Date.now(), row.user_id]);
  db().run('DELETE FROM sessions WHERE user_id = ?', [row.user_id]);
  return { ok: true };
});
