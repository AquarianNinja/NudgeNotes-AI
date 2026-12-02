import 'server-only';
import { checkBudgets, estimate, resolveRoute } from '@/server/services/cs01-identity/metering';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { listAssets } from '@/server/services/cs03-storage/media-store';
import { getEngine } from '@/client/transcription/engines';

/**
 * Cost estimate before chargeable transcription (APP07-F022 estimator; APP01-F071 is the source of truth).
 * Pro estimates are credits; BYOK estimates are the provider's own unit (audio seconds) — never mixed.
 * On-device engines are marked local and free.
 */
export interface TranscriptionEstimate {
  engine: string;
  local: boolean;
  audioSeconds: number;
  channels: number;
  configured: boolean;
  hint: string | null;
  wallet: 'pro' | 'byok' | null;
  unit: 'credits' | 'audio_seconds' | 'tokens' | null;
  amount: number | null;
  withinBudget: boolean;
  reasons: string[];
  /** Plain sentence for the UI. */
  summary: string;
}

export function estimateForSeconds(userId: string, engineId: string, audioSeconds: number, ctx: { meetingId?: string | null; channels?: number } = {}): TranscriptionEstimate {
  const e = getEngine(engineId);
  const base = { engine: engineId, audioSeconds: Math.round(audioSeconds), channels: ctx.channels ?? 1 };
  const minutes = Math.max(1, Math.round(audioSeconds / 60));
  if (!e) return { ...base, local: false, configured: false, hint: 'Unknown engine.', wallet: null, unit: null, amount: null, withinBudget: false, reasons: [], summary: 'Unknown engine.' };
  if (e.privacy === 'on_device' || !e.vaultProvider) {
    return { ...base, local: true, configured: true, hint: null, wallet: null, unit: null, amount: 0, withinBudget: true, reasons: [], summary: `Runs on this device — about ${minutes} min of audio, no credits used, audio stays here.` };
  }
  const route = resolveRoute(userId, e.vaultProvider);
  if (!route.ok) return { ...base, local: false, configured: false, hint: route.hint, wallet: null, unit: null, amount: null, withinBudget: false, reasons: [], summary: `${e.name} is not configured.` };
  const est = estimate(route.wallet, { audioSeconds });
  const check = checkBudgets(userId, est, { meetingId: ctx.meetingId ?? null });
  const summary =
    route.wallet === 'pro'
      ? `About ${est.amount} app credits for ${minutes} min of audio.`
      : `About ${minutes} min (${Math.round(audioSeconds)} audio seconds) billed by ${e.name} to your own key.`;
  return { ...base, local: false, configured: true, hint: null, wallet: route.wallet, unit: est.unit, amount: est.amount, withinBudget: check.withinBudget, reasons: check.reasons, summary };
}

/** Audio seconds for a meeting = the sum over channels (each channel is transcribed independently). */
export function meetingAudioSeconds(meetingId: string): { seconds: number; channels: number } {
  const canon = listAssets(meetingId, ['canonical']);
  if (canon.length) return { seconds: canon.reduce((a, c) => a + (c.duration_ms ?? 0), 0) / 1000, channels: canon.length };
  const m = getMeeting(meetingId);
  return { seconds: (m?.duration_ms ?? 0) / 1000, channels: 1 };
}

export function estimateMeeting(userId: string, meetingId: string, engineId: string) {
  const a = meetingAudioSeconds(meetingId);
  return estimateForSeconds(userId, engineId, a.seconds, { meetingId, channels: a.channels });
}
