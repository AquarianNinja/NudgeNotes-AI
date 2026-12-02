import 'server-only';

/**
 * Central plan configuration (APP01-F071). No hard-coded prices: pricing research is pending
 * (APP02-F027..F029 are research inputs only). Allowances below are OPERATOR PLACEHOLDERS,
 * clearly labelled in the UI, and can be changed without code changes via env.
 */
export interface PlanDef {
  id: 'free' | 'pro';
  name: string;
  summary: string;
  /** App-provided cloud AI/STT (operator keys). Free plan uses on-device + BYOK only. */
  appCloud: boolean;
  /** Monthly app-credit allowance (placeholder pending pricing research). */
  monthlyCredits: number | null;
  /** Default max concurrent meeting bots (APP02-F012). */
  maxConcurrentBots: number;
  priceDisplay: string | null;
}

export const PLANS: Record<'free' | 'pro', PlanDef> = {
  free: {
    id: 'free',
    name: 'Free',
    summary: 'On-device transcription, keyword search, exports, sharing. Cloud AI through your own keys (BYOK).',
    appCloud: false,
    monthlyCredits: null,
    maxConcurrentBots: 3,
    priceDisplay: null,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    summary: 'Adds app-provided cloud transcription and AI notes with a monthly allowance.',
    appCloud: true,
    monthlyCredits: Number(process.env.NUDGE_PRO_MONTHLY_CREDITS ?? 1000),
    maxConcurrentBots: 3,
    priceDisplay: null,
  },
};

/**
 * Credit rates for the Pro wallet (placeholders pending pricing research). Units stay separate:
 * BYOK usage is recorded in the provider's own units (tokens / audio seconds), never converted to credits.
 */
export const CREDIT_RATES = {
  /** credits per 1,000 input tokens / output tokens for LLM activities */
  llmInputPer1k: Number(process.env.NUDGE_CREDITS_LLM_IN_PER_1K ?? 0.4),
  llmOutputPer1k: Number(process.env.NUDGE_CREDITS_LLM_OUT_PER_1K ?? 2),
  /** credits per audio minute for cloud transcription */
  sttPerMinute: Number(process.env.NUDGE_CREDITS_STT_PER_MIN ?? 1),
  /** credits per bot minute (reserved before joining, APP02-F009) */
  botPerMinute: Number(process.env.NUDGE_CREDITS_BOT_PER_MIN ?? 1),
};
