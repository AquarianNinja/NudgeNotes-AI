import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createType } from '@/server/services/cs13-booking/service';
import { typeView } from '@/server/services/cs13-booking/views';
import { TypeBody } from '@/server/services/cs13-booking/schemas';

/** APP10-F003 multiple meeting types per booking page. */
export const POST = authed<z.infer<typeof TypeBody>, { pageId: string }>({ body: TypeBody }, async ({ user, params, body }) => ({ type: typeView(createType(user.id, params.pageId, body)) }));
