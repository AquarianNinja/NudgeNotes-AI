import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { approvePartial, cancelImport, getOwnedImport, importView } from '@/server/services/cs06-media/imports';

type P = { importId: string };

export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ import: importView(getOwnedImport(params.importId, user.id)) }));

const Body = z.object({ action: z.enum(['approve_partial', 'cancel']) });

/**
 * Approve a partial transcript with labelled gaps (APP02-F033), or cancel: an unfinished upload is
 * discarded server-side (temp file removed); a processing job is cancelled (the original file is kept).
 */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const r = getOwnedImport(params.importId, user.id);
  if (body.action === 'approve_partial') {
    if (!r.meeting_id) throw badRequest('This import has no meeting yet');
    approvePartial(r.meeting_id, user.id);
  } else {
    cancelImport(r.id, user.id);
  }
  return { import: importView(getOwnedImport(params.importId, user.id)) };
});
