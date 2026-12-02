import 'server-only';
import { registerJobHandler } from '@/server/jobs/registry';
import { FatalJobError } from '@/server/jobs/types';
import { JOB_KINDS } from '@/server/services/cs05-processing/pipeline';
import { indexMeeting } from './indexer';

/** CS-11 job handlers. `knowledge.index_meeting` — keyword index for one meeting (free, no AI credits; APP07-F047). */
registerJobHandler(JOB_KINDS.indexMeeting, async ({ payload, progress }) => {
  const meetingId = typeof payload.meetingId === 'string' ? payload.meetingId : null;
  if (!meetingId) throw new FatalJobError('bad_payload', 'This indexing job is missing its meeting.', false);
  progress({ stage: 'indexing', progress: null });
  const r = indexMeeting(meetingId);
  return { status: r.status, docs: r.docs };
});
