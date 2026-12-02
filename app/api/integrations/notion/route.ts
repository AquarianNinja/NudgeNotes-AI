import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { deleteKey, markTested, storeKey } from '@/server/services/cs01-identity/vault';
import { updateSettings } from '@/server/services/cs01-identity/settings';
import { normaliseNotionPageId, testNotionToken } from '@/server/services/cs19-integrations/exports';
import { log } from '@/server/lib/log';

const Body = z.object({
  /** Notion internal integration secret — stored sealed in the vault, never returned. */
  token: z.string().min(20).max(500).optional(),
  /** Parent page (URL or id) that exports are created under. */
  parentPage: z.string().max(500).nullable().optional(),
});

/** C-11 Notion destination: the user's own integration token (vault provider 'notion') + parent page. */
export const PUT = authed({ body: Body }, async ({ user, body }) => {
  let tokenOk: boolean | null = null;
  if (body.token) {
    const secret = body.token.trim();
    tokenOk = await testNotionToken(secret);
    if (!tokenOk) throw badRequest('Notion did not accept this token. Copy the "Internal Integration Secret" from your Notion integration.');
    storeKey(user.id, 'notion', secret, 'Notion integration');
    markTested(user.id, 'notion', true);
    log.info('integration.notion_saved', { userId: user.id });
  }
  if (body.parentPage !== undefined) {
    const id = body.parentPage ? normaliseNotionPageId(body.parentPage) : null;
    if (body.parentPage && !id) throw badRequest('Paste the Notion page link or its 32-character id.');
    updateSettings(user.id, { notionParentPageId: id });
  }
  return { ok: true, tokenOk };
});

export const DELETE = authed({}, async ({ user }) => {
  deleteKey(user.id, 'notion');
  updateSettings(user.id, { notionParentPageId: null });
  return { ok: true };
});
