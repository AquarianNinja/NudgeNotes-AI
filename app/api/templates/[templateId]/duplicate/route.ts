import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { duplicateItem } from '@/server/services/cs10-ai/library';

type P = { templateId: string };
const Body = z.object({ name: z.string().trim().max(120).optional() });

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({ template: duplicateItem(user.id, params.templateId, body.name) }));
