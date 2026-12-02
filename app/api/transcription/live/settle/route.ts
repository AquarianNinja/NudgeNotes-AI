import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { settleLiveSession } from '@/server/services/cs07-transcription/live';

const Body = z.object({ sessionId: z.string().min(1).max(64), audioSeconds: z.number().min(0).max(24 * 3600) });

/** Record the live session's actual audio seconds once (X-15 settle; capped by wall-clock time server-side). */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => settleLiveSession({ userId: user.id, sessionId: body.sessionId, audioSeconds: body.audioSeconds }));
