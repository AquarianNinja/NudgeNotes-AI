import { z } from 'zod';
import { authed, notFound } from '@/server/lib/http';
import { getJob } from '@/server/services/cs05-processing/queue';
import { controlJob, jobView } from '@/server/services/cs05-processing/diagnostics';

type P = { jobId: string };

export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const j = getJob(params.jobId);
  if (!j || j.user_id !== user.id) throw notFound('Task not found');
  return { job: jobView(j) };
});

/** Prioritise / pause / resume / retry / cancel (APP01-F007.1). Final results refuse Retry (APP01-F007.5). */
const Body = z.object({ action: z.enum(['pause', 'resume', 'retry', 'cancel', 'prioritise']) });

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => ({
  job: controlJob(user.id, params.jobId, body.action),
}));
