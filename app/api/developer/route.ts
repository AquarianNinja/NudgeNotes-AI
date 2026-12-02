import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { developerState, updateDeveloperSettings } from '@/server/services/cs11-knowledge/developer';

/** Developer tools state (MCP APP01-F077/F077.1 + CLI APP01-F076). Both OFF by default. */
export const GET = authed({}, async ({ user }) => developerState(user.id));

const Patch = z.object({ mcpEnabled: z.boolean().optional(), mcpCalendarResource: z.boolean().optional(), cliEnabled: z.boolean().optional() }).strict();
export const PATCH = authed<z.infer<typeof Patch>>({ body: Patch }, async ({ user, body }) => {
  if (!Object.keys(body).length) throw badRequest('Nothing to update');
  return updateDeveloperSettings(user.id, body);
});
