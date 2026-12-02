import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deletePage, updatePage } from '@/server/services/cs13-booking/service';
import { pageView } from '@/server/services/cs13-booking/views';
import { PageBody } from '@/server/services/cs13-booking/schemas';

const Patch = PageBody.partial();

export const PATCH = authed<z.infer<typeof Patch>, { pageId: string }>({ body: Patch }, async ({ user, params, body }) => ({ page: pageView(updatePage(user.id, params.pageId, body)) }));

export const DELETE = authed<undefined, { pageId: string }>({}, async ({ user, params }) => {
  deletePage(user.id, params.pageId);
  return { ok: true };
});
