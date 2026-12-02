import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { mintLiveToken } from '@/server/services/cs07-transcription/live';

const Body = z.object({
  meetingId: z.string().min(1).max(64),
  engine: z.string().min(3).max(100),
  /** Reconnects reuse the session (one metering reservation per session). */
  sessionId: z.string().max(64).nullable().optional(),
  approved: z.boolean().optional(),
});

/**
 * APP01-F006 cloud live transcript: a short-lived Deepgram token minted server-side, so the user's key never
 * reaches the browser. The token only opens the streaming socket.
 */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  rateLimitOrThrow(user.id);
  const res = await mintLiveToken({ userId: user.id, meetingId: body.meetingId, engine: body.engine, sessionId: body.sessionId ?? null, approved: body.approved });
  return res;
});

function rateLimitOrThrow(userId: string) {
  rateLimit(`live-token:${userId}`, 30, 60_000);
}
