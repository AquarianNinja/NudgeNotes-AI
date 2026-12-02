import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { applyLocalDiarization, MAX_TURNS } from '@/server/services/cs08-speakers/diarization';

type P = { meetingId: string };

const Turn = z.object({
  startMs: z.number().min(0).max(48 * 3600_000),
  endMs: z.number().min(0).max(48 * 3600_000),
  speaker: z.string().min(1).max(16),
  confidence: z.number().min(0).max(1).nullable().optional(),
});

/**
 * APP01-F018 on-device speaker engine result → tracked transcript version. Only turns are accepted —
 * no audio features or embeddings (persistent voice data is APP07-F012, flag-gated).
 */
export const POST = authed<{ transcriptVersionId: string; engine?: string; turns: z.infer<typeof Turn>[] }, P>(
  { body: z.object({ transcriptVersionId: z.string(), engine: z.string().max(60).optional(), turns: z.array(Turn).max(MAX_TURNS) }).strict() },
  async ({ user, params, body }) =>
    applyLocalDiarization({ meetingId: params.meetingId, ownerId: user.id, actorId: user.id, transcriptVersionId: body.transcriptVersionId, engine: body.engine, turns: body.turns }),
);
