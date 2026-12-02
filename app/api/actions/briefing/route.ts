import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { briefingConfig, briefingPreview, briefingSummary, configureBriefing } from '@/server/services/cs12-actions/briefing';

/** Personal Follow-Up Briefing (APP01-F052): GET = settings + current briefing; PUT = enable/schedule. */
export const GET = authed({}, async ({ user }) => {
  const summary = briefingSummary(user.id);
  return { config: briefingConfig(user.id), summary, preview: briefingPreview(summary) };
});

const Body = z.object({
  enabled: z.boolean(),
  rule: z
    .string()
    .regex(/^(daily|weekdays|weekly:(mon|tue|wed|thu|fri|sat|sun))@\d{2}:\d{2}$/)
    .optional(),
  email: z.boolean().optional(),
});
export const PUT = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => ({ config: configureBriefing(user.id, body) }));
