import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { previewRule } from '@/server/services/cs09-text/replacements';
import { REPLACEMENT_LIMITS } from '@/lib/text/replace-engine';

const Body = z.object({
  rule: z.object({
    id: z.string().optional(),
    name: z.string().max(200),
    mode: z.enum(['simple', 'regex']),
    variants: z.array(z.string().max(1000)).max(50),
    replacement: z.string().max(1000),
    caseSensitive: z.boolean().optional(),
    wholeWord: z.boolean().optional(),
    preserveCase: z.boolean().optional(),
    priority: z.number().int().min(-1000).max(1000).optional(),
    stage: z.enum(['before_ai', 'after_ai', 'both']).optional(),
    factualAck: z.boolean().optional(),
  }),
  sample: z.string().max(REPLACEMENT_LIMITS.maxPreviewChars),
});

/** Live preview + validation + conflicts for a draft rule (APP01-F030). Runs regex only in the sandbox. Nothing is saved. */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => previewRule(user.id, { ...body.rule, name: body.rule.name || 'This rule' }, body.sample));
