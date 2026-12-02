import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { cleanupNotice, meetingCleanupPrefs, setMeetingCleanupPrefs } from '@/server/services/cs09-text/cleanup';
import { listRuns } from '@/server/services/cs09-text/processing';
import { currentTranscriptVersionId } from '@/server/services/cs09-text/derive';

type P = { meetingId: string };

/** Text processing state for one meeting: clean-up prefs (global default + override), runs, stages. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => {
  const m = getOwnedMeeting(params.meetingId, user.id);
  const prefs = meetingCleanupPrefs(m.id, user.id);
  const s = getSettings(user.id);
  return {
    meetingId: m.id,
    title: m.title,
    transcriptVersionId: currentTranscriptVersionId(m.id),
    prefs,
    notice: cleanupNotice(prefs.mode, prefs.tone),
    stages: { beforeAi: s.replacementsBeforeAi, afterAi: s.replacementsAfterAi },
    ...listRuns(m.id, user.id),
  };
});

/** Per-meeting clean-up override (APP01-F034). `null` returns to your global default. */
export const PUT = authed<{ mode?: 'verbatim' | 'standard' | 'professional' | null; tone?: 'neutral' | 'formal' | 'friendly' | 'concise' | null } | null, P>(
  {
    body: z
      .object({
        mode: z.enum(['verbatim', 'standard', 'professional']).nullable().optional(),
        tone: z.enum(['neutral', 'formal', 'friendly', 'concise']).nullable().optional(),
      })
      .nullable(),
  },
  async ({ user, params, body }) => {
    setMeetingCleanupPrefs(params.meetingId, user.id, body && (body.mode || body.tone) ? body : null);
    return { prefs: meetingCleanupPrefs(params.meetingId, user.id) };
  },
);
