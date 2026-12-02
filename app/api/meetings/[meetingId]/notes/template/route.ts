import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { setMeetingTemplate } from '@/server/services/cs10-ai/library';

type P = { meetingId: string };
const Body = z.object({ templateId: z.string().nullable() });

/** Per-meeting template override (APP01-F022). Pins the template's current version for this meeting. */
export const PUT = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const row = setMeetingTemplate(user.id, m, body.templateId);
  return { templateId: row?.id ?? null, templateVersionId: row?.current_version_id ?? null };
});
