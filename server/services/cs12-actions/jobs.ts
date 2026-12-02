import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { FatalJobError } from '@/server/jobs/types';
import { BRIEFING_JOB, runBriefing } from './briefing';

/** CS-12 job handlers. `briefing.followup` — Personal Follow-Up Briefing fired by the scheduler (APP01-F052). */
registerJobHandler(BRIEFING_JOB, async ({ job, payload }) => {
  if (!job.user_id) throw new FatalJobError('bad_payload', 'This briefing has no recipient.', false);
  const firedFor = typeof payload.firedFor === 'number' ? payload.firedFor : null;
  return runBriefing(job.user_id, firedFor);
});
