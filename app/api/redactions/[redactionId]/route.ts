import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { getRedaction, retryRedaction } from '@/server/services/cs14-consent-privacy/redaction/service';

type P = { redactionId: string };

/** GET — Stage 5 "Review Status" (APP05-F003): status, job progress and verification counts. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ redaction: getRedaction(user.id, params.redactionId) }));

const Body = z.object({ action: z.literal('retry') });

/** POST { action: 'retry' } — re-run a redaction that needs review (content stays protected meanwhile). */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params }) => ({ redaction: retryRedaction(user.id, params.redactionId) }));
