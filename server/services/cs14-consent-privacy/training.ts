import 'server-only';
import { db } from '@/server/db';
import { getSettings, updateSettings } from '@/server/services/cs01-identity/settings';
import { audit } from '@/server/services/cs16-lifecycle/audit';
import { detectSensitive } from './redaction/detect';

/**
 * AI-training policy (APP02-F035).
 * - Opt-in only, OFF by default on every plan. Team/Enterprise accounts never contribute (no team
 *   accounts exist in R1; the rule is enforced here for when they do).
 * - Contributions are limited to the user's own de-identified feedback and corrections.
 * - Never audio, voices or biometric data. Local Only meetings and regulated accounts are always excluded.
 * - Personal learning (dictionary, learned words — APP01-F011/F012) is not shared-model training.
 * No training pipeline exists in R1: this module is the single gate any future one must call.
 */
export const TRAINING_POLICY = {
  version: 'draft-2026-12-01',
  allowedKinds: ['feedback', 'correction'] as const,
  neverKinds: ['audio', 'voice', 'biometric', 'voice_profile', 'recording', 'transcript_raw', 'contact'] as const,
  legalStatus: 'Placeholder policy wording — pending legal review.',
};

export type ContributionKind = (typeof TRAINING_POLICY.allowedKinds)[number] | (typeof TRAINING_POLICY.neverKinds)[number];

export function trainingEligibility(userId: string) {
  const s = getSettings(userId);
  const user = db().get<{ plan: string }>('SELECT plan FROM users WHERE id = ?', [userId]);
  // Team / Enterprise plans never contribute. R1 plans are 'free' | 'pro'; anything else is excluded.
  const teamPlan = !!user && !['free', 'pro'].includes(user.plan);
  const regulated = false; // OQ-50: how regulated / organisation-managed accounts are recognised is open.
  const reasons: string[] = [];
  if (!s.aiTrainingOptIn) reasons.push('not_opted_in');
  if (teamPlan) reasons.push('team_or_enterprise');
  if (regulated) reasons.push('regulated_account');
  return { eligible: reasons.length === 0, optedIn: s.aiTrainingOptIn, reasons };
}

/** The only gate for a contribution. Audio, voice and biometric data are refused unconditionally. */
export function canContribute(userId: string, input: { kind: string; meetingId?: string | null }) {
  if (!(TRAINING_POLICY.allowedKinds as readonly string[]).includes(input.kind)) return { allowed: false, reason: 'kind_never_allowed' as const };
  const e = trainingEligibility(userId);
  if (!e.eligible) return { allowed: false, reason: e.reasons[0] as string };
  if (input.meetingId) {
    const m = db().get<{ local_only: number; owner_id: string }>('SELECT local_only, owner_id FROM meetings WHERE id = ?', [input.meetingId]);
    if (!m || m.owner_id !== userId) return { allowed: false, reason: 'not_owner' as const };
    if (m.local_only) return { allowed: false, reason: 'local_only' as const };
  }
  return { allowed: true, reason: null };
}

/** De-identify a feedback/correction text: contact details, numbers and keys are replaced. */
export function deidentify(text: string, names: string[] = []): string {
  let out = text;
  for (const d of detectSensitive(text).sort((a, b) => b.index - a.index)) out = `${out.slice(0, d.index)}[${d.kind}]${out.slice(d.index + d.text.length)}`;
  for (const n of names.filter((x) => x.trim().length > 1)) out = out.replace(new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '[name]');
  return out.replace(/\b\d{4,}\b/g, '[number]');
}

export function setTrainingOptIn(userId: string, optIn: boolean) {
  const before = getSettings(userId).aiTrainingOptIn;
  const s = updateSettings(userId, { aiTrainingOptIn: optIn });
  if (before !== optIn) audit({ userId, action: optIn ? 'privacy.training_opt_in' : 'privacy.training_opt_out', targetKind: 'user', targetId: userId, data: { policyVersion: TRAINING_POLICY.version } });
  return { ...trainingEligibility(userId), settings: { aiTrainingOptIn: s.aiTrainingOptIn } };
}
