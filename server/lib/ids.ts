import crypto from 'node:crypto';

/** Time-ordered UUIDv7-style id (sortable by creation time). */
export function newId(): string {
  const ms = Date.now();
  const rand = crypto.randomBytes(10);
  const b = Buffer.alloc(16);
  b.writeUIntBE(ms, 0, 6); // 48-bit big-endian millisecond timestamp
  rand.copy(b, 6);
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** URL-safe random token (for sessions, links, invites). */
export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

/** Short human-friendly code (e.g. multi-device join codes). */
export function shortCode(len = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}
