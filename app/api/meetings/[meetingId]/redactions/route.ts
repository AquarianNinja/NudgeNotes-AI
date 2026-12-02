import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { AuthoriseBody, authoriseRedaction, listRedactions } from '@/server/services/cs14-consent-privacy/redaction/service';

type P = { meetingId: string };

/** GET — this meeting's redactions (privacy-safe: ranges, counts, statuses). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => ({ redactions: listRedactions(user.id, params.meetingId) }));

/**
 * POST — Stage 4 "Authorise" (APP05-F003): password re-entry + explicit acknowledgement. Only an
 * authenticated owner request reaches this; transcript text, chat or AI can never trigger it.
 */
export const POST = authed<z.infer<typeof AuthoriseBody>, P>({ body: AuthoriseBody }, async ({ user, params, body }) => authoriseRedaction(user.id, params.meetingId, body));
