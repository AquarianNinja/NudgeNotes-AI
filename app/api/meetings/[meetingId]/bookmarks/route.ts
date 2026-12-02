import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { addBookmark, listBookmarks } from '@/server/services/cs04-capture/bookmarks';

type P = { meetingId: string };

/**
 * Bookmarks (APP01-F059) as Anchors (X-06). POST without `tMs` uses the live meeting timeline,
 * so a remote (e.g. a future Watch client) can tap-to-bookmark without knowing the position.
 */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ bookmarks: listBookmarks(user.id, params.meetingId) }));

const Body = z.object({
  tMs: z.number().min(0).nullable().optional(),
  label: z.string().max(120).nullable().optional(),
  clientId: z.string().max(64).nullable().optional(),
  source: z.enum(['web', 'watch', 'api']).optional(),
});

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({
  bookmark: addBookmark({ userId: user.id, meetingId: params.meetingId, tMs: body.tMs, label: body.label, clientId: body.clientId, source: body.source }),
}));
