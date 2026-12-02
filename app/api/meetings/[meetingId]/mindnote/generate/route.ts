import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { requestMindNote } from '@/server/services/cs10-ai/mindnote';
import { toJobDTO } from '@/server/services/cs10-ai/runs';

type P = { meetingId: string };
const Body = z.object({ templateId: z.string().nullable().optional() });

/** Generate / regenerate a MindNote (UF-01) after the owner saw the estimate. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({
  job: toJobDTO(requestMindNote(user.id, params.meetingId, body.templateId ?? null)),
}));
