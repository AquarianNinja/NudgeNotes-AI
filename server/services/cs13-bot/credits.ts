import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { isConfigured } from '@/server/config/env';
import {
  authorize,
  checkBudgets,
  estimate,
  release,
  resolveRoute,
  settle,
  MeteringError,
  type Estimate,
  type MeteringTicket,
} from '@/server/services/cs01-identity/metering';

/**
 * APP02-F009 credit hold before the bot joins, made through the CS-01 engine (APP01-F071):
 * authorize() with quantities { botMinutes } mints the ticket and the reservation; this helper
 * tags the reservation as purpose 'bot_hold'. The bot never joins when the hold fails, and it is
 * never interrupted mid-meeting: time beyond the hold becomes a pending charge that the user
 * approves (or the recording is processed on-device instead). OQ-49 (BYOK bot costs) is open:
 * the route is the engine's default (own key first, then Pro operator key).
 */
export interface BotHold {
  ticketId: string;
  wallet: 'pro' | 'byok';
  reservationId: string | null;
  minutes: number;
  estimate: Estimate;
}

export type BotRoute = { ok: true; wallet: 'pro' | 'byok'; apiKey: string } | { ok: false; hint: string };

export function botRoute(userId: string): BotRoute {
  const r = resolveRoute(userId, 'recall');
  if (r.ok) return r;
  if (!isConfigured('RECALL_API_KEY')) return { ok: false, hint: 'The meeting-bot service is not configured by the operator.' };
  return { ok: false, hint: 'Meeting bots are included with the Pro plan. (Using your own bot-service key is an open question — OQ-49.)' };
}

/** Pre-flight (no reservation): would a hold for `minutes` succeed right now? Used by auto-join and the UI. */
export function botCreditPreflight(userId: string, minutes: number): { ok: boolean; hint?: string; estimate?: Estimate } {
  const route = botRoute(userId);
  if (!route.ok) return { ok: false, hint: route.hint };
  const est = estimate(route.wallet, { botMinutes: minutes });
  const check = checkBudgets(userId, est, {});
  return check.withinBudget ? { ok: true, estimate: est } : { ok: false, hint: check.reasons.join(' '), estimate: est };
}

/** Reserve credits for the scheduled length (60 min if unknown). Throws MeteringError when short. */
export function holdBotCredits(input: { userId: string; botId: string; minutes: number; meetingId?: string | null }): BotHold {
  const ticket = authorize({ userId: input.userId, activity: 'bot_minutes', provider: 'recall', quantities: { botMinutes: input.minutes }, meetingId: input.meetingId ?? null });
  if (ticket.reservationId) {
    db().run("UPDATE credit_reservations SET purpose = 'bot_hold', updated_at = ? WHERE id = ?", [Date.now(), ticket.reservationId]);
  }
  const hold: BotHold = { ticketId: ticket.id, wallet: ticket.wallet, reservationId: ticket.reservationId, minutes: input.minutes, estimate: ticket.estimate };
  db().run('UPDATE bot_sessions SET reservation_id = ?, reserved_minutes = ?, hold_json = ?, updated_at = ? WHERE id = ?', [
    ticket.reservationId,
    input.minutes,
    JSON.stringify(hold),
    Date.now(),
    input.botId,
  ]);
  return hold;
}

function parseHold(json: string | null): BotHold | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as BotHold;
  } catch {
    return null;
  }
}

/** Rebuild the ticket authorize() minted for this hold (settle/release need it; no key is required for either). */
function ticketFor(userId: string, hold: BotHold, meetingId: string | null): MeteringTicket {
  return {
    id: hold.ticketId,
    userId,
    activity: 'bot_minutes',
    provider: 'recall',
    wallet: hold.wallet,
    apiKey: '',
    reservationId: hold.reservationId,
    meetingId,
    jobId: null,
    estimate: hold.estimate,
  } as unknown as MeteringTicket;
}

export function releaseBotHold(bot: { user_id: string; hold_json: string | null; meeting_id: string | null }) {
  const hold = parseHold(bot.hold_json);
  if (hold) release(ticketFor(bot.user_id, hold, bot.meeting_id));
}

export interface SettleOutcome {
  capturedMinutes: number;
  overageMinutes: number;
  pendingChargeId: string | null;
}

/** Capture actual minutes up to the hold; anything beyond becomes a pending charge awaiting approval. */
export function settleBotUsage(bot: { id: string; user_id: string; hold_json: string | null; meeting_id: string | null }, actualMinutes: number): SettleOutcome {
  const hold = parseHold(bot.hold_json);
  if (!hold) return { capturedMinutes: 0, overageMinutes: 0, pendingChargeId: null };
  const captured = Math.max(0, Math.min(actualMinutes, hold.minutes));
  const ticket = ticketFor(bot.user_id, hold, bot.meeting_id);
  if (captured > 0) settle(ticket, { botMinutes: captured, idempotencyKey: `bot:${bot.id}:capture` });
  else release(ticket);
  const overage = Math.max(0, actualMinutes - hold.minutes);
  if (overage === 0) return { capturedMinutes: captured, overageMinutes: 0, pendingChargeId: null };
  const est = estimate(hold.wallet, { botMinutes: overage });
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO pending_charges (id, user_id, reservation_id, amount, unit, reason, status, meeting_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 'awaiting_approval', ?, ?, ?)`,
    [id, bot.user_id, hold.reservationId, est.amount, est.unit, `bot_overage:${overage}`, bot.meeting_id, now, now],
  );
  db().run('UPDATE bot_sessions SET pending_charge_id = ?, updated_at = ? WHERE id = ?', [id, now, bot.id]);
  return { capturedMinutes: captured, overageMinutes: overage, pendingChargeId: id };
}

export function getPendingCharge(userId: string, id: string) {
  return db().get<{ id: string; amount: number; unit: string; reason: string; status: string; meeting_id: string | null }>(
    'SELECT id, amount, unit, reason, status, meeting_id FROM pending_charges WHERE id = ? AND user_id = ?',
    [id, userId],
  );
}

export function overageMinutesOf(reason: string): number {
  const m = /^bot_overage:(\d+)$/.exec(reason);
  return m ? Number(m[1]) : 0;
}

/** User approves the extra minutes: a new, explicitly approved authorization is captured. */
export function approveOverage(userId: string, chargeId: string, meetingId: string | null) {
  const charge = getPendingCharge(userId, chargeId);
  if (!charge || charge.status !== 'awaiting_approval') return false;
  const minutes = overageMinutesOf(charge.reason);
  const ticket = authorize({ userId, activity: 'bot_minutes', provider: 'recall', quantities: { botMinutes: minutes }, meetingId, userApproved: true });
  settle(ticket, { botMinutes: minutes, idempotencyKey: `bot:overage:${chargeId}` });
  db().run("UPDATE pending_charges SET status = 'approved', updated_at = ? WHERE id = ?", [Date.now(), chargeId]);
  return true;
}

export function processOverageOnDevice(userId: string, chargeId: string) {
  const charge = getPendingCharge(userId, chargeId);
  if (!charge || charge.status !== 'awaiting_approval') return false;
  db().run("UPDATE pending_charges SET status = 'processed_on_device', updated_at = ? WHERE id = ?", [Date.now(), chargeId]);
  return true;
}

export { MeteringError };
