import 'server-only';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { sha256 } from '@/server/lib/crypto';
import { env } from '@/server/config/env';
import { queueEmail } from '@/server/services/cs20-notify/outbox';
import { PRODUCT_NAME } from '@/lib/brand';

/** Email verification + password reset tokens (stored hashed, single use, time-limited). */
export function issueToken(input: { userId?: string | null; email: string; purpose: 'verify' | 'reset'; ttlMs: number; data?: Record<string, unknown> }) {
  const token = randomToken(24);
  db().run(
    'INSERT INTO email_tokens (id, user_id, email, purpose, token_hash, data_json, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [newId(), input.userId ?? null, input.email, input.purpose, sha256(token), input.data ? JSON.stringify(input.data) : null, Date.now() + input.ttlMs, Date.now()],
  );
  return token;
}

export function consumeToken(token: string, purpose: 'verify' | 'reset') {
  const row = db().get<{ id: string; user_id: string | null; email: string; expires_at: number; used_at: number | null; data_json: string | null }>(
    'SELECT * FROM email_tokens WHERE token_hash = ? AND purpose = ?',
    [sha256(token), purpose],
  );
  if (!row || row.used_at || row.expires_at < Date.now()) return null;
  db().run('UPDATE email_tokens SET used_at = ? WHERE id = ?', [Date.now(), row.id]);
  return row;
}

export function sendVerificationEmail(userId: string, email: string) {
  const token = issueToken({ userId, email, purpose: 'verify', ttlMs: 3 * 24 * 3600_000 });
  const url = `${env().APP_URL}/verify?token=${token}`;
  queueEmail({
    to: email,
    subject: `Confirm your ${PRODUCT_NAME} email`,
    text: `Confirm your email address to finish setting up your account:\n\n${url}\n\nIf you didn't create an account, ignore this email.`,
    kind: 'auth.verify',
    userId,
  });
}

export function markVerified(userId: string) {
  db().run('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?), updated_at = ? WHERE id = ?', [Date.now(), Date.now(), userId]);
}
