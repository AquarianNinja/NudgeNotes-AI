import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { resolveJoinCode } from '@/server/services/cs04-capture/join-codes';

/** Look up a join code before asking "Join this meeting as a microphone, or start a separate meeting?" (APP07-F018). */
const Body = z.object({ code: z.string().min(1).max(16) });

export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => {
  const { host, meetingTitle } = resolveJoinCode(user.id, body.code);
  return {
    hostSessionId: host.id,
    meetingId: host.meeting_id,
    title: meetingTitle,
    hostState: host.state,
    startedAt: host.started_at,
    deviceLabel: host.device_label,
  };
});
