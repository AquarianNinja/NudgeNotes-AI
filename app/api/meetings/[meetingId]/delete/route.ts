import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { inventoryFor, requestPermanentDeletion } from '@/server/services/cs16-lifecycle/deletion';

type P = { meetingId: string };

/** GET — content inventory before deletion (APP01-F060.2): counts, sizes, "Not Created". */
export const GET = authed<undefined, P>({}, async ({ req, user, params }) => {
  const includeThoughts = req.nextUrl.searchParams.get('includeThoughts') === '1';
  return inventoryFor(user.id, params.meetingId, { includeThoughts });
});

/** POST — permanent deletion; requires the second, typed confirmation (APP01-F060). */
const Body = z.object({ confirm: z.string(), includeThoughts: z.boolean().default(false) });

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  if (body.confirm !== 'DELETE') throw badRequest('Type DELETE to confirm permanent deletion.');
  const r = requestPermanentDeletion(user.id, [params.meetingId], { includeThoughts: body.includeThoughts });
  return { ok: true, queued: r.queued.length, restricted: r.restricted.length };
});
