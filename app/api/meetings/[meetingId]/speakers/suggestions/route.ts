import { z } from 'zod';
import { authed, notFound } from '@/server/lib/http';
import { requestClueRun } from '@/server/services/cs08-speakers/clues';
import { suggestContactMatches } from '@/server/services/cs08-speakers/contacts';
import { currentTranscriptVersionId } from '@/server/services/cs09-text/derive';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';

type P = { meetingId: string };

/**
 * Run naming sources on demand: conversation clues (APP07-F008, cloud AI — metered, waits honestly
 * when not configured) or private-contact matching (APP07-F003.1, owner side only).
 */
export const POST = authed<{ action: 'run_clues' | 'match_contacts' }, P>(
  { body: z.object({ action: z.enum(['run_clues', 'match_contacts']) }) },
  async ({ user, params, body }) => {
    getOwnedMeeting(params.meetingId, user.id);
    if (body.action === 'match_contacts') return suggestContactMatches(user.id, params.meetingId);
    const v = currentTranscriptVersionId(params.meetingId);
    if (!v) throw notFound('This meeting has no transcript yet');
    const job = requestClueRun(params.meetingId, user.id, v);
    return { jobId: job.id, status: job.status };
  },
);
