import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { detectMeetingLink, PLATFORM_LABEL } from '@/server/services/cs13-calendar/links';

const Body = z.object({ url: z.string().max(2000).optional(), text: z.string().max(20_000).optional() });

/** APP02-F004 preview for Paste Meeting Link: which link the bot would follow, passcode, and rejected links with reasons. */
export const POST = authed({ body: Body }, async ({ body }) => {
  const r = detectMeetingLink({ overrideUrl: body.url?.trim() || null, description: body.text ?? null });
  return {
    chosen: r.chosen ? { url: r.chosen.url, platform: r.chosen.platform, platformLabel: PLATFORM_LABEL[r.chosen.platform], passcode: r.chosen.passcode } : null,
    candidates: r.candidates.map((c) => ({ url: c.url, platformLabel: PLATFORM_LABEL[c.platform] })),
    rejected: r.rejected,
    reason: r.reason,
  };
});
