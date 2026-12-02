import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { suggestSensitive } from '@/server/services/cs14-consent-privacy/redaction/suggest';

type P = { meetingId: string };

const Body = z.object({ useAi: z.boolean().default(false) });

/** POST — sensitive-content suggestions (APP05-F003.1): unconfirmed, never applied automatically. */
export const POST = authed<z.infer<typeof Body>, P>({ body: Body }, async ({ user, params, body }) => suggestSensitive(user.id, params.meetingId, { useAi: body.useAi }));
