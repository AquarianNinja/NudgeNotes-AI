import { z } from 'zod';
import { publicRoute, ApiError } from '@/server/lib/http';
import { AuthError, createSession, createUser, setSessionCookie } from '@/server/services/cs01-identity/auth';
import { sendVerificationEmail } from '@/server/services/cs01-identity/email-verification';
import { rateLimit } from '@/server/lib/rate-limit';

const Body = z.object({
  email: z.email(),
  password: z.string().min(1).max(200),
  displayName: z.string().max(100).default(''),
});

// APP01-F070: account always required; creating one never turns on uploads or sharing.
export const POST = publicRoute({ body: Body }, async ({ req, body }) => {
  rateLimit(`signup:${req.headers.get('x-forwarded-for') ?? 'local'}`, 10, 3600_000);
  try {
    const userId = createUser(body);
    sendVerificationEmail(userId, body.email);
    const token = createSession(userId, req.headers.get('user-agent'));
    await setSessionCookie(token);
    return { ok: true };
  } catch (err) {
    if (err instanceof AuthError) {
      if (err.code === 'email_taken') throw new ApiError(409, 'email_taken', 'An account with this email already exists. Sign in instead.');
      if (err.code === 'weak_password') throw new ApiError(400, 'weak_password', 'Use at least 10 characters for your password.');
    }
    throw err;
  }
});
