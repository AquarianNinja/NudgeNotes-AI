import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { removeBookmark, updateBookmark } from '@/server/services/cs04-capture/bookmarks';

type P = { meetingId: string; anchorId: string };

const Patch = z.object({
  label: z.string().max(120).nullable().optional(),
  note: z.string().max(2000).nullable().optional(),
  tMs: z.number().min(0).optional(),
});

/** Rename / annotate / move a bookmark (APP01-F059). */
export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => ({
  bookmark: updateBookmark(user.id, params.meetingId, params.anchorId, body),
}));

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  removeBookmark(user.id, params.meetingId, params.anchorId);
  return { ok: true };
});
