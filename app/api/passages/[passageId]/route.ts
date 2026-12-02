import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { removePassage, updatePassage } from '@/server/services/cs11-knowledge/passages';

type P = { passageId: string };
const Patch = z.object({ label: z.string().trim().max(120).nullable().optional(), note: z.string().trim().max(2000).nullable().optional() });

export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => ({ passage: updatePassage(user.id, params.passageId, body) }));
export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  removePassage(user.id, params.passageId);
  return { ok: true };
});
