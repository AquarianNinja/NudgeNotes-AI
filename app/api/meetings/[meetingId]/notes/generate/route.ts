import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { requestNotesGeneration } from '@/server/services/cs10-ai/notes';
import { toJobDTO } from '@/server/services/cs10-ai/runs';

type P = { meetingId: string };
const Body = z.object({ templateId: z.string().nullable().optional(), sectionKey: z.string().max(40).nullable().optional() });

/** Manual generation, regeneration, template switch (new version, APP01-F039.1) or section regeneration (APP07-F043). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const job = requestNotesGeneration(user.id, params.meetingId, { templateId: body.templateId ?? null, sectionKey: body.sectionKey ?? null });
  return { job: toJobDTO(job) };
});
