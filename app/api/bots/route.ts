import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { db } from '@/server/db';
import { CONSENT_WORDING } from '@/server/services/cs14-consent-privacy/consent-gate';
import { standingConsentAvailable } from '@/server/services/cs14-consent-privacy/consent-gate';
import { botView, concurrencyLimit, listBots, scheduleBot, webhooksConfigured } from '@/server/services/cs13-bot/service';
import { botRoute } from '@/server/services/cs13-bot/credits';
import { getSettings } from '@/server/services/cs01-identity/settings';

/** Bot Center (APP07-F017.2): active, scheduled and recent bots + bot-related pending charges (APP02-F009). */
export const GET = authed({}, async ({ user }) => {
  const bots = listBots(user.id).map(botView);
  const route = botRoute(user.id);
  const pending = db().all<{ id: string; amount: number; unit: string; reason: string; meeting_id: string | null; created_at: number }>(
    "SELECT id, amount, unit, reason, meeting_id, created_at FROM pending_charges WHERE user_id = ? AND status = 'awaiting_approval' AND reason LIKE 'bot_overage:%' ORDER BY created_at DESC",
    [user.id],
  );
  return {
    bots,
    limit: concurrencyLimit(user.id),
    activeCount: bots.filter((b) => ['joining', 'waiting', 'recording'].includes(b.state)).length,
    pendingCharges: pending.map((p) => ({ id: p.id, amount: p.amount, unit: p.unit, minutes: Number(p.reason.split(':')[1] ?? 0), meetingId: p.meeting_id, createdAt: p.created_at })),
    available: route.ok,
    unavailableHint: route.ok ? null : route.hint,
    webhooks: webhooksConfigured(),
    standingConsent: standingConsentAvailable(),
    consent: { version: CONSENT_WORDING.version, botNotice: CONSENT_WORDING.botNotice, recording: CONSENT_WORDING.recording, legalStatus: CONSENT_WORDING.legalStatus },
    defaultBotName: getSettings(user.id).botName,
  };
});

const Body = z
  .object({
    eventId: z.string().min(1).max(64).optional(),
    /** Paste Meeting Link (meetings not on the calendar) or a link override for a calendar event. */
    meetingUrl: z.string().max(2000).optional(),
    title: z.string().max(200).optional(),
    startsAt: z.number().int().positive().optional(),
    durationMinutes: z.number().int().min(5).max(600).optional(),
    botName: z.string().max(80).optional(),
    instructions: z.string().max(2000).optional(),
    consentConfirmed: z.boolean(),
    wordingVersion: z.string().max(64),
  })
  .refine((b) => !!b.eventId || !!b.meetingUrl, { message: 'Choose a calendar meeting or paste a meeting link.' });

/** Send the bot (manual delegation / Paste Meeting Link). The user's explicit confirmation is the consent step (APP02-F002). */
export const POST = authed({ body: Body }, async ({ user, body }) => {
  rateLimit(`bot-send:${user.id}`, 20, 60_000);
  const bot = scheduleBot({
    userId: user.id,
    origin: body.eventId ? 'manual' : 'paste',
    eventId: body.eventId ?? null,
    meetingUrl: body.meetingUrl ?? null,
    title: body.title ?? null,
    startsAt: body.startsAt ?? null,
    durationMinutes: body.durationMinutes ?? null,
    botName: body.botName ?? null,
    instructions: body.instructions?.trim() || null,
    consentConfirmed: body.consentConfirmed,
    wordingVersion: body.wordingVersion,
  });
  return { bot: botView(bot) };
});
