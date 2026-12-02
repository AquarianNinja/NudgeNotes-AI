import 'server-only';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { env, dataDir } from '@/server/config/env';

/** sha256 hex — used to store only hashes of tokens (sessions, invites, links). */
export function sha256(input: string | Buffer): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

// ── Password hashing (scrypt, timing-safe compare) — APP01-F070 ──
const SCRYPT_N = 1 << 15;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEYLEN = 64;
const MAXMEM = 128 * 1024 * 1024;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, KEYLEN, { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P, maxmem: MAXMEM });
  return ['scrypt', SCRYPT_N, SCRYPT_R, SCRYPT_P, salt.toString('base64'), hash.toString('base64')].join('$');
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, n, r, p, saltB64, hashB64] = stored.split('$');
  if (scheme !== 'scrypt' || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = crypto.scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: MAXMEM,
  });
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

// ── Master key (vault + media encryption) — APP01-F068 web key vault ──
let masterKey: Buffer | null = null;
export function getMasterKey(): Buffer {
  if (masterKey) return masterKey;
  const fromEnv = env().NUDGE_MASTER_KEY;
  if (fromEnv) {
    masterKey = Buffer.from(fromEnv, 'base64');
  } else {
    // Development convenience: generated once into the data dir (never committed).
    // Production must set NUDGE_MASTER_KEY.
    if (env().NODE_ENV === 'production') throw new Error('NUDGE_MASTER_KEY must be set in production');
    const file = path.join(dataDir(), 'master.key');
    if (fs.existsSync(file)) {
      masterKey = Buffer.from(fs.readFileSync(file, 'utf8').trim(), 'base64');
    } else {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      masterKey = crypto.randomBytes(32);
      fs.writeFileSync(file, masterKey.toString('base64'), { mode: 0o600 });
    }
  }
  if (masterKey.length !== 32) throw new Error('NUDGE_MASTER_KEY must be 32 bytes (base64)');
  return masterKey;
}

export interface Sealed {
  ciphertext: string;
  iv: string;
  tag: string;
  keyVersion: number;
}

/** AES-256-GCM seal with associated data (binds the ciphertext to its owner + provider). */
export function seal(plaintext: string, aad: string): Sealed {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getMasterKey(), iv);
  cipher.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return { ciphertext: ct.toString('base64'), iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), keyVersion: 1 };
}

export function unseal(sealed: Pick<Sealed, 'ciphertext' | 'iv' | 'tag'>, aad: string): string {
  const decipher = crypto.createDecipheriv('aes-256-gcm', getMasterKey(), Buffer.from(sealed.iv, 'base64'));
  decipher.setAAD(Buffer.from(aad));
  decipher.setAuthTag(Buffer.from(sealed.tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(sealed.ciphertext, 'base64')), decipher.final()]).toString('utf8');
}
