import { cliRoute } from '@/server/services/cs19-integrations/cli';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { renderMeetingDocument } from '@/server/services/cs16-lifecycle/render';

/** APP01-F076 `nudge notes <id>` (summary, notes and actions as Markdown). */
export const GET = cliRoute<{ meetingId: string }>('meetings:read', async ({ params, auth }) => {
  getOwnedMeeting(params.meetingId, auth.user.id);
  const doc = await renderMeetingDocument(auth.user.id, params.meetingId, { format: 'md', parts: ['summary', 'notes', 'actions'] });
  return new Response(doc.markdown, { headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'no-store' } });
});
