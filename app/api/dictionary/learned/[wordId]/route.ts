import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { db } from '@/server/db';
import { reviewLearnedWord } from '@/server/services/cs09-text/vocabulary';
import { createRule } from '@/server/services/cs09-text/rules';

type P = { wordId: string };

/**
 * Approve / reject / remove a learned word. On approval the owner may also add a replacement rule
 * "heard as" → word (APP01-F028), so the next transcript is corrected before AI.
 */
export const POST = authed<{ decision: 'approve' | 'reject' | 'remove'; createRule?: boolean }, P>(
  { body: z.object({ decision: z.enum(['approve', 'reject', 'remove']), createRule: z.boolean().optional() }) },
  async ({ user, params, body }) => {
    const row = db().get<{ word: string; heard_as: string | null }>('SELECT word, heard_as FROM learned_words WHERE id = ? AND user_id = ?', [params.wordId, user.id]);
    reviewLearnedWord(user.id, params.wordId, body.decision);
    let ruleId: string | null = null;
    if (body.decision === 'approve' && body.createRule && row?.heard_as && row.heard_as.toLowerCase() !== row.word.toLowerCase()) {
      ruleId = createRule(user.id, { name: row.word, mode: 'simple', variants: [row.heard_as], replacement: row.word, preserveCase: false }).id;
    }
    return { ok: true, ruleId };
  },
);
