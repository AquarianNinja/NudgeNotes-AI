import 'server-only';
import { cookies } from 'next/headers';
import type { NextRequest } from 'next/server';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { hashPassword, sha256, verifyPassword } from '@/server/lib/crypto';
import { env } from '@/server/config/env';
import { log } from '@/server/lib/log';

/** APP01-F070 Accounts: an account is always required; no guest mode. */
export const SESSION_COOKIE = 'nudge_session';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // sliding; offline validity is OQ-35 (client-side policy placeholder)

export interface SessionUser {
  id: string;
  email: string;
  emailDomain: string;
  displayName: string;
  plan: 'free' | 'pro';
  status: 'active' | 'closing' | 'closed';
  emailVerified: boolean;
  sessionId: string;
}

interface UserRow {
  id: string;
  email: string;
  email_domain: string;
  display_name: string;
  password_hash: string;
  plan: 'free' | 'pro';
  status: 'active' | 'closing' | 'closed';
  email_verified_at: number | null;
}

export function normaliseEmail(email: string) {
  return email.trim().toLowerCase();
}

export function emailDomain(email: string) {
  return normaliseEmail(email).split('@')[1] ?? '';
}

export class AuthError extends Error {
  constructor(public code: 'email_taken' | 'invalid_credentials' | 'weak_password' | 'account_closed') {
    super(code);
  }
}

export function validatePassword(password: string) {
  if (password.length < 10) throw new AuthError('weak_password');
}

export function createUser(input: { email: string; password: string; displayName: string }): string {
  validatePassword(input.password);
  const email = normaliseEmail(input.email);
  const existing = db().get('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) throw new AuthError('email_taken');
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO users (id, email, email_domain, display_name, password_hash, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, email, emailDomain(email), input.displayName.trim() || email.split('@')[0], hashPassword(input.password), now, now],
  );
  log.info('auth.user_created', { userId: id });
  return id;
}

export function authenticate(emailInput: string, password: string): string {
  const email = normaliseEmail(emailInput);
  const row = db().get<UserRow>('SELECT * FROM users WHERE email = ?', [email]);
  // Always run a hash comparison to keep timing uniform.
  const ok = row ? verifyPassword(password, row.password_hash) : verifyPassword(password, hashPassword('x'.repeat(12)));
  if (!row || !ok) throw new AuthError('invalid_credentials');
  if (row.status === 'closed') throw new AuthError('account_closed');
  return row.id;
}

export function createSession(userId: string, userAgent?: string | null): string {
  const token = randomToken(32);
  const now = Date.now();
  db().run(
    'INSERT INTO sessions (id, user_id, token_hash, created_at, last_seen_at, expires_at, user_agent) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [newId(), userId, sha256(token), now, now, now + SESSION_TTL_MS, userAgent?.slice(0, 200) ?? null],
  );
  return token;
}

export async function setSessionCookie(token: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env().NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function clearSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) db().run('DELETE FROM sessions WHERE token_hash = ?', [sha256(token)]);
  store.delete(SESSION_COOKIE);
}

export function userFromToken(token: string | undefined | null): SessionUser | null {
  if (!token) return null;
  const row = db().get<UserRow & { session_id: string; expires_at: number; last_seen_at: number }>(
    `SELECT u.*, s.id AS session_id, s.expires_at, s.last_seen_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`,
    [sha256(token)],
  );
  if (!row) return null;
  const now = Date.now();
  if (row.expires_at < now || row.status === 'closed') return null;
  if (now - row.last_seen_at > 60_000) {
    db().run('UPDATE sessions SET last_seen_at = ?, expires_at = ? WHERE id = ?', [now, now + SESSION_TTL_MS, row.session_id]);
  }
  return {
    id: row.id,
    email: row.email,
    emailDomain: row.email_domain,
    displayName: row.display_name,
    plan: row.plan,
    status: row.status,
    emailVerified: row.email_verified_at !== null,
    sessionId: row.session_id,
  };
}

/** Resolve the signed-in user from a request (route handlers) or from next/headers (server components). */
export async function currentUser(req?: NextRequest | Request): Promise<SessionUser | null> {
  if (req && 'cookies' in req && typeof (req as NextRequest).cookies?.get === 'function') {
    return userFromToken((req as NextRequest).cookies.get(SESSION_COOKIE)?.value);
  }
  const store = await cookies();
  return userFromToken(store.get(SESSION_COOKIE)?.value);
}

export function getUserById(id: string) {
  return db().get<UserRow>('SELECT * FROM users WHERE id = ?', [id]);
}

export function getUserByEmail(email: string) {
  return db().get<UserRow>('SELECT * FROM users WHERE email = ?', [normaliseEmail(email)]);
}
