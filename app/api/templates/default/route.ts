import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { setDefaultTemplate } from '@/server/services/cs10-ai/library';

const Body = z.object({ type: z.enum(['note', 'mindnote', 'report']), templateId: z.string() });

/** Global default (APP01-F022). Applies to meetings created from now on only (APP01-F039.1). */
export const PUT = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  setDefaultTemplate(user.id, body.type, body.templateId);
  return { ok: true };
});
