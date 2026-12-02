import { authed } from '@/server/lib/http';
import { computeImpact, RedactionDraft } from '@/server/services/cs14-consent-privacy/redaction/service';

type P = { meetingId: string };

/** POST — Stage 3 "Review Impact" (APP05-F003): read-only; nothing is stored or applied. */
export const POST = authed<RedactionDraft, P>({ body: RedactionDraft }, async ({ user, params, body }) => computeImpact(user.id, params.meetingId, body));
