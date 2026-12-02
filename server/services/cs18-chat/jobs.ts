import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { RETENTION_JOB, sweepRetention } from './retention';

/** CS-18 job handlers. `chat.retention` is a daily per-user sweep scheduled when a retention limit is set (OQ-54). */
registerJobHandler(RETENTION_JOB, async ({ job }) => {
  if (!job.user_id) return { purged: 0 };
  return sweepRetention(job.user_id);
});
