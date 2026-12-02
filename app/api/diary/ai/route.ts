import { z } from 'zod';
import { ApiError, authed } from '@/server/lib/http';
import { AiError } from '@/server/services/cs10-ai/gateway';
import { estimateDiaryAi, runDiaryAi, MAX_AI_NOTES } from '@/server/services/cs17-personal/ai';
import { toDtos } from '@/server/services/cs17-personal/notes';

/**
 * APP07-F024 optional AI organise / summarise / rewrite. Two steps, both explicit:
 * `mode: 'estimate'` (free, shows the cost) then `mode: 'run'` with `approved: true`.
 * Results are saved as new notes; originals are kept.
 */
const Body = z.object({
  mode: z.enum(['estimate', 'run']),
  action: z.enum(['organise', 'summarise', 'rewrite']),
  noteIds: z.array(z.string().max(64)).min(1).max(MAX_AI_NOTES),
  approved: z.boolean().default(false),
});

const STATUS: Record<AiError['code'], number> = {
  not_configured: 409,
  needs_approval: 402,
  insufficient_credits: 402,
  rate_limited: 429,
  refused: 422,
  truncated: 422,
  invalid_output: 502,
  leak_detected: 502,
  provider_error: 502,
};

export const POST = authed({ body: Body }, async ({ req, user, body }) => {
  if (body.mode === 'estimate') return { estimate: estimateDiaryAi(user.id, body.action, body.noteIds) };
  try {
    const r = await runDiaryAi({ ownerId: user.id, action: body.action, noteIds: body.noteIds, approved: body.approved, signal: req.signal });
    return { created: toDtos(r.created, user.id) };
  } catch (err) {
    if (err instanceof AiError) throw new ApiError(STATUS[err.code], `ai_${err.code}`, err.hint);
    throw err;
  }
});
