import 'server-only';
import { checkBudgets, estimate, resolveRoute } from '@/server/services/cs01-identity/metering';
import { aiAvailability, estimateTokens } from './gateway';
import { BASE_SYSTEM } from './guard';
import type { AiAvailabilityDTO, EstimateDTO } from '@/components/notes/types';

/**
 * Cost transparency before chargeable AI work (APP07-F022, APP01-F039.1 "switching template shows a cost
 * estimate", UF-01 cost transparency). Uses the same metering maths as authorize(), so the number the
 * user sees is the number the budget gate checks. Always labelled as an estimate.
 */
export function estimateAi(
  userId: string,
  input: { text: string; expectedOutputTokens: number; meetingId?: string | null; templateId?: string | null },
): EstimateDTO {
  const route = resolveRoute(userId, 'anthropic');
  if (!route.ok) return { available: false, reason: 'not_configured', hint: route.hint };
  const inputTokens = estimateTokens(BASE_SYSTEM + input.text) + 400;
  const outputTokens = input.expectedOutputTokens;
  const est = estimate(route.wallet, { inputTokens, outputTokens });
  const check = checkBudgets(userId, est, { meetingId: input.meetingId ?? null, templateId: input.templateId ?? null });
  return {
    available: true,
    wallet: route.wallet,
    unit: est.unit,
    amount: est.amount,
    inputTokens,
    outputTokens,
    withinBudget: check.withinBudget,
    reasons: check.reasons,
    blocked: route.wallet === 'pro' && check.available !== undefined && check.available < est.amount,
  };
}

export function availabilityFor(userId: string): AiAvailabilityDTO {
  const a = aiAvailability(userId);
  return a.available ? { available: true, wallet: a.wallet } : { available: false, hint: a.hint };
}

export const LOCAL_ONLY_HINT =
  'This meeting is Local Only, so cloud AI is off for it. On-device AI notes are not available in the web app yet (OQ-02).';
export const NO_TRANSCRIPT_HINT = 'There is no transcript yet. AI notes are generated from the transcript once it is ready.';
