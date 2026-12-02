import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { runCorrections, undoRun } from '@/server/services/cs09-text/processing';

type P = { meetingId: string; runId: string };

/** Correction history for one run (APP01-F031): rule, line, before → after. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({
  corrections: runCorrections(params.meetingId, user.id, params.runId).map((c) => ({
    id: c.id,
    segKey: c.seg_key,
    location: c.location,
    ruleId: c.rule_id,
    before: c.before_text,
    after: c.after_text,
  })),
}));

/** Undo (a new version restoring the run's input; history is never rewritten). */
export const POST = authed<{ action: 'undo' }, P>({ body: z.object({ action: z.literal('undo') }) }, async ({ user, params }) => undoRun(params.meetingId, user.id, params.runId));
