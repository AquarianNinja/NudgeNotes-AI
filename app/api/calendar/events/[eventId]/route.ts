import { z } from 'zod';
import { authed, badRequest, notFound } from '@/server/lib/http';
import { getEvent, updateEventPrefs } from '@/server/services/cs13-calendar/events';
import { classifyMeetingUrl } from '@/server/services/cs13-calendar/links';
import { planAutoJoin } from '@/server/services/cs13-bot/planner';

const Body = z.object({
  /** APP02-F002 per-meeting override. */
  botMode: z.enum(['default', 'send', 'skip']).optional(),
  /** APP02-F004 user override of the chosen link (allow-list still applies); null clears it. */
  linkOverride: z.string().max(2000).nullable().optional(),
  /** APP07-F017.2 pre-meeting delegation instructions (focus only — never authorise action). */
  delegationInstructions: z.string().max(2000).nullable().optional(),
});

export const PATCH = authed<z.infer<typeof Body>, { eventId: string }>({ body: Body }, async ({ user, params, body }) => {
  const ev = getEvent(user.id, params.eventId);
  if (!ev) throw notFound('Calendar event not found');
  const patch: Parameters<typeof updateEventPrefs>[2] = {};
  if (body.botMode !== undefined) patch.bot_mode = body.botMode;
  if (body.linkOverride !== undefined) {
    if (body.linkOverride) {
      const c = classifyMeetingUrl(body.linkOverride);
      if (!c.ok) throw badRequest(c.reason);
      patch.link_override = c.url;
    } else patch.link_override = null;
  }
  if (body.delegationInstructions !== undefined) patch.delegation_instructions = body.delegationInstructions?.trim() || null;
  updateEventPrefs(user.id, ev.id, patch);
  planAutoJoin(user.id);
  return { ok: true };
});
