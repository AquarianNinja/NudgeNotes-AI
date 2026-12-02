import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteItem, getItemDetail, updateItem } from '@/server/services/cs10-ai/library';

type P = { templateId: string };
const Body = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().max(400).nullable().optional(),
  folder: z.string().max(60).nullable().optional(),
  enabled: z.boolean().optional(),
  config: z.unknown().optional(),
  expectedVersionId: z.string().nullable().optional(),
});

export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ template: getItemDetail(user.id, params.templateId) }));

/** Edit / rename / organise / enable / disable. A settings change creates a new template version (APP01-F039.1). */
export const PATCH = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({ template: updateItem(user.id, params.templateId, body) }));

/** Deleting never affects past notes: versions are kept (APP01-F039.1). */
export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  deleteItem(user.id, params.templateId);
  return { ok: true };
});
