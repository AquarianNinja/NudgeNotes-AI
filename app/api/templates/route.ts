import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createItem, duplicateItem, listLibrary } from '@/server/services/cs10-ai/library';
import { LIBRARY_TYPES, blankConfig, type LibraryType } from '@/components/notes/template-config';

const Body = z.object({
  type: z.enum(LIBRARY_TYPES),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(400).nullable().optional(),
  folder: z.string().max(60).nullable().optional(),
  config: z.unknown().optional(),
  fromTemplateId: z.string().optional(),
});

/** Template and Prompt Library (X-08, APP01-F039). */
export const GET = authed({}, async ({ req, user }) => {
  const type = req.nextUrl.searchParams.get('type');
  const t = (LIBRARY_TYPES as readonly string[]).includes(type ?? '') ? (type as LibraryType) : undefined;
  return { templates: listLibrary(user.id, { type: t, enabledOnly: req.nextUrl.searchParams.get('enabled') === '1' }) };
});

/** Create (blank or with config) or duplicate (fromTemplateId). */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  if (body.fromTemplateId) return { template: duplicateItem(user.id, body.fromTemplateId, body.name) };
  return {
    template: createItem(user.id, { type: body.type, name: body.name, description: body.description, folder: body.folder, config: body.config ?? blankConfig(body.type) }),
  };
});
