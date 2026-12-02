import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { CopyRequest, copyMeeting, TAB_PARTS } from '@/server/services/cs16-lifecycle/copy';

type P = { meetingId: string };

const Body = CopyRequest.extend({ tab: z.enum(['summary', 'transcript', 'actions', 'all']).optional() });

/**
 * POST /api/meetings/[meetingId]/copy — Copy All / copy complete meeting as Markdown (APP01-F023,
 * F023.1) and the Cmd/Ctrl+C tab copy (F023.2). Returns text/html + text/plain for the clipboard.
 * Owner only; "Include My Thoughts" is OFF unless the owner turns it on for this copy.
 */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const parts = body.tab ? (TAB_PARTS[body.tab] as CopyRequest['parts']) : body.parts;
  return copyMeeting(user.id, params.meetingId, { ...body, parts });
});
