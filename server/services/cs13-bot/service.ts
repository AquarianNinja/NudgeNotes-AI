import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { log } from '@/server/lib/log';
import { publish } from '@/server/lib/events';
import { ApiError, badRequest, conflict, notFound } from '@/server/lib/http';
import { MACHINES } from '@/lib/states';
import { PLANS } from '@/server/config/plans';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { createMeeting, getMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { assetDir } from '@/server/services/cs03-storage/media-store';
import { createChannel, registerMediaAsset } from '@/server/services/cs06-media/assets';
import { onAudioReady } from '@/server/services/cs05-processing/pipeline';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { getUserById } from '@/server/services/cs01-identity/auth';
import { CONSENT_WORDING, grantRecordingConsent, standingConsentAvailable } from '@/server/services/cs14-consent-privacy/consent-gate';
import { classifyMeetingUrl, PLATFORM_LABEL, type Platform } from '@/server/services/cs13-calendar/links';
import { eventLink, getEvent, getEventById, type CalendarEventRow } from '@/server/services/cs13-calendar/events';
import { getConnectionById } from '@/server/services/cs13-calendar/connections';
import { botRoute, holdBotCredits, MeteringError, releaseBotHold, settleBotUsage } from './credits';
import { alertBotFailure, notifyBotLeft, notifyBotSkipped, notifyConsentNeeded } from './alerts';
import { EXIT_REASON_COPY, FAILURE_COPY, leaveConfigFromSettings } from './leaving';
import { expectedMinutes } from './policy';
import { getVendor, VendorError, type ExitReason, type FailureCause, type LeaveConfig } from './vendor';
import { recallWebhookSecret } from './recall';

/**
 * Bot Meeting Management (APP07-F017.2) on the `bot` state machine (X-05):
 * scheduled → joining → waiting → recording → processing → completed (+ failed / cancelled).
 * Gates before a bot joins: consent (APP02-F002), link allow-list (APP02-F004), one bot per meeting
 * and the concurrency limit (APP02-F012), credit hold (APP02-F009). The bot never votes, approves,
 * commits or speaks for the user: its only output is the recording notice in chat.
 */
export type BotState = keyof typeof MACHINES.bot.states;
export type BotOrigin = 'manual' | 'paste' | 'auto' | 'booking';

export interface BotRow {
  id: string;
  user_id: string;
  meeting_key: string;
  calendar_event_id: string | null;
  meeting_id: string | null;
  title: string;
  meeting_url: string;
  platform: Platform;
  passcode: string | null;
  bot_name: string;
  origin: BotOrigin;
  state: BotState;
  consent_state: 'confirmed' | 'needs_confirmation' | 'standing';
  consent_record_id: string | null;
  instructions: string | null;
  join_at: number;
  expected_end_at: number;
  expected_minutes: number;
  vendor: string | null;
  vendor_bot_id: string | null;
  dispatched_at: number | null;
  leave_config_json: string | null;
  reservation_id: string | null;
  reserved_minutes: number | null;
  hold_json: string | null;
  pending_charge_id: string | null;
  joined_at: number | null;
  recording_started_at: number | null;
  ended_at: number | null;
  recorded_ms: number | null;
  vendor_code: string | null;
  vendor_sub_code: string | null;
  exit_reason: ExitReason | 'consent_not_confirmed' | 'cancelled_by_you' | 'event_cancelled' | 'declined' | 'skipped' | null;
  failure_cause: FailureCause | null;
  audio_asset_id: string | null;
  briefing_note_id: string | null;
  briefing_status: string | null;
  last_polled_at: number | null;
  created_at: number;
  updated_at: number;
}

export const DISPATCH_LEAD_MS = 12 * 60_000;
export const CONSENT_GRACE_MS = 5 * 60_000;
export const TICK_MS = 60_000;
export const POLL_MS = 60_000;
const TERMINAL: BotState[] = ['completed', 'failed', 'cancelled'];

export function getBotById(id: string) {
  return db().get<BotRow>('SELECT * FROM bot_sessions WHERE id = ?', [id]);
}

export function getBot(userId: string, id: string) {
  const b = getBotById(id);
  if (!b || b.user_id !== userId) throw notFound('Bot not found');
  return b;
}

export function listBots(userId: string, opts: { since?: number; limit?: number } = {}) {
  return db().all<BotRow>(
    `SELECT * FROM bot_sessions WHERE user_id = ? AND (state NOT IN ('completed','failed','cancelled') OR updated_at >= ?)
      ORDER BY CASE WHEN state IN ('joining','waiting','recording','processing') THEN 0 WHEN state = 'scheduled' THEN 1 ELSE 2 END, join_at DESC LIMIT ?`,
    [userId, opts.since ?? Date.now() - 7 * 24 * 3600_000, opts.limit ?? 100],
  );
}

export function activeBotForKey(userId: string, meetingKey: string) {
  return db().get<BotRow>("SELECT * FROM bot_sessions WHERE user_id = ? AND meeting_key = ? AND state NOT IN ('completed','failed','cancelled')", [userId, meetingKey]);
}

/** APP02-F012 device prompt: is a bot covering this calendar event (or meeting link)? */
export function activeBotFor(userId: string, q: { eventId?: string | null; url?: string | null; meetingId?: string | null }) {
  if (q.eventId) {
    const b = activeBotForKey(userId, q.eventId);
    if (b) return b;
  }
  if (q.meetingId) {
    const b = db().get<BotRow>("SELECT * FROM bot_sessions WHERE user_id = ? AND meeting_id = ? AND state NOT IN ('completed','failed','cancelled')", [userId, q.meetingId]);
    if (b) return b;
  }
  if (q.url) {
    const c = classifyMeetingUrl(q.url);
    if (c.ok) return activeBotsForLink(userId, c.key, { start: Date.now() - 15 * 60_000, end: Date.now() + 15 * 60_000 })[0] ?? null;
  }
  return null;
}

/**
 * Link-based meetings (Paste Meeting Link, bookings) are keyed by link AND time: personal meeting
 * rooms (zoom.us/my/…, webex …/meet/…) reuse one link for many meetings (APP02-F012).
 */
export function linkMeetingKey(linkKey: string, startsAt: number) {
  return `link:${linkKey}@${Math.floor(startsAt / 60_000)}`;
}

export function activeBotsForLink(userId: string, linkKey: string, window: { start: number; end: number }) {
  return db()
    .all<BotRow>("SELECT * FROM bot_sessions WHERE user_id = ? AND state NOT IN ('completed','failed','cancelled') AND join_at < ? AND expected_end_at > ?", [userId, window.end, window.start])
    .filter((b) => {
      const c = classifyMeetingUrl(b.meeting_url);
      return c.ok && c.key === linkKey;
    });
}

// ───────────── State transitions (validated against the registry) ─────────────
function pathTo(from: BotState, to: BotState): BotState[] | null {
  if (from === to) return [];
  const T = MACHINES.bot.transitions as Record<string, readonly string[]>;
  const queue: BotState[][] = [[from]];
  const seen = new Set<string>([from]);
  while (queue.length) {
    const p = queue.shift()!;
    const last = p[p.length - 1];
    for (const n of (T[last] ?? []) as BotState[]) {
      if (seen.has(n)) continue;
      const np = [...p, n];
      if (n === to) return np.slice(1);
      if (TERMINAL.includes(n) || n === 'scheduled') continue;
      seen.add(n);
      queue.push(np);
    }
  }
  return null;
}

type Patch = Partial<Omit<BotRow, 'id' | 'user_id' | 'state' | 'created_at'>>;

function patchBot(id: string, patch: Patch) {
  const keys = Object.keys(patch) as (keyof Patch)[];
  if (!keys.length) return;
  db().run(`UPDATE bot_sessions SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, [
    ...keys.map((k) => (patch[k] ?? null) as string | number | null),
    Date.now(),
    id,
  ]);
}

/** Move along a valid path in the bot machine (handles out-of-order vendor events). Returns false if no path. */
function moveTo(bot: BotRow, to: BotState, actor: string, reason?: string, patch: Patch = {}): boolean {
  const steps = pathTo(bot.state, to);
  if (steps === null) return false;
  db().tx(() => {
    let prev = bot.state;
    for (const s of steps) {
      recordTransition('bot', bot.id, prev, s, actor, reason);
      prev = s;
    }
    db().run('UPDATE bot_sessions SET state = ?, updated_at = ? WHERE id = ?', [to, Date.now(), bot.id]);
    patchBot(bot.id, patch);
  });
  const updated = getBotById(bot.id)!;
  publish(bot.user_id, 'recording.updated', { kind: 'bot', botId: bot.id, state: updated.state, meetingId: updated.meeting_id });
  return true;
}

function failBot(bot: BotRow, cause: FailureCause, hint?: string | null) {
  releaseBotHold(bot);
  moveTo(bot, 'failed', 'system', cause, { failure_cause: cause });
  alertBotFailure(bot, cause, hint);
  log.info('bot.failed', { botId: bot.id, cause });
  return getBotById(bot.id)!;
}

function cancelBot(bot: BotRow, reason: NonNullable<BotRow['exit_reason']>, actor = 'system') {
  releaseBotHold(bot);
  moveTo(bot, 'cancelled', actor, reason, { exit_reason: reason });
  return getBotById(bot.id)!;
}

// ───────────── Scheduling (Send bot, Paste Meeting Link, auto-join, bookings) ─────────────
export interface ScheduleBotInput {
  userId: string;
  origin: BotOrigin;
  eventId?: string | null;
  meetingUrl?: string | null;
  title?: string | null;
  startsAt?: number | null;
  durationMinutes?: number | null;
  botName?: string | null;
  instructions?: string | null;
  /** The user confirmed the recording notice (APP02-F002 / APP07-F016 Rule A). */
  consentConfirmed?: boolean;
  wordingVersion?: string;
  now?: number;
}

export function sanitiseBotName(name: string): string {
  // APP02-F005: free text up to 50 characters, no forced AI marker. Control characters removed.
  const cleaned = name.replace(/[\u0000-\u001f\u007f]/g, '').trim();
  if (!cleaned) throw badRequest('Give the bot a name.');
  if (cleaned.length > 50) throw badRequest('Bot names can be up to 50 characters.');
  return cleaned;
}

export function concurrentBots(userId: string, window: { start: number; end: number }, excludeId?: string, dispatchedOnly = false) {
  return (
    db().get<{ n: number }>(
      `SELECT COUNT(*) AS n FROM bot_sessions WHERE user_id = ? AND id != ? AND (
         state IN ('joining','waiting','recording')
         OR (state = 'scheduled' ${dispatchedOnly ? 'AND vendor_bot_id IS NOT NULL' : ''} AND join_at < ? AND expected_end_at > ?)
       )`,
      [userId, excludeId ?? '', window.end, window.start],
    )?.n ?? 0
  );
}

export function concurrencyLimit(userId: string) {
  const user = getUserById(userId);
  return PLANS[user?.plan ?? 'free'].maxConcurrentBots;
}

/**
 * Find the calendar event a pasted link belongs to (so it maps to "one bot per meeting"): same link,
 * and in progress at — or starting within 15 minutes of — the requested time. Personal-room links are
 * reused across meetings, so the link alone is not enough.
 */
function eventForLink(userId: string, linkKey: string, at: number): CalendarEventRow | null {
  const margin = isPersonalRoom(linkKey) ? 15 * 60_000 : SAME_MEETING_MS;
  const rows = db().all<CalendarEventRow>(
    "SELECT * FROM calendar_events WHERE user_id = ? AND status != 'cancelled' AND all_day = 0 AND ends_at > ? AND starts_at < ? ORDER BY ABS(starts_at - ?) LIMIT 200",
    [userId, at - margin, at + margin, at],
  );
  return rows.find((r) => eventLink(r).candidates.some((c) => c.key === linkKey)) ?? null;
}

/** Personal meeting rooms reuse one link for many meetings; other links identify one meeting. */
export function isPersonalRoom(linkKey: string) {
  return /^(zoom:my:|goto:room:)/.test(linkKey) || /^webex:[^:]+:\/meet\//.test(linkKey);
}
/** A unique meeting link seen again within this window is the same meeting (APP02-F012). */
const SAME_MEETING_MS = 12 * 3600_000;

export function scheduleBot(input: ScheduleBotInput): BotRow {
  const now = input.now ?? Date.now();
  const settings = getSettings(input.userId);
  let title: string;
  let startsAt: number;
  let endsAt: number | null;
  let url: string;
  let platform: Platform;
  let passcode: string | null = null;
  let meetingKey: string;
  let eventId: string | null = null;
  let instructions = input.instructions ?? null;

  if (input.eventId) {
    const ev = getEvent(input.userId, input.eventId);
    if (!ev) throw notFound('Calendar event not found');
    if (ev.ends_at <= now) throw badRequest('This meeting has already ended.');
    // APP02-F004: the user may override the detected link for this send (allow-list still applies).
    const detection = eventLink(input.meetingUrl ? { ...ev, link_override: input.meetingUrl } : ev);
    if (!detection.chosen) throw new ApiError(422, input.meetingUrl ? 'unsupported_link' : 'no_meeting_link', detection.reason ?? 'No supported meeting link was found.');
    title = ev.title || 'Untitled meeting';
    startsAt = ev.starts_at;
    endsAt = ev.ends_at;
    url = detection.chosen.url;
    platform = detection.chosen.platform;
    passcode = detection.chosen.passcode ?? null;
    meetingKey = ev.id;
    eventId = ev.id;
    instructions = instructions ?? ev.delegation_instructions;
  } else {
    // Paste Meeting Link (APP02-F003 → APP07-F017.2) for meetings not on the calendar.
    const c = classifyMeetingUrl(input.meetingUrl ?? '');
    if (!c.ok) throw new ApiError(422, 'unsupported_link', c.reason);
    url = c.url;
    platform = c.platform;
    const requested = input.startsAt && input.startsAt > now ? input.startsAt : now;
    const ev = eventForLink(input.userId, c.key, requested);
    eventId = ev?.id ?? null;
    title = input.title?.trim() || ev?.title || `${PLATFORM_LABEL[c.platform]} meeting`;
    startsAt = input.startsAt && input.startsAt > now ? input.startsAt : ev?.starts_at && ev.starts_at > now ? ev.starts_at : now;
    endsAt = input.durationMinutes ? startsAt + input.durationMinutes * 60_000 : ev?.ends_at ?? null;
    meetingKey = ev ? ev.id : linkMeetingKey(c.key, startsAt);
    // One bot per meeting: a personal-room link at an overlapping time, or a unique meeting link the same day.
    const span = { start: startsAt, end: endsAt ?? startsAt + expectedMinutes(startsAt, endsAt) * 60_000 };
    const margin = isPersonalRoom(c.key) ? 0 : SAME_MEETING_MS;
    const sameLink = activeBotsForLink(input.userId, c.key, { start: span.start - margin, end: span.end + margin });
    if (sameLink.length) throw conflict('A bot is already scheduled for this meeting.', { botId: sameLink[0].id });
  }

  const botName = sanitiseBotName(input.botName ?? settings.botName);
  if (instructions && instructions.length > 2000) throw badRequest('Delegation instructions can be up to 2,000 characters.');
  const existing = activeBotForKey(input.userId, meetingKey);
  if (existing) throw conflict('A bot is already scheduled for this meeting.', { botId: existing.id });
  const minutes = expectedMinutes(startsAt, endsAt);
  const window = { start: startsAt, end: endsAt ?? startsAt + minutes * 60_000 };
  const limit = concurrencyLimit(input.userId);
  if (concurrentBots(input.userId, window) >= limit) {
    throw new ApiError(409, 'concurrency_limit', `Your plan allows ${limit} bots at the same time. Cancel another bot for this time or record on your device.`);
  }

  // APP02-F002 / APP07-F016: consent before joining. Standing consent only when legally approved.
  let consentState: BotRow['consent_state'];
  let consentRecordId: string | null = null;
  if (input.consentConfirmed) {
    const grant = grantRecordingConsent({ userId: input.userId, meetingId: null, method: 'bot_chat_notice', confirmedWordingVersion: input.wordingVersion ?? '' });
    consentState = 'confirmed';
    consentRecordId = grant.id;
  } else if (standingConsentAvailable()) {
    consentState = 'standing';
  } else if (input.origin === 'auto' || input.origin === 'booking') {
    consentState = 'needs_confirmation';
  } else {
    throw new ApiError(400, 'consent_required', 'Confirm the recording notice before sending the bot.');
  }

  const id = newId();
  const ts = Date.now();
  try {
    db().run(
      `INSERT INTO bot_sessions (id, user_id, meeting_key, calendar_event_id, title, meeting_url, platform, passcode, bot_name, origin, state, consent_state,
                                 consent_record_id, instructions, join_at, expected_end_at, expected_minutes, vendor, leave_config_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        input.userId,
        meetingKey,
        eventId,
        title.slice(0, 300),
        url,
        platform,
        passcode,
        botName,
        input.origin,
        consentState,
        consentRecordId,
        instructions,
        startsAt,
        window.end,
        minutes,
        getVendor()?.id ?? 'recall',
        JSON.stringify(leaveConfigFromSettings(settings)),
        ts,
        ts,
      ],
    );
  } catch (err) {
    if (/UNIQUE/i.test(String((err as Error).message))) throw conflict('A bot is already scheduled for this meeting.');
    throw err;
  }
  recordTransition('bot', id, null, 'scheduled', input.origin === 'auto' ? 'system' : input.userId, input.origin);
  const bot = getBotById(id)!;
  if (bot.consent_state === 'needs_confirmation') notifyConsentNeeded(bot);
  publish(input.userId, 'recording.updated', { kind: 'bot', botId: id, state: 'scheduled' });
  ensureBotTick(now);
  return bot;
}

export function confirmBotConsent(userId: string, botId: string, wordingVersion: string) {
  const bot = getBot(userId, botId);
  if (bot.state !== 'scheduled') throw conflict('This bot has already started or finished.');
  const grant = grantRecordingConsent({ userId, meetingId: bot.meeting_id, method: 'bot_chat_notice', confirmedWordingVersion: wordingVersion });
  patchBot(bot.id, { consent_state: 'confirmed', consent_record_id: grant.id });
  publish(userId, 'recording.updated', { kind: 'bot', botId, state: bot.state });
  return getBotById(botId)!;
}

export function updateBotInstructions(userId: string, botId: string, instructions: string | null) {
  const bot = getBot(userId, botId);
  if (TERMINAL.includes(bot.state)) throw conflict('This bot has finished.');
  if (instructions && instructions.length > 2000) throw badRequest('Delegation instructions can be up to 2,000 characters.');
  patchBot(bot.id, { instructions: instructions?.trim() || null });
  return getBotById(botId)!;
}

// ───────────── Dispatch (the gates before joining) ─────────────
function leaveConfigOf(bot: BotRow): LeaveConfig {
  if (bot.leave_config_json) {
    try {
      return JSON.parse(bot.leave_config_json) as LeaveConfig;
    } catch {
      /* fall through */
    }
  }
  return leaveConfigFromSettings(getSettings(bot.user_id));
}

export async function dispatchBot(botId: string, now = Date.now()): Promise<BotRow> {
  let bot = getBotById(botId);
  if (!bot || bot.state !== 'scheduled' || bot.vendor_bot_id) return bot!;

  if (bot.consent_state === 'needs_confirmation') {
    if (now >= bot.join_at + CONSENT_GRACE_MS) {
      const b = cancelBot(bot, 'consent_not_confirmed');
      notifyBotSkipped(b, 'The recording notice was not confirmed, so the bot did not join.');
      return b;
    }
    notifyConsentNeeded(bot);
    return bot;
  }

  if (bot.calendar_event_id) {
    const ev = getEventById(bot.calendar_event_id);
    if (ev) {
      const conn = getConnectionById(ev.connection_id);
      if (conn && (conn.status === 'expired' || conn.status === 'blocked')) return failBot(bot, 'expired_calendar');
      if (ev.status === 'cancelled') return cancelBot(bot, 'event_cancelled');
      if (bot.origin === 'auto' && ev.self_response === 'declined') return cancelBot(bot, 'declined');
      if (ev.starts_at !== bot.join_at && ev.starts_at > now) {
        // The meeting moved: follow it (not yet dispatched).
        patchBot(bot.id, { join_at: ev.starts_at, expected_end_at: ev.ends_at, expected_minutes: expectedMinutes(ev.starts_at, ev.ends_at) });
        bot = getBotById(bot.id)!;
        if (bot.join_at - DISPATCH_LEAD_MS > now) return bot;
      }
    }
  }
  if (bot.expected_end_at <= now) return cancelBot(bot, 'skipped');

  const link = classifyMeetingUrl(bot.meeting_url);
  if (!link.ok) return failBot(bot, /supported meeting service/.test(link.reason) ? 'unsupported_platform' : 'invalid_link', link.reason);

  const vendor = getVendor(bot.vendor);
  const route = botRoute(bot.user_id);
  if (!vendor || !vendor.configured()) return failBot(bot, 'not_configured', 'The meeting-bot service is not configured by the operator.');
  if (!route.ok) return failBot(bot, 'not_configured', route.hint);

  const limit = concurrencyLimit(bot.user_id);
  if (concurrentBots(bot.user_id, { start: bot.join_at, end: bot.expected_end_at }, bot.id, true) >= limit) return failBot(bot, 'concurrency_limit');

  try {
    holdBotCredits({ userId: bot.user_id, botId: bot.id, minutes: bot.expected_minutes, meetingId: bot.meeting_id });
  } catch (err) {
    if (err instanceof MeteringError) return failBot(bot, err.code === 'not_configured' ? 'not_configured' : 'insufficient_credits', err.hint);
    throw err;
  }
  bot = getBotById(bot.id)!;

  if (bot.consent_state === 'standing') {
    const grant = grantRecordingConsent({ userId: bot.user_id, meetingId: null, method: 'bot_chat_notice', confirmedWordingVersion: CONSENT_WORDING.version });
    patchBot(bot.id, { consent_record_id: grant.id });
  }

  try {
    const { vendorBotId } = await vendor.createBot({
      apiKey: route.apiKey,
      meetingUrl: bot.meeting_url,
      botName: bot.bot_name,
      joinAt: bot.join_at > now ? bot.join_at : null,
      leave: leaveConfigOf(bot),
      chatNotice: CONSENT_WORDING.botNotice,
      reference: bot.id,
      now,
    });
    patchBot(bot.id, { vendor: vendor.id, vendor_bot_id: vendorBotId, dispatched_at: now });
    log.info('bot.dispatched', { botId: bot.id, platform: bot.platform });
  } catch (err) {
    releaseBotHold(getBotById(bot.id)!);
    patchBot(bot.id, { reservation_id: null, hold_json: null, reserved_minutes: null });
    const fresh = getBotById(bot.id)!;
    if (err instanceof VendorError) {
      if (err.kind === 'invalid_link') return failBot(fresh, 'invalid_link');
      if (err.kind === 'unsupported') return failBot(fresh, 'unsupported_platform');
      if (err.kind === 'auth') return failBot(fresh, 'not_configured', 'The meeting-bot service rejected the operator key.');
      if (err.kind === 'transient' && now < bot.join_at + 10 * 60_000) return fresh; // retried on the next tick
    }
    log.errorOf('bot.dispatch_failed', err, { botId: bot.id });
    return failBot(fresh, 'vendor_error');
  }
  return getBotById(bot.id)!;
}

// ───────────── Vendor status (webhook or polling fallback) ─────────────
function ensureBotMeeting(bot: BotRow, at: number): string {
  if (bot.meeting_id) return bot.meeting_id;
  const m = createMeeting({
    ownerId: bot.user_id,
    source: 'bot',
    title: bot.title,
    titleSource: bot.calendar_event_id ? 'calendar' : 'user',
    sourceDetail: bot.platform,
    calendarEventId: bot.calendar_event_id,
    startedAt: at,
    status: 'recording',
  });
  patchBot(bot.id, { meeting_id: m.id });
  if (bot.reservation_id) db().run('UPDATE credit_reservations SET meeting_id = ? WHERE id = ?', [m.id, bot.reservation_id]);
  if (bot.consent_record_id) db().run('UPDATE consent_records SET meeting_id = ? WHERE id = ? AND meeting_id IS NULL', [m.id, bot.consent_record_id]);
  publish(bot.user_id, 'meeting.updated', { meetingId: m.id, fields: ['created'] });
  return m.id;
}

export function applyVendorStatus(botId: string, ev: { code: string; subCode: string | null; at: number }, source: 'webhook' | 'poll' | 'user'): BotRow | undefined {
  const bot = getBotById(botId);
  if (!bot) return undefined;
  const dup = db().get('SELECT 1 FROM bot_events WHERE bot_id = ? AND code = ? AND at = ?', [bot.id, ev.code, ev.at]);
  if (dup) return bot;
  db().run('INSERT INTO bot_events (bot_id, at, source, code, sub_code) VALUES (?, ?, ?, ?, ?)', [bot.id, ev.at, source, ev.code.slice(0, 64), ev.subCode?.slice(0, 96) ?? null]);
  if (TERMINAL.includes(bot.state)) return bot;
  const vendor = getVendor(bot.vendor);
  if (!vendor) return bot;
  const o = vendor.classify(ev.code, ev.subCode);
  const base: Patch = { vendor_code: ev.code.slice(0, 64), vendor_sub_code: ev.subCode?.slice(0, 96) ?? null };
  switch (o.phase) {
    case 'joining':
      moveTo(bot, 'joining', 'vendor', ev.code, base);
      break;
    case 'waiting':
      moveTo(bot, 'waiting', 'vendor', ev.code, { ...base, joined_at: bot.joined_at ?? ev.at, ...(o.exit ? { exit_reason: o.exit } : {}) });
      break;
    case 'recording': {
      const meetingId = ensureBotMeeting(bot, ev.at);
      moveTo(bot, 'recording', 'vendor', ev.code, { ...base, meeting_id: meetingId, joined_at: bot.joined_at ?? ev.at, recording_started_at: bot.recording_started_at ?? ev.at });
      break;
    }
    case 'left':
    case 'fatal': {
      const exit = bot.exit_reason === 'left_by_user' ? 'left_by_user' : (o.exit ?? 'meeting_ended');
      if (bot.recording_started_at) {
        // Every exit saves (APP02-F008): whatever was recorded is processed.
        moveTo(bot, 'processing', 'vendor', ev.code, { ...base, ended_at: ev.at, exit_reason: exit });
        if (o.phase === 'fatal') enqueueFinalize(bot.id, ev.at);
      } else if (o.cause && bot.exit_reason !== 'left_by_user') {
        patchBot(bot.id, { ...base, ended_at: ev.at, exit_reason: exit });
        failBot(getBotById(bot.id)!, o.cause);
      } else if (bot.state === 'scheduled' || bot.state === 'joining') {
        patchBot(bot.id, { ...base, ended_at: ev.at });
        cancelBot(getBotById(bot.id)!, exit, 'vendor');
        if (exit !== 'left_by_user') notifyBotLeft(bot, exit, false);
      } else {
        moveTo(bot, 'processing', 'vendor', ev.code, { ...base, ended_at: ev.at, exit_reason: exit });
      }
      break;
    }
    case 'done': {
      const cur = getBotById(bot.id)!;
      if (TERMINAL.includes(cur.state)) break;
      if (cur.state !== 'processing') {
        if (!cur.recording_started_at && (cur.state === 'scheduled' || cur.state === 'joining')) {
          cancelBot(cur, cur.exit_reason ?? 'meeting_ended', 'vendor');
          break;
        }
        moveTo(cur, 'processing', 'vendor', ev.code, { ...base, ended_at: cur.ended_at ?? ev.at });
      }
      enqueueFinalize(bot.id, ev.at);
      break;
    }
    default:
      patchBot(bot.id, base);
  }
  return getBotById(bot.id);
}

export function botByVendorId(vendor: string, vendorBotId: string) {
  return db().get<BotRow>('SELECT * FROM bot_sessions WHERE vendor = ? AND vendor_bot_id = ?', [vendor, vendorBotId]);
}

function enqueueFinalize(botId: string, at: number) {
  const bot = getBotById(botId);
  // One finalize per bot: the job retries itself on transient download errors.
  enqueue({ kind: 'bot.finalize', userId: bot?.user_id ?? null, meetingId: bot?.meeting_id ?? null, lane: 'capture', payload: { botId, at }, idempotencyKey: `bot.finalize:${botId}`, maxAttempts: 8 });
}

export async function pollBot(botId: string, now = Date.now()) {
  const bot = getBotById(botId);
  if (!bot?.vendor_bot_id) return bot;
  const vendor = getVendor(bot.vendor);
  const route = botRoute(bot.user_id);
  if (!vendor || !route.ok) return bot;
  patchBot(bot.id, { last_polled_at: now });
  try {
    const info = await vendor.getBot(route.apiKey, bot.vendor_bot_id);
    for (const s of [...info.statuses].sort((a, b) => a.at - b.at)) applyVendorStatus(bot.id, s, 'poll');
  } catch (err) {
    log.errorOf('bot.poll_failed', err, { botId: bot.id });
  }
  return getBotById(bot.id);
}

// ───────────── User controls: Leave now, cancel, retry ─────────────
export async function leaveNow(userId: string, botId: string, now = Date.now()): Promise<BotRow> {
  const bot = getBot(userId, botId);
  if (TERMINAL.includes(bot.state) || bot.state === 'processing') throw conflict('This bot is not in a meeting.');
  const vendor = getVendor(bot.vendor);
  const route = botRoute(userId);
  if (bot.state === 'scheduled') {
    if (bot.vendor_bot_id && vendor && route.ok) {
      try {
        if (bot.join_at > now) await vendor.deleteScheduledBot(route.apiKey, bot.vendor_bot_id);
        else await vendor.leaveCall(route.apiKey, bot.vendor_bot_id);
      } catch (err) {
        log.errorOf('bot.cancel_vendor_failed', err, { botId });
      }
    }
    return cancelBot(bot, 'cancelled_by_you', userId);
  }
  if (!bot.vendor_bot_id || !vendor || !route.ok) throw new ApiError(503, 'not_configured', 'The meeting-bot service is not available right now.');
  try {
    await vendor.leaveCall(route.apiKey, bot.vendor_bot_id);
  } catch (err) {
    log.errorOf('bot.leave_failed', err, { botId });
    throw new ApiError(502, 'vendor_error', 'The bot could not be asked to leave. Try again in a moment.');
  }
  patchBot(bot.id, { exit_reason: 'left_by_user' });
  return getBotById(bot.id)!;
}

export function retryBot(userId: string, botId: string, now = Date.now()) {
  const bot = getBot(userId, botId);
  if (bot.state !== 'failed' && bot.state !== 'cancelled') throw conflict('Only failed or cancelled bots can be retried.');
  if (bot.expected_end_at <= now) throw badRequest('This meeting has already ended.');
  if (activeBotForKey(userId, bot.meeting_key)) throw conflict('A bot is already scheduled for this meeting.');
  moveTo(bot, 'scheduled', userId, 'retry', {
    vendor_bot_id: null,
    dispatched_at: null,
    failure_cause: null,
    exit_reason: null,
    vendor_code: null,
    vendor_sub_code: null,
    reservation_id: null,
    reserved_minutes: null,
    hold_json: null,
    join_at: Math.max(bot.join_at, now),
  });
  ensureBotTick(now);
  return getBotById(bot.id)!;
}

// ───────────── Finalize: audio → media store → pipeline (every exit saves) ─────────────
export async function finalizeBot(botId: string): Promise<{ saved: boolean }> {
  let bot = getBotById(botId);
  if (!bot || bot.state !== 'processing') return { saved: false };
  const vendor = getVendor(bot.vendor);
  const route = botRoute(bot.user_id);
  if (!bot.recording_started_at || !bot.vendor_bot_id || !vendor || !route.ok) {
    releaseBotHold(bot);
    moveTo(bot, 'completed', 'system', 'nothing_recorded', { briefing_status: 'not_applicable' });
    notifyBotLeft(bot, (bot.exit_reason as ExitReason) ?? null, false);
    return { saved: false };
  }
  const recordingStartedAt = bot.recording_started_at;
  const vendorBotId = bot.vendor_bot_id;
  const meetingId = bot.meeting_id ?? ensureBotMeeting(bot, recordingStartedAt);
  bot = getBotById(botId)!;

  if (!bot.audio_asset_id) {
    const dl = await vendor.audioDownload(route.apiKey, vendorBotId);
    if (!dl) {
      releaseBotHold(bot);
      moveTo(bot, 'completed', 'system', 'no_media', { briefing_status: 'not_applicable' });
      updateMeeting(meetingId, { status: 'no_audio' });
      notifyBotLeft(bot, (bot.exit_reason as ExitReason) ?? null, false);
      return { saved: false };
    }
    const assetId = newId();
    const ext = dl.mime === 'audio/wav' ? 'wav' : 'mp3';
    const abs = path.join(assetDir(bot.user_id, meetingId), `${assetId}.${ext}`);
    const res = await fetch(dl.url); // pre-signed URL: no Authorization header
    if (!res.ok || !res.body) throw new VendorError('transient', `download_http_${res.status}`, res.status);
    await pipeline(Readable.fromWeb(res.body as import('node:stream/web').ReadableStream), fs.createWriteStream(abs));
    const durationMs = Math.max(0, (bot.ended_at ?? Date.now()) - recordingStartedAt);
    const channel = createChannel({ meetingId, kind: 'bot_mixed', label: `${PLATFORM_LABEL[bot.platform]} bot`, durationMs, ownerUserId: bot.user_id });
    await registerMediaAsset({ id: assetId, ownerId: bot.user_id, meetingId, role: 'original', mime: dl.mime, absPath: abs, channelId: channel.id, durationMs, label: 'Meeting bot recording', data: { source: 'bot', botId: bot.id } });
    patchBot(bot.id, { audio_asset_id: assetId, recorded_ms: durationMs });
    updateMeeting(meetingId, { ended_at: bot.ended_at ?? Date.now(), duration_ms: durationMs, status: 'audio_ready' });
  }
  bot = getBotById(botId)!;
  const billedFrom = bot.joined_at ?? recordingStartedAt;
  const minutes = Math.max(1, Math.ceil(((bot.ended_at ?? Date.now()) - billedFrom) / 60_000));
  const outcome = bot.hold_json && !bot.pending_charge_id ? settleBotUsage(bot, minutes) : { overageMinutes: 0, pendingChargeId: bot.pending_charge_id };
  if (!outcome.pendingChargeId) onAudioReady(meetingId, { reason: 'bot_recording' });
  moveTo(getBotById(botId)!, 'completed', 'system', 'saved', { briefing_status: outcome.pendingChargeId ? 'awaiting_charge_decision' : 'waiting_for_transcript' });
  notifyBotLeft(bot, (bot.exit_reason as ExitReason) ?? null, true);
  return { saved: true };
}

/** After the user decides on extra minutes (APP02-F009): continue processing. */
export function continueAfterOverage(userId: string, botId: string, mode: 'approved' | 'on_device') {
  const bot = getBot(userId, botId);
  if (!bot.meeting_id) return bot;
  if (mode === 'on_device') {
    const engine = getSettings(userId).defaultEngine;
    onAudioReady(bot.meeting_id, { engine: engine.startsWith('browser-') ? engine : 'browser-whisper:base.en', reason: 'bot_overage_on_device' });
  } else {
    onAudioReady(bot.meeting_id, { reason: 'bot_recording' });
  }
  patchBot(bot.id, { briefing_status: 'waiting_for_transcript' });
  return getBotById(botId)!;
}

// ───────────── Tick: dispatch due bots, poll fallback, briefings ─────────────
export function webhooksConfigured() {
  return recallWebhookSecret() !== null;
}

export function ensureBotTick(now = Date.now()) {
  const slot = Math.floor(now / TICK_MS) + 1;
  enqueue({ kind: 'bot.tick', lane: 'capture', runAfter: slot * TICK_MS, payload: {}, idempotencyKey: `bot.tick:${slot}`, maxAttempts: 2 });
}

export function hasPendingBotWork() {
  return !!db().get("SELECT 1 FROM bot_sessions WHERE state IN ('scheduled','joining','waiting','recording','processing') OR briefing_status = 'waiting_for_transcript' LIMIT 1");
}

export async function botTick(now = Date.now()) {
  const due = db().all<{ id: string }>("SELECT id FROM bot_sessions WHERE state = 'scheduled' AND vendor_bot_id IS NULL AND join_at - ? <= ? ORDER BY join_at LIMIT 50", [DISPATCH_LEAD_MS, now]);
  for (const b of due) {
    try {
      await dispatchBot(b.id, now);
    } catch (err) {
      log.errorOf('bot.tick_dispatch_failed', err, { botId: b.id });
    }
  }
  // Polling fallback (local dev / missing webhooks) and a safety net for missed webhooks.
  const pollAfter = webhooksConfigured() ? 5 * POLL_MS : POLL_MS;
  const toPoll = db().all<{ id: string }>(
    `SELECT id FROM bot_sessions WHERE vendor_bot_id IS NOT NULL AND state IN ('scheduled','joining','waiting','recording','processing')
       AND join_at <= ? AND updated_at < ? AND (last_polled_at IS NULL OR last_polled_at < ?) LIMIT 50`,
    [now + 60_000, now - pollAfter, now - pollAfter],
  );
  for (const b of toPoll) await pollBot(b.id, now);
  // Briefings once the transcript exists (APP07-F017.2).
  const ready = db().all<{ id: string; user_id: string; meeting_id: string; version: string }>(
    `SELECT b.id, b.user_id, b.meeting_id, m.primary_transcript_version_id AS version FROM bot_sessions b JOIN meetings m ON m.id = b.meeting_id
      WHERE b.briefing_status = 'waiting_for_transcript' AND m.primary_transcript_version_id IS NOT NULL LIMIT 20`,
  );
  for (const r of ready) {
    patchBot(r.id, { briefing_status: 'queued' });
    enqueue({ kind: 'bot.briefing', userId: r.user_id, meetingId: r.meeting_id, lane: 'ai', payload: { botId: r.id, transcriptVersionId: r.version }, idempotencyKey: `bot.briefing:${r.id}:${r.version}` });
  }
  if (hasPendingBotWork()) ensureBotTick(now);
}

const EXIT_TEXT: Record<string, string> = {
  ...EXIT_REASON_COPY,
  consent_not_confirmed: 'The recording notice was not confirmed in time, so the bot did not join.',
  cancelled_by_you: 'You cancelled the bot.',
  event_cancelled: 'The meeting was cancelled.',
  declined: 'You declined the meeting.',
  skipped: 'The meeting no longer matched your auto-join rules.',
};

export function botView(b: BotRow) {
  const meeting = b.meeting_id ? getMeeting(b.meeting_id) : null;
  return {
    id: b.id,
    title: b.title,
    state: b.state,
    origin: b.origin,
    platform: b.platform,
    platformLabel: PLATFORM_LABEL[b.platform],
    meetingUrl: b.meeting_url,
    hasPasscode: !!b.passcode,
    botName: b.bot_name,
    eventId: b.calendar_event_id,
    meetingId: meeting && meeting.lifecycle_state === 'active' ? b.meeting_id : null,
    joinAt: b.join_at,
    expectedEndAt: b.expected_end_at,
    expectedMinutes: b.expected_minutes,
    reservedMinutes: b.reserved_minutes,
    consentState: b.consent_state,
    instructions: b.instructions,
    exitReason: b.exit_reason,
    exitText: b.exit_reason ? (EXIT_TEXT[b.exit_reason] ?? null) : null,
    failureCause: b.failure_cause,
    failure: b.failure_cause ? FAILURE_COPY[b.failure_cause] : null,
    joinedAt: b.joined_at,
    endedAt: b.ended_at,
    recordedMs: b.recorded_ms,
    briefingStatus: b.briefing_status,
    briefingNoteId: b.briefing_note_id,
    pendingChargeId: b.pending_charge_id,
    dispatched: !!b.vendor_bot_id,
  };
}
export type BotView = ReturnType<typeof botView>;
