import { z } from 'zod';
import { authed, ApiError } from '@/server/lib/http';
import { db } from '@/server/db';
import { hashPassword, verifyPassword } from '@/server/lib/crypto';
import { getUserById } from '@/server/services/cs01-identity/auth';
import { sendVerificationEmail } from '@/server/services/cs01-identity/email-verification';
import { rateLimit } from '@/server/lib/rate-limit';

const Body = z.object({
  displayName: z.string().trim().min(1).max(100).optional(),
  resendVerification: z.boolean().optional(),
  currentPassword: z.string().max(200).optional(),
  newPassword: z.string().max(200).optional(),
});

export const POST = authed({ body: Body }, async ({ user, body }) => {
  if (body.displayName) {
    db().run('UPDATE users SET display_name = ?, updated_at = ? WHERE id = ?', [body.displayName, Date.now(), user.id]);
  }
  if (body.resendVerification) {
    rateLimit(`verify:${user.id}`, 5, 3600_000);
    if (!user.emailVerified) sendVerificationEmail(user.id, user.email);
  }
  if (body.newPassword !== undefined) {
    const row = getUserById(user.id);
    if (!row || !body.currentPassword || !verifyPassword(body.currentPassword, row.password_hash)) {
      throw new ApiError(400, 'invalid_password', 'Your current password is incorrect.');
    }
    if (body.newPassword.length < 10) throw new ApiError(400, 'weak_password', 'Use at least 10 characters.');
    db().run('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?', [hashPassword(body.newPassword), Date.now(), user.id]);
    db().run('DELETE FROM sessions WHERE user_id = ? AND id != ?', [user.id, user.sessionId]);
  }
  return { ok: true };
});
