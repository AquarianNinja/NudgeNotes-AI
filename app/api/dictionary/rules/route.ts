import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createRule, listRules } from '@/server/services/cs09-text/rules';
import { conflictsFor } from '@/server/services/cs09-text/replacements';
import { validateRule } from '@/lib/text/replace-engine';

const RuleBody = z.object({
  name: z.string().max(200),
  mode: z.enum(['simple', 'regex']),
  variants: z.array(z.string().max(1000)).min(1).max(50),
  replacement: z.string().max(1000),
  caseSensitive: z.boolean().optional(),
  wholeWord: z.boolean().optional(),
  preserveCase: z.boolean().optional(),
  priority: z.number().int().min(-1000).max(1000).optional(),
  stage: z.enum(['before_ai', 'after_ai', 'both']).optional(),
  factualAck: z.boolean().optional(),
  enabled: z.boolean().optional(),
});

/** Personal word-replacement rules (APP01-F028..F031) with conflict detection and per-rule warnings. */
export const GET = authed({}, async ({ user }) => {
  const rules = listRules(user.id);
  return {
    rules: rules.map((r) => ({ ...r, warnings: validateRule(r).warnings })),
    conflicts: await conflictsFor(rules),
  };
});

export const POST = authed<z.infer<typeof RuleBody>>({ body: RuleBody }, async ({ user, body }) => ({ rule: createRule(user.id, body) }));
