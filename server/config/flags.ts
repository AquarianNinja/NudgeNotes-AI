import 'server-only';
import { db } from '@/server/db';
import { env } from './env';

/**
 * Feature flags + release gates (T-1.2). Legally gated capability ships dark until its gate passes.
 * - RG-01 prompt-injection resistance (APP01-F048) blocks production release.
 * - RG-02 biometric sign-off (APP07-F012) blocks persistent voice profiles / returning-speaker recognition.
 */
export const FLAG_DEFAULTS = {
  /** APP07-F012 cross-meeting recognition. Requires RG-02 in production. */
  biometric_recognition: { enabled: false, gate: 'RG-02' as const, req: 'APP07-F012' },
  /** APP07-F016 Rule C standing consent — only after formal legal/privacy approval. */
  standing_consent: { enabled: false, gate: null, req: 'APP07-F016' },
  /** APP10-F003 booking payments — provider undecided (OQ-55). */
  booking_payments: { enabled: false, gate: null, req: 'APP10-F003' },
  /** APP08-F002 password on invitation links (optional; public links always support it). */
  invitation_passwords: { enabled: true, gate: null, req: 'APP08-F002' },
} as const;

export type FlagKey = keyof typeof FLAG_DEFAULTS;
export type GateKey = 'RG-01' | 'RG-02';

export function gatePassed(key: GateKey): boolean {
  return db().get<{ status: string }>('SELECT status FROM release_gates WHERE key = ?', [key])?.status === 'passed';
}

export function gateStatus() {
  return db().all<{ key: GateKey; status: 'blocked' | 'passed'; evidence: string | null; updated_at: number }>('SELECT * FROM release_gates ORDER BY key');
}

export function flagEnabled(key: FlagKey): boolean {
  const def = FLAG_DEFAULTS[key];
  const row = db().get<{ enabled: number }>('SELECT enabled FROM feature_flags WHERE key = ?', [key]);
  const on = row ? row.enabled === 1 : def.enabled;
  if (!on) return false;
  // A gated flag can never be on in production while its gate is blocked.
  if (def.gate && env().NODE_ENV === 'production' && !gatePassed(def.gate)) return false;
  return true;
}

export function setFlag(key: FlagKey, enabled: boolean, note?: string) {
  db().run(
    `INSERT INTO feature_flags (key, enabled, note, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(key) DO UPDATE SET enabled = excluded.enabled, note = excluded.note, updated_at = excluded.updated_at`,
    [key, enabled ? 1 : 0, note ?? null, Date.now()],
  );
}
