import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { changeSessionState, sessionView } from '@/server/services/cs04-capture/sessions';

type P = { sessionId: string };

/**
 * Recording state changes through the State Machine Registry (X-05, `recording` machine).
 * Devices replay these from their offline outbox in order; the server walks valid paths.
 * APP07-F016: `recording` requires a valid consent grant. APP01-F007.6: gaps are marked.
 */
const Body = z.object({
  to: z.enum(['ready', 'recording', 'paused', 'interrupted', 'saved', 'recovered', 'failed', 'cancelled']),
  tMs: z.number().min(0).max(48 * 3600_000).nullable().optional(),
  clientAtMs: z.number().nullable().optional(),
  reason: z
    .string()
    .regex(/^[a-z0-9_]{1,40}$/)
    .nullable()
    .optional(),
  channels: z
    .array(z.object({ channelId: z.string().min(1).max(64), chunkCount: z.number().int().min(0).max(1_000_000), sampleCount: z.number().int().min(0) }))
    .max(8)
    .optional(),
  gap: z
    .object({
      startMs: z.number().min(0),
      endMs: z.number().min(0).nullable().optional(),
      wallMs: z.number().min(0).nullable().optional(),
      reason: z.enum(['interruption', 'long_interruption', 'mic_muted']),
    })
    .nullable()
    .optional(),
  recovery: z.object({ incomplete: z.boolean(), missingChunks: z.number().int().min(0).optional() }).nullable().optional(),
  failure: z
    .object({ code: z.string().regex(/^[a-z0-9_]{1,40}$/) })
    .nullable()
    .optional(),
});

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const s = changeSessionState(user.id, params.sessionId, body);
  return { session: sessionView(s, user.id) };
});
