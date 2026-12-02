import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { runClueSuggestions } from './clues';

/** APP07-F008: speakers.suggest ({ meetingId, transcriptVersionId, force?, userApproved? }). Waits honestly when AI is not configured. */
registerJobHandler(JOB_KINDS.speakerSuggestions, async ({ job, payload, progress, signal }) => {
  progress({ progress: null, stage: 'Finding speaker names' });
  return runClueSuggestions({
    meetingId: String(payload.meetingId),
    transcriptVersionId: String(payload.transcriptVersionId),
    jobId: job.id,
    signal,
    force: payload.force === true,
    userApproved: payload.userApproved === true ? true : undefined,
  });
});
