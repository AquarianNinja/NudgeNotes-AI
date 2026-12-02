import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { FatalJobError, RetryableJobError } from '@/server/jobs/types';
import { log } from '@/server/lib/log';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { PURGE_JOB, SWEEP_JOB, runPurge, scheduleSweep, sweepDue } from './deletion';
import { ARCHIVE_JOB, buildArchive, expireArchives } from './archive';
import { ACCOUNT_PURGE_JOB, dueClosures, purgeAccount } from './closure';

/**
 * CS-16 job handlers: `lifecycle.purge` (APP01-F060.2), `lifecycle.sweep` (scheduled sweep: due
 * purges, released legal holds, expired archives, ended closure grace periods), `archive.build`
 * (APP01-F023.3) and `account.purge` (APP02-F036). All are idempotent.
 */
registerJobHandler(PURGE_JOB, async ({ job, payload, progress }) => {
  const meetingId = String(payload.meetingId ?? job.meeting_id ?? '');
  if (!meetingId) throw new FatalJobError('missing_meeting', 'No meeting was given to remove.', false);
  const res = runPurge(meetingId, { jobId: job.id, onProgress: (p, stage) => progress({ progress: p, stage }) });
  return { result: res.result };
});

registerJobHandler(SWEEP_JOB, async () => {
  let purges = 0;
  let expired = 0;
  let closures = 0;
  try {
    purges = sweepDue();
    expired = expireArchives();
    for (const userId of dueClosures()) {
      enqueue({ kind: ACCOUNT_PURGE_JOB, userId, lane: 'maintenance', payload: { userId }, idempotencyKey: `account.purge:${userId}:due`, maxAttempts: 5 });
      closures++;
    }
  } finally {
    scheduleSweep();
  }
  return { purges, expired, closures };
});

registerJobHandler(ARCHIVE_JOB, async ({ payload, progress }) => {
  try {
    const a = await buildArchive(String(payload.archiveId), (p, stage) => progress({ progress: p, stage }));
    return { archiveId: a.id, status: a.status };
  } catch (err) {
    log.errorOf('archive.job_failed', err, { archiveId: String(payload.archiveId) });
    throw new RetryableJobError('archive_failed', 'The archive could not be written. Retrying.');
  }
});

registerJobHandler(ACCOUNT_PURGE_JOB, async ({ payload, progress }) => {
  const res = purgeAccount(String(payload.userId), (p, stage) => progress({ progress: p, stage }));
  return { result: res.result };
});
