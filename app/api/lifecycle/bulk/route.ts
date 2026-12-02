import { z } from 'zod';
import { authed, badRequest, ApiError } from '@/server/lib/http';
import { discardMeeting, requestPermanentDeletion, restoreMeeting } from '@/server/services/cs16-lifecycle/deletion';

const Body = z.object({
  action: z.enum(['discard', 'restore', 'delete']),
  meetingIds: z.array(z.string().min(1).max(64)).min(1).max(200),
  includeThoughts: z.boolean().default(false),
  confirm: z.string().optional(),
});

/** POST — bulk discard / restore / permanent deletion (APP01-F060.2). Permanent deletion needs the typed confirmation. */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  const ids = [...new Set(body.meetingIds)];
  if (body.action === 'delete') {
    if (body.confirm !== 'DELETE') throw badRequest('Type DELETE to confirm permanent deletion.');
    const r = requestPermanentDeletion(user.id, ids, { includeThoughts: body.includeThoughts });
    return { ok: true, queued: r.queued.length, restricted: r.restricted.length };
  }
  const done: string[] = [];
  const failed: { id: string; code: string }[] = [];
  for (const id of ids) {
    try {
      if (body.action === 'discard') discardMeeting(user.id, id, { includeThoughts: body.includeThoughts, reason: 'bulk' });
      else restoreMeeting(user.id, id);
      done.push(id);
    } catch (err) {
      failed.push({ id, code: err instanceof ApiError ? err.code : 'failed' });
    }
  }
  return { ok: failed.length === 0, done: done.length, failed };
});
