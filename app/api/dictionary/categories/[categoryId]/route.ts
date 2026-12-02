import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { categoryTerms, deleteCategory, renameCategory, setCategoryEnabled } from '@/server/services/cs09-text/vocabulary';

type P = { categoryId: string };

export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ terms: categoryTerms(user.id, params.categoryId) }));

/** Toggle any category; rename only your own. */
export const PATCH = authed<{ enabled?: boolean; name?: string; description?: string | null }, P>(
  { body: z.object({ enabled: z.boolean().optional(), name: z.string().max(200).optional(), description: z.string().max(500).nullable().optional() }) },
  async ({ user, params, body }) => {
    if (body.enabled !== undefined) setCategoryEnabled(user.id, params.categoryId, body.enabled);
    if (body.name !== undefined || body.description !== undefined) renameCategory(user.id, params.categoryId, body);
    return { ok: true };
  },
);

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  deleteCategory(user.id, params.categoryId);
  return { ok: true };
});
