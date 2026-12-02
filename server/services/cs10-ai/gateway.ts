import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type { z } from 'zod';
import { authorize, release, resolveRoute, settle, MeteringError, type Activity, type MeteringTicket, type Estimate } from '@/server/services/cs01-identity/metering';
import { BASE_SYSTEM, validateOutput, wrapUntrusted } from './guard';
import { log } from '@/server/lib/log';

/**
 * AI Generation gateway (CS-10). The only place that talks to Claude.
 * guard → metering ticket → Claude (structured output) → zod validation → output provenance checks → settle.
 */
export const AI_MODEL = 'claude-opus-5-5';
export type Effort = 'low' | 'medium' | 'high';

export class AiError extends Error {
  constructor(
    public code: 'not_configured' | 'needs_approval' | 'insufficient_credits' | 'refused' | 'truncated' | 'invalid_output' | 'provider_error' | 'rate_limited' | 'leak_detected',
    public hint: string,
    public estimate?: Estimate,
  ) {
    super(code);
  }
}

export interface UntrustedPart {
  /** e.g. 'transcript', 'calendar_agenda', 'document', 'photo_ocr' */
  source: string;
  text: string;
}

export interface GenerateInput<S extends z.ZodType> {
  userId: string;
  activity: Activity;
  meetingId?: string | null;
  jobId?: string | null;
  templateId?: string | null;
  userApproved?: boolean;
  /** Task-specific instructions (trusted, written by us or by the owner's template). */
  task: string;
  untrusted: UntrustedPart[];
  schema: S;
  effort?: Effort;
  maxTokens?: number;
  /** Expected output size used for the pre-call estimate. */
  expectedOutputTokens?: number;
  signal?: AbortSignal;
}

export function aiAvailability(userId: string) {
  const r = resolveRoute(userId, 'anthropic');
  return r.ok ? { available: true as const, wallet: r.wallet } : { available: false as const, hint: r.hint };
}

/** Rough pre-call token estimate (labelled as an estimate in the UI). */
export function estimateTokens(text: string) {
  return Math.ceil(text.length / 3.6);
}

export async function generateStructured<S extends z.ZodType>(input: GenerateInput<S>): Promise<{ data: z.infer<S>; usage: { inputTokens: number; outputTokens: number }; model: string; removedLinks: number }> {
  const userContent = [input.task, ...input.untrusted.map((p) => wrapUntrusted(p.source, p.text))].join('\n\n');
  const sourceText = input.untrusted.map((p) => p.text).join('\n');
  const inputTokens = estimateTokens(BASE_SYSTEM + userContent);
  const outputTokens = input.expectedOutputTokens ?? 2000;

  let ticket: MeteringTicket;
  try {
    ticket = authorize({
      userId: input.userId,
      activity: input.activity,
      provider: 'anthropic',
      quantities: { inputTokens, outputTokens },
      meetingId: input.meetingId,
      jobId: input.jobId,
      templateId: input.templateId,
      userApproved: input.userApproved,
    });
  } catch (err) {
    if (err instanceof MeteringError) throw new AiError(err.code, err.hint, err.estimate);
    throw err;
  }

  const client = new Anthropic({ apiKey: ticket.apiKey, maxRetries: 2 });
  try {
    const stream = client.beta.messages.stream(
      {
        model: AI_MODEL,
        max_tokens: input.maxTokens ?? 32000,
        system: BASE_SYSTEM,
        messages: [{ role: 'user', content: userContent }],
        output_config: { effort: input.effort ?? 'medium', format: betaZodOutputFormat(input.schema) },
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
      },
      { signal: input.signal },
    );
    const message = await stream.finalMessage();
    const usage = { inputTokens: message.usage.input_tokens ?? inputTokens, outputTokens: message.usage.output_tokens ?? 0 };
    settle(ticket, { ...usage, model: message.model, idempotencyKey: `ai:${message.id}` });

    if (message.stop_reason === 'refusal') throw new AiError('refused', 'The AI declined this request. Your transcript is unaffected; try a different template.');
    if (message.stop_reason === 'max_tokens') throw new AiError('truncated', 'The response was too long and was cut off. Try a shorter template or a section regeneration.');

    const text = message.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map((b) => b.text)
      .join('');
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      throw new AiError('invalid_output', 'The AI returned an unreadable result. Retry to regenerate.');
    }
    const validated = validateOutput(raw, sourceText);
    if (validated.leaked) {
      log.warn('ai.leak_detected', { activity: input.activity, meetingId: input.meetingId ?? null });
      throw new AiError('leak_detected', 'The AI output failed a security check and was discarded.');
    }
    const parsed = input.schema.safeParse(validated.value);
    if (!parsed.success) throw new AiError('invalid_output', 'The AI result did not match the expected structure. Retry to regenerate.');
    return { data: parsed.data, usage, model: message.model, removedLinks: validated.removedUrls + validated.removedEmails };
  } catch (err) {
    if (err instanceof AiError) throw err;
    release(ticket);
    if (err instanceof Anthropic.RateLimitError) throw new AiError('rate_limited', 'The AI provider is busy. Retrying automatically.');
    if (err instanceof Anthropic.AuthenticationError) throw new AiError('not_configured', 'The AI key was rejected. Check it in Settings → AI keys.');
    if (err instanceof Anthropic.APIError) throw new AiError('provider_error', 'The AI provider returned an error. Retrying automatically.');
    throw new AiError('provider_error', 'Could not reach the AI provider. Check your connection; it will retry.');
  }
}
