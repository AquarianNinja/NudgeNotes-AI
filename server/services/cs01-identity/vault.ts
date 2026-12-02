import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { seal, unseal } from '@/server/lib/crypto';
import { env } from '@/server/config/env';

/**
 * Encrypted server-side key vault (APP01-F005 BYOK, APP01-F068 Part 1 + web exception, risk R-12).
 * - Keys are sealed with AES-256-GCM, bound (AAD) to owner + provider.
 * - Plaintext keys are only returned to server-side provider adapters at call time; APIs expose last4 only.
 * - Never logged; never sent to the browser.
 */
export type ProviderId = 'anthropic' | 'openai' | 'assemblyai' | 'deepgram' | 'google_stt' | 'notion' | 'recall';

const aad = (userId: string | null, provider: string) => `nudge:vault:${userId ?? 'operator'}:${provider}`;

export function storeKey(userId: string, provider: ProviderId, secret: string, label?: string) {
  const trimmed = secret.trim();
  const s = seal(trimmed, aad(userId, provider));
  const now = Date.now();
  db().run(
    `INSERT INTO provider_credentials (id, user_id, provider, label, ciphertext, iv, tag, key_version, last4, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, provider) DO UPDATE SET ciphertext = excluded.ciphertext, iv = excluded.iv, tag = excluded.tag,
       key_version = excluded.key_version, last4 = excluded.last4, label = excluded.label, updated_at = excluded.updated_at,
       last_tested_at = NULL, last_test_ok = NULL`,
    [newId(), userId, provider, label ?? null, s.ciphertext, s.iv, s.tag, s.keyVersion, trimmed.slice(-4), now, now],
  );
}

export function deleteKey(userId: string, provider: ProviderId) {
  db().run('DELETE FROM provider_credentials WHERE user_id = ? AND provider = ?', [userId, provider]);
}

/** Server-side only. Never return this value from an API route. */
export function readUserKey(userId: string, provider: ProviderId): string | null {
  const row = db().get<{ ciphertext: string; iv: string; tag: string }>(
    'SELECT ciphertext, iv, tag FROM provider_credentials WHERE user_id = ? AND provider = ?',
    [userId, provider],
  );
  if (!row) return null;
  return unseal(row, aad(userId, provider));
}

export function listKeys(userId: string) {
  return db().all<{ provider: ProviderId; label: string | null; last4: string | null; last_tested_at: number | null; last_test_ok: number | null; updated_at: number }>(
    'SELECT provider, label, last4, last_tested_at, last_test_ok, updated_at FROM provider_credentials WHERE user_id = ? ORDER BY provider',
    [userId],
  );
}

export function markTested(userId: string, provider: ProviderId, ok: boolean) {
  db().run('UPDATE provider_credentials SET last_tested_at = ?, last_test_ok = ? WHERE user_id = ? AND provider = ?', [Date.now(), ok ? 1 : 0, userId, provider]);
}

/** Operator (Pro plan) keys come from the environment only — app-owned keys never ship in clients. */
export function operatorKey(provider: ProviderId): string | null {
  const e = env();
  switch (provider) {
    case 'anthropic':
      return e.ANTHROPIC_API_KEY ?? null;
    case 'openai':
      return e.OPENAI_API_KEY ?? null;
    case 'assemblyai':
      return e.ASSEMBLYAI_API_KEY ?? null;
    case 'deepgram':
      return e.DEEPGRAM_API_KEY ?? null;
    case 'google_stt':
      return e.GOOGLE_STT_SERVICE_ACCOUNT_JSON ?? null;
    case 'recall':
      return e.RECALL_API_KEY ?? null;
    default:
      return null;
  }
}
