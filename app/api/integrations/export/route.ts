import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { destinationStatus, exportMeeting, listExports } from '@/server/services/cs19-integrations/exports';

const Body = z.object({
  meetingId: z.string().min(1).max(64),
  destination: z.enum(['notion', 'google_docs']),
  parts: z.array(z.enum(['summary', 'notes', 'transcript', 'actions', 'bookmarks'])).max(5).default(['summary', 'notes', 'actions']),
});

/** C-11: send a meeting document to Notion or Google Docs (explicit user action). */
export const POST = authed({ body: Body }, async ({ user, body }) => {
  rateLimit(`integration-export:${user.id}`, 10, 60_000);
  return exportMeeting(user.id, body.meetingId, body.destination, body.parts);
});

export const GET = authed({}, async ({ req, user }) => {
  const meetingId = req.nextUrl.searchParams.get('meetingId');
  if (!meetingId) throw badRequest('meetingId is required');
  getOwnedMeeting(meetingId, user.id);
  return { destinations: destinationStatus(user.id), exports: listExports(user.id, meetingId) };
});
