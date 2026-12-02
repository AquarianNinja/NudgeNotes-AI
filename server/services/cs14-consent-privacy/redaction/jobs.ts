import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { FatalJobError } from '@/server/jobs/types';
import { log } from '@/server/lib/log';
import { REDACTION_JOB, markReviewRequired, runRedactionJob } from './service';

/** `redaction.apply` (APP05-F003): full redaction of every version + audio, then verification. */
registerJobHandler(REDACTION_JOB, async ({ payload, progress, signal }) => {
  const id = String(payload.redactionId);
  try {
    const res = await runRedactionJob(id, { progress: (p, stage) => progress({ progress: p, stage }), signal });
    return { result: res.result };
  } catch (err) {
    log.errorOf('redaction.job_failed', err, { redactionId: id });
    markReviewRequired(id, 'job_failed');
    throw new FatalJobError('redaction_failed', 'The redaction could not finish. Your content stays protected; open the Redaction Studio to retry.', true);
  }
});
