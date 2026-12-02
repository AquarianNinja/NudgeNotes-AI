import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteRule, restoreRule, updateRule } from '@/server/services/cs09-text/rules';

type P = { ruleId: string };

const Patch = z.object({
  name: z.string().max(200).optional(),
  mode: z.enum(['simple', 'regex']).optional(),
  variants: z.array(z.string().max(1000)).min(1).max(50).optional(),
  replacement: z.string().max(1000).optional(),
  caseSensitive: z.boolean().optional(),
  wholeWord: z.boolean().optional(),
  preserveCase: z.boolean().optional(),
  priority: z.number().int().min(-1000).max(1000).optional(),
  stage: z.enum(['before_ai', 'after_ai', 'both']).optional(),
  factualAck: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

/** Edit or switch a rule on/off (APP01-F030 per-rule on/off). */
export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => ({ rule: updateRule(user.id, params.ruleId, body) }));

/** Soft delete (undo with POST { action: 'restore' }). */
export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  deleteRule(user.id, params.ruleId);
  return { ok: true };
});

export const POST = authed<{ action: 'restore' }, P>({ body: z.object({ action: z.literal('restore') }) }, async ({ user, params }) => ({ rule: restoreRule(user.id, params.ruleId) }));
