import { z } from 'zod';
import { publicRoute, ApiError } from '@/server/lib/http';
import { authenticate, AuthError, createSession, setSessionCookie } from '@/server/services/cs01-identity/auth';
import { rateLimit } from '@/server/lib/rate-limit';

const Body = z.object({ email: z.string().min(3).max(320), password: z.string().min(1).max(200) });

export const POST = publicRoute({ body: Body }, async ({ req, body }) => {
  rateLimit(`signin:${body.email.toLowerCase()}`, 10, 15 * 60_000);
  try {
    const userId = authenticate(body.email, body.password);
    const token = createSession(userId, req.headers.get('user-agent'));
    await setSessionCookie(token);
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthError) {
      if (err.code === 'account_closed') throw new ApiError(403, 'account_closed', 'This account has been closed.');
      throw new ApiError(401, 'invalid_credentials', 'Email or password is incorrect.');
    }
    throw err;
  }
});
