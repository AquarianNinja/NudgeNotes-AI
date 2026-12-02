import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createCategory, listCategories } from '@/server/services/cs09-text/vocabulary';

/** Settings → Dictionary vocabulary categories, each with a toggle (APP01-F011, APP01-F033). */
export const GET = authed({}, async ({ user }) => ({ categories: listCategories(user.id) }));

export const POST = authed<{ name: string; description?: string | null }>(
  { body: z.object({ name: z.string().max(200), description: z.string().max(500).nullable().optional() }) },
  async ({ user, body }) => ({ id: createCategory(user.id, body) }),
);
