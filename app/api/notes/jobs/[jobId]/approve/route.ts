import { authed } from '@/server/lib/http';
import { approveWaitingJob } from '@/server/services/cs10-ai/runs';

type P = { jobId: string };

/**
 * Approve a CS-10 task paused above budget (APP07-F022 / APP01-F022): re-queues it with userApproved:true,
 * keeping the template version it started with (APP01-F039.1). Pro credits are still enforced.
 */
export const POST = authed<undefined, P>({}, async ({ user, params }) => ({ job: approveWaitingJob(user.id, params.jobId) }));
