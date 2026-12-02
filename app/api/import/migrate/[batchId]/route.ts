import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getJob } from '@/server/services/cs05-processing/queue';
import { batchView, commitMigration, getOwnedBatch } from '@/server/services/cs06-media/migration/studio';

type P = { batchId: string };

/** Batch progress (bulk progress + resumable: re-commit continues with the remaining items). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const b = getOwnedBatch(params.batchId, user.id);
  const job = b.job_id ? getJob(b.job_id) : undefined;
  return {
    batch: batchView(b.id, user.id),
    job: job ? { id: job.id, status: job.status, progress: job.progress, stage: job.stage, hint: job.last_error_hint } : null,
  };
});

const Group = z.object({ project: z.string().trim().max(80).nullable().optional(), client: z.string().trim().max(80).nullable().optional() });
const Body = z.object({
  itemIds: z.array(z.string().max(64)).max(500),
  groups: z.record(z.string(), Group).optional(),
  requestId: z.string().min(8).max(64),
});

export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => {
  const res = commitMigration({ ownerId: user.id, batchId: params.batchId, itemIds: body.itemIds, groups: body.groups, requestId: body.requestId });
  return { jobId: res.jobId, batch: batchView(params.batchId, user.id) };
});
