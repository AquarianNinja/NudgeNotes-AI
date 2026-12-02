import { authed } from '@/server/lib/http';
import { createPage, listPages } from '@/server/services/cs13-booking/service';
import { pageView, schedulerCapabilities } from '@/server/services/cs13-booking/views';
import { PageBody } from '@/server/services/cs13-booking/schemas';

/** APP10-F003 owner booking pages. */
export const GET = authed({}, async ({ user }) => ({ pages: listPages(user.id).map(pageView), capabilities: schedulerCapabilities(user.id) }));

export const POST = authed({ body: PageBody }, async ({ user, body }) => ({ page: pageView(createPage(user.id, body)) }));
