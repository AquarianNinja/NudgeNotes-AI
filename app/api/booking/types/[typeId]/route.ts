import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteType, updateType } from '@/server/services/cs13-booking/service';
import { typeView } from '@/server/services/cs13-booking/views';
import { TypeBody } from '@/server/services/cs13-booking/schemas';

const Patch = TypeBody.partial();

export const PATCH = authed<z.infer<typeof Patch>, { typeId: string }>({ body: Patch }, async ({ user, params, body }) => ({ type: typeView(updateType(user.id, params.typeId, body)) }));

export const DELETE = authed<undefined, { typeId: string }>({}, async ({ user, params }) => {
  deleteType(user.id, params.typeId);
  return { ok: true };
});
