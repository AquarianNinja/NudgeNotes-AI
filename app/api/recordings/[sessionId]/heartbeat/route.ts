import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getMeta, getSession, heartbeat, timelineAt } from '@/server/services/cs04-capture/sessions';

type P = { sessionId: string };

/**
 * Device heartbeat (APP01-F007.4 crash detection; R-05 clock alignment). Joined microphones read
 * the host's state and timeline from the reply so they pause, resume and stop with the meeting.
 */
const Body = z.object({
  tMs: z.number().min(0).nullable().optional(),
  clientAtMs: z.number().nullable().optional(),
  clockOffsetMs: z.number().min(-86_400_000).max(86_400_000).nullable().optional(),
  deviceState: z.enum(['recording', 'paused', 'interrupted']).nullable().optional(),
});

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const s = heartbeat(user.id, params.sessionId, body);
  const meta = getMeta(s.id);
  const hostId = meta.role === 'host' ? s.id : meta.host_session_id;
  const host = hostId ? getSession(hostId) : undefined;
  const hostMeta = hostId ? getMeta(hostId) : meta;
  const now = Date.now();
  return {
    state: s.state,
    hostState: host?.state ?? null,
    timeline: { tMs: hostMeta.tl_t_ms, serverMs: hostMeta.tl_server_ms, running: !!hostMeta.tl_running, nowMs: timelineAt(hostMeta, now) },
    serverMs: now,
  };
});
