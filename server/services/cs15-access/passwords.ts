import 'server-only';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { ApiError, badRequest } from '@/server/lib/http';
import { getMasterKey, sha256, verifyPassword } from '@/server/lib/crypto';
import { SHARING_LIMITS } from './config';
import type { LinkRow } from './repo';

/**
 * APP08-F002 password-protected recaps: optional password on public links and (flag `invitation_passwords`)
 * on invitation links. Wrong attempts are counted per link/invitation with a timed lockout, so guessing
 * is bounded even across many IPs. A password NEVER replaces sign-in for invitees and NEVER unlocks more
 * than the summary on a public link — it only gates what the link already allows.
 */

export function assertPasswordAcceptable(password: string) {
  if (password.length < SHARING_LIMITS.passwordMinLength) {
    throw badRequest(`Use at least ${SHARING_LIMITS.passwordMinLength} characters for the password.`, { code: 'weak_password' });
  }
  if (password.length > 200) throw badRequest('That password is too long.');
}

type Lockable = { id: string; password_hash: string | null; password_failed: number; password_locked_until: number | null };

export function lockedUntil(row: Lockable, now = Date.now()): number | null {
  return row.password_locked_until && row.password_locked_until > now ? row.password_locked_until : null;
}

/**
 * Check a password against a share_grants / share_links row with attempt limits and lockout.
 * Throws 403 wrong_password (with attemptsLeft) or 429 password_locked (with lockedUntil).
 */
export function checkSharePassword(table: 'share_grants' | 'share_links', row: Lockable, password: string, now = Date.now()) {
  if (!row.password_hash) return;
  const locked = lockedUntil(row, now);
  if (locked) {
    throw new ApiError(429, 'password_locked', 'Too many wrong passwords. Try again later.', { lockedUntil: locked });
  }
  const ok = password.length > 0 && password.length <= 200 && verifyPassword(password, row.password_hash);
  if (ok) {
    db().run(`UPDATE ${table} SET password_failed = 0, password_locked_until = NULL WHERE id = ?`, [row.id]);
    return;
  }
  const failed = row.password_failed + 1;
  if (failed >= SHARING_LIMITS.passwordMaxAttempts) {
    const until = now + SHARING_LIMITS.passwordLockoutMs;
    db().run(`UPDATE ${table} SET password_failed = 0, password_locked_until = ?, updated_at = ? WHERE id = ?`, [until, now, row.id]);
    throw new ApiError(429, 'password_locked', 'Too many wrong passwords. Try again later.', { lockedUntil: until });
  }
  db().run(`UPDATE ${table} SET password_failed = ?, updated_at = ? WHERE id = ?`, [failed, now, row.id]);
  throw new ApiError(403, 'wrong_password', 'That password is not right.', { attemptsLeft: SHARING_LIMITS.passwordMaxAttempts - failed });
}

// ───────────── Public-link unlock proof (signed, stateless) ─────────────

function unlockKey() {
  return crypto.createHmac('sha256', getMasterKey()).update('cs15:public-link-unlock:v1').digest();
}

function sign(link: Pick<LinkRow, 'id' | 'token_hash' | 'password_version'>, exp: number) {
  return crypto.createHmac('sha256', unlockKey()).update(`${link.id}|${link.token_hash}|${link.password_version}|${exp}`).digest('base64url');
}

/**
 * Issue an unlock proof after a correct password. It is bound to the link id, the CURRENT token
 * (rotation invalidates it) and the password version (changing/removing the password invalidates it).
 */
export function issueUnlock(link: LinkRow, now = Date.now()): { value: string; maxAgeSec: number } {
  const exp = Math.min(now + SHARING_LIMITS.unlockTtlMs, link.expires_at ?? Number.MAX_SAFE_INTEGER);
  return { value: `${exp}.${sign(link, exp)}`, maxAgeSec: Math.max(1, Math.floor((exp - now) / 1000)) };
}

export function verifyUnlock(link: LinkRow, value: string | null | undefined, now = Date.now()): boolean {
  if (!value || value.length > 200) return false;
  const [expRaw, sig] = value.split('.');
  const exp = Number(expRaw);
  if (!Number.isFinite(exp) || exp <= now || !sig) return false;
  const expected = Buffer.from(sign(link, exp));
  const actual = Buffer.from(sig);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

/** Cookie name per public link token (a new token after rotation means a new, empty cookie). */
export function unlockCookieName(token: string) {
  return `nudge_pl_${sha256(token).slice(0, 16)}`;
}
