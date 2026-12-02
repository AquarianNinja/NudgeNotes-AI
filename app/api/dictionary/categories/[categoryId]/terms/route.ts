import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { addTerms, removeTerm } from '@/server/services/cs09-text/vocabulary';

type P = { categoryId: string };

/** Add words to your own category; terms that are too long are reported back, never silently dropped (APP01-F027). */
export const POST = authed<{ terms: string[] }, P>({ body: z.object({ terms: z.array(z.string().max(500)).min(1).max(500) }) }, async ({ user, params, body }) =>
  addTerms(user.id, params.categoryId, body.terms),
);

export const DELETE = authed<{ termId: string }, P>({ body: z.object({ termId: z.string() }) }, async ({ user, params, body }) => {
  removeTerm(user.id, params.categoryId, body.termId);
  return { ok: true };
});
