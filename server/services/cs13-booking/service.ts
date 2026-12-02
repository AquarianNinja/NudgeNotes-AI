import 'server-only';
import { createEvent } from 'ics';
import { db } from '@/server/db';
import { newId, randomToken } from '@/server/lib/ids';
import { sha256 } from '@/server/lib/crypto';
import { log } from '@/server/lib/log';
import { ApiError, badRequest, conflict, notFound } from '@/server/lib/http';
import { env } from '@/server/config/env';
import { flagEnabled } from '@/server/config/flags';
import { PRODUCT_NAME } from '@/lib/brand';
import { getUserById } from '@/server/services/cs01-identity/auth';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { enqueue } from '@/server/services/cs05-processing/queue';
import { queueEmail } from '@/server/services/cs20-notify/outbox';
import { notify } from '@/server/services/cs20-notify/notifications';
import { CONSENT_WORDING } from '@/server/services/cs14-consent-privacy/consent-gate';
import { INVITE_NOTICE } from '@/server/services/cs13-calendar/invite-notice';
import { classifyMeetingUrl } from '@/server/services/cs13-calendar/links';
import { computeSlots, DEFAULT_WORKING_HOURS, isSlotAvailable, type Interval, type SlotRules, type WorkingHours } from './slots';
import { isValidTimeZone } from './tz';
import { createVideoAndCalendar, updateExternal, type VideoMode } from './video';

/**
 * Meeting scheduler & booking links (APP10-F003, ADVANCED at launch). Public pages show free/busy
 * only (never event titles or attendees). Spam limits: rate limits + honeypot + per-email caps.
 * Reschedule/cancel through a tokenised link (only the hash is stored). Reminders are email only
 * (OQ-56). The payment step stays behind the `booking_payments` flag (OFF — provider is OQ-55).
 * Booked meetings can carry the recording notice (APP07-F052) and be marked for the bot; the bot
 * still needs the owner's consent confirmation (APP02-F002).
 */
export interface Question {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  required: boolean;
  options?: string[];
}

export interface BookingPageRow {
  id: string;
  user_id: string;
  slug: string;
  title: string;
  description: string | null;
  host_display_name: string;
  timezone: string;
  enabled: number;
  working_hours_json: string;
  min_notice_minutes: number;
  buffer_before_minutes: number;
  buffer_after_minutes: number;
  daily_limit: number | null;
  horizon_days: number;
  slot_step_minutes: number;
  video_mode: VideoMode;
  personal_link: string | null;
  recording_notice: number;
  mark_for_bot: number;
  add_to_calendar: number;
  reminder_minutes_json: string;
  created_at: number;
  updated_at: number;
}

export interface BookingTypeRow {
  id: string;
  page_id: string;
  slug: string;
  name: string;
  description: string | null;
  duration_minutes: number;
  requires_approval: number;
  questions_json: string;
  price_json: string | null;
  position: number;
  enabled: number;
  created_at: number;
  updated_at: number;
}

export interface BookingRow {
  id: string;
  page_id: string;
  type_id: string;
  owner_id: string;
  status: 'pending_approval' | 'confirmed' | 'declined' | 'cancelled';
  starts_at: number;
  ends_at: number;
  invitee_timezone: string;
  invitee_name: string;
  invitee_email: string;
  answers_json: string;
  manage_token_hash: string;
  video_url: string | null;
  video_provider: string | null;
  external_event_id: string | null;
  external_provider: string | null;
  recording_notice: number;
  mark_for_bot: number;
  bot_session_id: string | null;
  reschedule_count: number;
  cancelled_by: string | null;
  created_at: number;
  updated_at: number;
}

export const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])$/;
const RESERVED_SLUGS = new Set(['manage', 'api', 'new', 'admin', 'settings']);
const MAX_RESCHEDULES = 5;
const PER_EMAIL_DAILY = 3;

const parse = <T>(json: string | null | undefined, fallback: T): T => {
  if (!json) return fallback;
  try {
    return JSON.parse(json) as T;
  } catch {
    return fallback;
  }
};

export const questionsOf = (t: Pick<BookingTypeRow, 'questions_json'>) => parse<Question[]>(t.questions_json, []);
export const workingHoursOf = (p: Pick<BookingPageRow, 'working_hours_json'>) => parse<WorkingHours>(p.working_hours_json, DEFAULT_WORKING_HOURS);
export const remindersOf = (p: Pick<BookingPageRow, 'reminder_minutes_json'>) => parse<number[]>(p.reminder_minutes_json, []);

// ───────────── Owner: pages & meeting types ─────────────
export function listPages(userId: string) {
  return db().all<BookingPageRow>('SELECT * FROM booking_pages WHERE user_id = ? ORDER BY created_at', [userId]);
}

export function getOwnedPage(userId: string, pageId: string) {
  const p = db().get<BookingPageRow>('SELECT * FROM booking_pages WHERE id = ? AND user_id = ?', [pageId, userId]);
  if (!p) throw notFound('Booking page not found');
  return p;
}

export function listTypes(pageId: string, opts: { enabledOnly?: boolean } = {}) {
  return db().all<BookingTypeRow>(`SELECT * FROM booking_types WHERE page_id = ? ${opts.enabledOnly ? 'AND enabled = 1' : ''} ORDER BY position, created_at`, [pageId]);
}

function validateSlug(slug: string, exceptPageId?: string) {
  const s = slug.trim().toLowerCase();
  if (!SLUG_RE.test(s) || RESERVED_SLUGS.has(s)) throw badRequest('Use 3–48 lowercase letters, numbers and hyphens for the link.');
  const taken = db().get<{ id: string }>('SELECT id FROM booking_pages WHERE slug = ?', [s]);
  if (taken && taken.id !== exceptPageId) throw conflict('That booking link is already taken.');
  return s;
}

function validatePersonalLink(link: string | null | undefined) {
  if (!link) return null;
  const c = classifyMeetingUrl(link);
  if (!c.ok) throw badRequest(`Personal meeting link: ${c.reason}`);
  return c.url;
}

export interface PageInput {
  slug: string;
  title: string;
  description?: string | null;
  timezone: string;
  enabled?: boolean;
  workingHours?: WorkingHours;
  minNoticeMinutes?: number;
  bufferBeforeMinutes?: number;
  bufferAfterMinutes?: number;
  dailyLimit?: number | null;
  horizonDays?: number;
  slotStepMinutes?: number;
  videoMode?: VideoMode;
  personalLink?: string | null;
  recordingNotice?: boolean;
  markForBot?: boolean;
  addToCalendar?: boolean;
  reminderMinutes?: number[];
}

export function createPage(userId: string, input: PageInput) {
  const slug = validateSlug(input.slug);
  if (!isValidTimeZone(input.timezone)) throw badRequest('Choose a valid time zone.');
  const user = getUserById(userId);
  const id = newId();
  const now = Date.now();
  db().tx(() => {
    db().run(
      `INSERT INTO booking_pages (id, user_id, slug, title, description, host_display_name, timezone, enabled, working_hours_json, min_notice_minutes,
                                  buffer_before_minutes, buffer_after_minutes, daily_limit, horizon_days, slot_step_minutes, video_mode, personal_link,
                                  recording_notice, mark_for_bot, add_to_calendar, reminder_minutes_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        userId,
        slug,
        input.title.trim().slice(0, 120),
        input.description?.trim().slice(0, 1000) || null,
        user?.display_name ?? 'Host',
        input.timezone,
        input.enabled === false ? 0 : 1,
        JSON.stringify(input.workingHours ?? DEFAULT_WORKING_HOURS),
        input.minNoticeMinutes ?? 240,
        input.bufferBeforeMinutes ?? 0,
        input.bufferAfterMinutes ?? 0,
        input.dailyLimit ?? null,
        input.horizonDays ?? 30,
        input.slotStepMinutes ?? 30,
        input.videoMode ?? 'personal',
        validatePersonalLink(input.personalLink),
        input.recordingNotice ? 1 : 0,
        input.markForBot ? 1 : 0,
        input.addToCalendar ? 1 : 0,
        JSON.stringify(input.reminderMinutes ?? [1440, 60]),
        now,
        now,
      ],
    );
    db().run(
      `INSERT INTO booking_types (id, page_id, slug, name, description, duration_minutes, requires_approval, questions_json, position, enabled, created_at, updated_at)
       VALUES (?, ?, '30-min', '30-minute meeting', NULL, 30, 0, '[]', 0, 1, ?, ?)`,
      [newId(), id, now, now],
    );
  });
  return getOwnedPage(userId, id);
}

export function updatePage(userId: string, pageId: string, input: Partial<PageInput>) {
  const p = getOwnedPage(userId, pageId);
  const sets: Record<string, string | number | null> = {};
  if (input.slug !== undefined) sets.slug = validateSlug(input.slug, p.id);
  if (input.title !== undefined) sets.title = input.title.trim().slice(0, 120);
  if (input.description !== undefined) sets.description = input.description?.trim().slice(0, 1000) || null;
  if (input.timezone !== undefined) {
    if (!isValidTimeZone(input.timezone)) throw badRequest('Choose a valid time zone.');
    sets.timezone = input.timezone;
  }
  if (input.enabled !== undefined) sets.enabled = input.enabled ? 1 : 0;
  if (input.workingHours !== undefined) sets.working_hours_json = JSON.stringify(input.workingHours);
  if (input.minNoticeMinutes !== undefined) sets.min_notice_minutes = input.minNoticeMinutes;
  if (input.bufferBeforeMinutes !== undefined) sets.buffer_before_minutes = input.bufferBeforeMinutes;
  if (input.bufferAfterMinutes !== undefined) sets.buffer_after_minutes = input.bufferAfterMinutes;
  if (input.dailyLimit !== undefined) sets.daily_limit = input.dailyLimit;
  if (input.horizonDays !== undefined) sets.horizon_days = input.horizonDays;
  if (input.slotStepMinutes !== undefined) sets.slot_step_minutes = input.slotStepMinutes;
  if (input.videoMode !== undefined) sets.video_mode = input.videoMode;
  if (input.personalLink !== undefined) sets.personal_link = validatePersonalLink(input.personalLink);
  if (input.recordingNotice !== undefined) sets.recording_notice = input.recordingNotice ? 1 : 0;
  if (input.markForBot !== undefined) sets.mark_for_bot = input.markForBot ? 1 : 0;
  if (input.addToCalendar !== undefined) sets.add_to_calendar = input.addToCalendar ? 1 : 0;
  if (input.reminderMinutes !== undefined) sets.reminder_minutes_json = JSON.stringify(input.reminderMinutes);
  const keys = Object.keys(sets);
  if (keys.length) {
    db().run(`UPDATE booking_pages SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, [...keys.map((k) => sets[k]), Date.now(), p.id]);
  }
  return getOwnedPage(userId, pageId);
}

export function deletePage(userId: string, pageId: string) {
  const p = getOwnedPage(userId, pageId);
  db().run('DELETE FROM booking_pages WHERE id = ?', [p.id]);
}

export interface TypeInput {
  slug: string;
  name: string;
  description?: string | null;
  durationMinutes: number;
  requiresApproval?: boolean;
  questions?: Question[];
  enabled?: boolean;
  position?: number;
  price?: { amount: number; currency: string } | null;
}

function validateQuestions(q: Question[] | undefined) {
  const list = q ?? [];
  const ids = new Set<string>();
  for (const x of list) {
    if (ids.has(x.id)) throw badRequest('Question ids must be unique.');
    ids.add(x.id);
    if (x.type === 'select' && !(x.options ?? []).length) throw badRequest('Choice questions need at least one option.');
  }
  return list;
}

function validatePrice(price: TypeInput['price']) {
  if (!price) return null;
  // APP10-F003 payment step: behind `booking_payments` (OFF) until the provider is chosen (OQ-55).
  if (!flagEnabled('booking_payments')) throw new ApiError(400, 'payments_unavailable', 'Paid bookings are not available yet (payment provider pending).');
  return JSON.stringify(price);
}

export function createType(userId: string, pageId: string, input: TypeInput) {
  const page = getOwnedPage(userId, pageId);
  const slug = input.slug.trim().toLowerCase();
  if (!SLUG_RE.test(slug)) throw badRequest('Use 3–48 lowercase letters, numbers and hyphens for the meeting type link.');
  if (db().get('SELECT 1 FROM booking_types WHERE page_id = ? AND slug = ?', [page.id, slug])) throw conflict('A meeting type with that link already exists.');
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO booking_types (id, page_id, slug, name, description, duration_minutes, requires_approval, questions_json, price_json, position, enabled, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      page.id,
      slug,
      input.name.trim().slice(0, 120),
      input.description?.trim().slice(0, 1000) || null,
      input.durationMinutes,
      input.requiresApproval ? 1 : 0,
      JSON.stringify(validateQuestions(input.questions)),
      validatePrice(input.price),
      input.position ?? listTypes(page.id).length,
      input.enabled === false ? 0 : 1,
      now,
      now,
    ],
  );
  return db().get<BookingTypeRow>('SELECT * FROM booking_types WHERE id = ?', [id])!;
}

export function getOwnedType(userId: string, typeId: string) {
  const t = db().get<BookingTypeRow & { user_id: string }>('SELECT t.*, p.user_id FROM booking_types t JOIN booking_pages p ON p.id = t.page_id WHERE t.id = ?', [typeId]);
  if (!t || t.user_id !== userId) throw notFound('Meeting type not found');
  return t;
}

export function updateType(userId: string, typeId: string, input: Partial<TypeInput>) {
  const t = getOwnedType(userId, typeId);
  const sets: Record<string, string | number | null> = {};
  if (input.slug !== undefined) {
    const slug = input.slug.trim().toLowerCase();
    if (!SLUG_RE.test(slug)) throw badRequest('Use 3–48 lowercase letters, numbers and hyphens.');
    const other = db().get<{ id: string }>('SELECT id FROM booking_types WHERE page_id = ? AND slug = ?', [t.page_id, slug]);
    if (other && other.id !== t.id) throw conflict('A meeting type with that link already exists.');
    sets.slug = slug;
  }
  if (input.name !== undefined) sets.name = input.name.trim().slice(0, 120);
  if (input.description !== undefined) sets.description = input.description?.trim().slice(0, 1000) || null;
  if (input.durationMinutes !== undefined) sets.duration_minutes = input.durationMinutes;
  if (input.requiresApproval !== undefined) sets.requires_approval = input.requiresApproval ? 1 : 0;
  if (input.questions !== undefined) sets.questions_json = JSON.stringify(validateQuestions(input.questions));
  if (input.enabled !== undefined) sets.enabled = input.enabled ? 1 : 0;
  if (input.position !== undefined) sets.position = input.position;
  if (input.price !== undefined) sets.price_json = validatePrice(input.price);
  const keys = Object.keys(sets);
  if (keys.length) db().run(`UPDATE booking_types SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, [...keys.map((k) => sets[k]), Date.now(), t.id]);
  return db().get<BookingTypeRow>('SELECT * FROM booking_types WHERE id = ?', [t.id])!;
}

export function deleteType(userId: string, typeId: string) {
  const t = getOwnedType(userId, typeId);
  if (db().get("SELECT 1 FROM bookings WHERE type_id = ? AND status IN ('pending_approval','confirmed') AND ends_at > ?", [t.id, Date.now()])) {
    throw conflict('This meeting type has upcoming bookings. Turn it off instead, or cancel those bookings first.');
  }
  db().run('DELETE FROM booking_types WHERE id = ?', [t.id]);
}

// ───────────── Availability (free/busy only) ─────────────
export function rulesFor(page: BookingPageRow, type: BookingTypeRow): SlotRules {
  return {
    timezone: page.timezone,
    workingHours: workingHoursOf(page),
    durationMinutes: type.duration_minutes,
    stepMinutes: page.slot_step_minutes,
    minNoticeMinutes: page.min_notice_minutes,
    bufferBeforeMinutes: page.buffer_before_minutes,
    bufferAfterMinutes: page.buffer_after_minutes,
    dailyLimit: page.daily_limit,
    horizonDays: page.horizon_days,
  };
}

function busyFor(ownerId: string, from: number, to: number, ignoreExternalId?: string | null): Interval[] {
  return db()
    .all<{ starts_at: number; ends_at: number; external_id: string }>(
      "SELECT starts_at, ends_at, external_id FROM calendar_events WHERE user_id = ? AND busy = 1 AND status != 'cancelled' AND self_response != 'declined' AND ends_at > ? AND starts_at < ?",
      [ownerId, from, to],
    )
    .filter((e) => !ignoreExternalId || e.external_id !== ignoreExternalId)
    .map((e) => ({ start: e.starts_at, end: e.ends_at }));
}

function bookedFor(ownerId: string, from: number, to: number, ignoreBookingId?: string | null): Interval[] {
  return db()
    .all<{ id: string; starts_at: number; ends_at: number }>(
      "SELECT id, starts_at, ends_at FROM bookings WHERE owner_id = ? AND status IN ('pending_approval','confirmed') AND ends_at > ? AND starts_at < ?",
      [ownerId, from, to],
    )
    .filter((b) => b.id !== ignoreBookingId)
    .map((b) => ({ start: b.starts_at, end: b.ends_at }));
}

export function pageBySlug(slug: string) {
  const p = db().get<BookingPageRow>('SELECT * FROM booking_pages WHERE slug = ?', [slug.toLowerCase()]);
  if (!p || p.enabled !== 1) throw notFound('This booking page is not available.');
  return p;
}

function typeBySlug(page: BookingPageRow, typeSlug: string) {
  const t = db().get<BookingTypeRow>('SELECT * FROM booking_types WHERE page_id = ? AND slug = ? AND enabled = 1', [page.id, typeSlug]);
  if (!t) throw notFound('This meeting type is not available.');
  return t;
}

export function publicPage(slug: string) {
  const page = pageBySlug(slug);
  return {
    slug: page.slug,
    title: page.title,
    description: page.description,
    hostName: page.host_display_name,
    timezone: page.timezone,
    recordingNotice: page.recording_notice === 1 ? INVITE_NOTICE.text : null,
    types: listTypes(page.id, { enabledOnly: true }).map((t) => ({
      slug: t.slug,
      name: t.name,
      description: t.description,
      durationMinutes: t.duration_minutes,
      requiresApproval: t.requires_approval === 1,
      questions: questionsOf(t),
    })),
  };
}

export function publicSlots(slug: string, typeSlug: string, from: number, to: number, now = Date.now()) {
  const page = pageBySlug(slug);
  const type = typeBySlug(page, typeSlug);
  const span = Math.min(to, from + 35 * 24 * 3600_000);
  const margin = 24 * 3600_000;
  return computeSlots(rulesFor(page, type), {
    from,
    to: span,
    now,
    busy: busyFor(page.user_id, from - margin, span + margin),
    booked: bookedFor(page.user_id, from - margin * 2, span + margin * 2),
  });
}

// ───────────── Booking, approval, reschedule, cancel ─────────────
export interface BookInput {
  type: string;
  startsAt: number;
  name: string;
  email: string;
  timezone: string;
  answers?: Record<string, string>;
  /** Honeypot: must stay empty (spam limit). */
  website?: string;
}

const EMAIL_RE = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+\.[a-z]{2,}$/i;

function validateAnswers(questions: Question[], answers: Record<string, string> | undefined) {
  const out: Record<string, string> = {};
  for (const q of questions) {
    const v = (answers?.[q.id] ?? '').trim();
    if (q.required && !v) throw badRequest(`Please answer: ${q.label}`);
    if (!v) continue;
    if (v.length > (q.type === 'textarea' ? 2000 : 300)) throw badRequest(`Your answer to "${q.label}" is too long.`);
    if (q.type === 'select' && !(q.options ?? []).includes(v)) throw badRequest(`Choose one of the options for "${q.label}".`);
    out[q.id] = v;
  }
  return out;
}

export function manageUrl(token: string) {
  return `${env().APP_URL.replace(/\/$/, '')}/book/manage/${token}`;
}

function icsUrl(token: string) {
  return `${env().APP_URL.replace(/\/$/, '')}/api/booking/manage/${token}/ics`;
}

function whenText(b: Pick<BookingRow, 'starts_at' | 'ends_at'>, tz: string) {
  const fmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: tz, timeZoneName: 'short' });
  const end = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: tz }).format(new Date(b.ends_at));
  return `${fmt.format(new Date(b.starts_at))} – ${end}`;
}

function inviteeEmail(b: BookingRow, page: BookingPageRow, type: BookingTypeRow, token: string | null, kind: 'confirmed' | 'requested' | 'declined' | 'cancelled' | 'rescheduled' | 'reminder') {
  const subjects = {
    confirmed: `Confirmed: ${type.name} with ${page.host_display_name}`,
    requested: `Request received: ${type.name} with ${page.host_display_name}`,
    declined: `Not confirmed: ${type.name} with ${page.host_display_name}`,
    cancelled: `Cancelled: ${type.name} with ${page.host_display_name}`,
    rescheduled: `Rescheduled: ${type.name} with ${page.host_display_name}`,
    reminder: `Reminder: ${type.name} with ${page.host_display_name}`,
  } as const;
  const lines = [
    kind === 'requested' ? 'Thanks — your request was sent. You will get another email once the host confirms.' : '',
    kind === 'declined' ? 'The host could not confirm this time. You can choose another time from their booking page.' : '',
    kind === 'cancelled' ? 'This meeting was cancelled.' : '',
    `When: ${whenText(b, b.invitee_timezone)}`,
    kind === 'confirmed' || kind === 'rescheduled' || kind === 'reminder' ? `Join: ${b.video_url ?? 'The host will share how to join.'}` : '',
    b.recording_notice ? INVITE_NOTICE.text : '',
    token && kind !== 'cancelled' && kind !== 'declined' ? `Add to your calendar (.ics): ${icsUrl(token)}` : '',
    token && kind !== 'cancelled' && kind !== 'declined' ? `Reschedule or cancel: ${manageUrl(token)}` : '',
    '',
    `Sent by ${PRODUCT_NAME} on behalf of ${page.host_display_name}.`,
  ].filter((l, i, arr) => l !== '' || (i > 0 && arr[i - 1] !== ''));
  queueEmail({ to: b.invitee_email, subject: subjects[kind], text: lines.join('\n'), kind: `booking.${kind}`, userId: b.owner_id });
}

function ownerNotice(b: BookingRow, type: BookingTypeRow, title: string) {
  const tz = getSettings(b.owner_id).timezone || 'UTC';
  notify({ userId: b.owner_id, kind: 'booking', title, body: `${type.name} · ${whenText(b, tz)}`, link: '/scheduler', dedupeKey: `booking:${b.id}:${title}`, dedupeWindowMs: 60_000 });
}

export function getBookingRow(id: string) {
  return db().get<BookingRow>('SELECT * FROM bookings WHERE id = ?', [id]);
}

function bookingByToken(token: string) {
  if (!token || token.length < 20 || token.length > 100) throw notFound('This booking link is not valid.');
  const b = db().get<BookingRow>('SELECT * FROM bookings WHERE manage_token_hash = ?', [sha256(token)]);
  if (!b) throw notFound('This booking link is not valid.');
  return b;
}

function scheduleReminders(b: BookingRow, page: BookingPageRow, now = Date.now()) {
  for (const minutes of remindersOf(page)) {
    const at = b.starts_at - minutes * 60_000;
    if (at <= now) continue;
    enqueue({
      kind: 'booking.reminder',
      userId: b.owner_id,
      lane: 'maintenance',
      runAfter: at,
      payload: { bookingId: b.id, startsAt: b.starts_at, minutes },
      idempotencyKey: `booking.reminder:${b.id}:${b.starts_at}:${minutes}`,
    });
  }
}

async function onConfirmed(b: BookingRow, page: BookingPageRow, type: BookingTypeRow) {
  const description = [`Booked through ${PRODUCT_NAME} (${type.name}).`, b.recording_notice ? INVITE_NOTICE.text : ''].filter(Boolean).join('\n\n');
  const video = await createVideoAndCalendar({
    ownerId: b.owner_id,
    bookingId: b.id,
    mode: page.video_mode,
    personalLink: page.personal_link,
    addToCalendar: page.add_to_calendar === 1,
    title: `${type.name} with ${b.invitee_name}`.slice(0, 200),
    description,
    startsAt: b.starts_at,
    endsAt: b.ends_at,
    invitee: { name: b.invitee_name, email: b.invitee_email },
  });
  db().run('UPDATE bookings SET video_url = ?, video_provider = ?, external_event_id = ?, external_provider = ?, updated_at = ? WHERE id = ?', [
    video.videoUrl,
    video.videoProvider,
    video.externalEventId,
    video.externalProvider,
    Date.now(),
    b.id,
  ]);
  if (video.note) notify({ userId: b.owner_id, kind: 'booking', title: 'Booking needs attention', body: video.note, link: '/scheduler', dedupeKey: `booking_note:${b.id}` });
  const fresh = getBookingRow(b.id)!;
  // Booked meetings can be marked for the bot; the owner still confirms consent (APP02-F002).
  if (fresh.mark_for_bot && fresh.video_url) {
    try {
      const { scheduleBot } = await import('@/server/services/cs13-bot/service');
      const bot = scheduleBot({
        userId: fresh.owner_id,
        origin: 'booking',
        meetingUrl: fresh.video_url,
        title: `${type.name} with ${fresh.invitee_name}`,
        startsAt: fresh.starts_at,
        durationMinutes: type.duration_minutes,
      });
      db().run('UPDATE bookings SET bot_session_id = ? WHERE id = ?', [bot.id, fresh.id]);
    } catch (err) {
      log.errorOf('booking.bot_mark_failed', err, { bookingId: fresh.id });
    }
  }
  scheduleReminders(fresh, page);
  return getBookingRow(b.id)!;
}

export async function book(slug: string, input: BookInput, ctx: { now?: number } = {}) {
  const now = ctx.now ?? Date.now();
  if (input.website && input.website.trim()) throw badRequest('Your booking could not be completed.'); // honeypot
  const page = pageBySlug(slug);
  const type = typeBySlug(page, input.type);
  if (type.price_json && flagEnabled('booking_payments')) throw new ApiError(503, 'payments_not_configured', 'Payments are not available yet for this meeting type.');
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name || name.length > 100) throw badRequest('Enter your name (up to 100 characters).');
  if (!EMAIL_RE.test(email) || email.length > 200) throw badRequest('Enter a valid email address.');
  if (!isValidTimeZone(input.timezone)) throw badRequest('Your time zone was not recognised.');
  const answers = validateAnswers(questionsOf(type), input.answers);
  const recent = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM bookings WHERE page_id = ? AND invitee_email = ? AND created_at > ?', [page.id, email, now - 24 * 3600_000])?.n ?? 0;
  if (recent >= PER_EMAIL_DAILY) throw new ApiError(429, 'rate_limited', 'You have made several bookings today. Please contact the host directly.');

  const token = randomToken(24);
  const id = newId();
  const ends = input.startsAt + type.duration_minutes * 60_000;
  db().tx(() => {
    // Re-check inside the write transaction: no double booking.
    const margin = 2 * 24 * 3600_000;
    const ok = isSlotAvailable(rulesFor(page, type), input.startsAt, {
      now,
      busy: busyFor(page.user_id, input.startsAt - margin, ends + margin),
      booked: bookedFor(page.user_id, input.startsAt - margin, ends + margin),
    });
    if (!ok) throw conflict('That time is no longer available. Please choose another.');
    db().run(
      `INSERT INTO bookings (id, page_id, type_id, owner_id, status, starts_at, ends_at, invitee_timezone, invitee_name, invitee_email, answers_json,
                             manage_token_hash, recording_notice, mark_for_bot, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        page.id,
        type.id,
        page.user_id,
        type.requires_approval ? 'pending_approval' : 'confirmed',
        input.startsAt,
        ends,
        input.timezone,
        name,
        email,
        JSON.stringify(answers),
        sha256(token),
        page.recording_notice,
        page.mark_for_bot,
        now,
        now,
      ],
    );
  });
  let b = getBookingRow(id)!;
  if (b.status === 'confirmed') {
    b = await onConfirmed(b, page, type);
    inviteeEmail(b, page, type, token, 'confirmed');
    ownerNotice(b, type, 'New booking');
  } else {
    inviteeEmail(b, page, type, token, 'requested');
    ownerNotice(b, type, 'Booking request needs your approval');
  }
  log.info('booking.created', { bookingId: b.id, status: b.status });
  return { token, booking: inviteeView(b, page, type) };
}

export function inviteeView(b: BookingRow, page: BookingPageRow, type: BookingTypeRow) {
  return {
    status: b.status,
    startsAt: b.starts_at,
    endsAt: b.ends_at,
    timezone: b.invitee_timezone,
    typeName: type.name,
    typeSlug: type.slug,
    durationMinutes: type.duration_minutes,
    hostName: page.host_display_name,
    pageSlug: page.slug,
    pageTitle: page.title,
    videoUrl: b.status === 'confirmed' ? b.video_url : null,
    recordingNotice: b.recording_notice ? INVITE_NOTICE.text : null,
    canChange: (b.status === 'confirmed' || b.status === 'pending_approval') && b.starts_at > Date.now(),
    canReschedule: b.reschedule_count < MAX_RESCHEDULES,
  };
}

function pageAndType(b: BookingRow) {
  const page = db().get<BookingPageRow>('SELECT * FROM booking_pages WHERE id = ?', [b.page_id])!;
  const type = db().get<BookingTypeRow>('SELECT * FROM booking_types WHERE id = ?', [b.type_id])!;
  return { page, type };
}

export function manageView(token: string) {
  const b = bookingByToken(token);
  const { page, type } = pageAndType(b);
  return inviteeView(b, page, type);
}

async function cancelLinkedBot(b: BookingRow) {
  if (!b.bot_session_id) return;
  try {
    const { leaveNow } = await import('@/server/services/cs13-bot/service');
    await leaveNow(b.owner_id, b.bot_session_id);
  } catch {
    /* bot already finished or not cancellable */
  }
}

export async function cancelBooking(b: BookingRow, by: 'invitee' | 'owner') {
  if (b.status !== 'confirmed' && b.status !== 'pending_approval') throw conflict('This booking is already closed.');
  db().run("UPDATE bookings SET status = 'cancelled', cancelled_by = ?, updated_at = ? WHERE id = ?", [by, Date.now(), b.id]);
  const { page, type } = pageAndType(b);
  if (b.status === 'confirmed') await updateExternal(b.owner_id, b, { cancel: true });
  await cancelLinkedBot(b);
  const fresh = getBookingRow(b.id)!;
  inviteeEmail(fresh, page, type, null, 'cancelled');
  ownerNotice(fresh, type, by === 'invitee' ? 'A booking was cancelled' : 'Booking cancelled');
  return fresh;
}

export async function manageCancel(token: string) {
  const b = bookingByToken(token);
  if (b.starts_at <= Date.now()) throw conflict('This meeting has already started.');
  const fresh = await cancelBooking(b, 'invitee');
  const { page, type } = pageAndType(fresh);
  return inviteeView(fresh, page, type);
}

export async function manageReschedule(token: string, startsAt: number, now = Date.now()) {
  const b = bookingByToken(token);
  if (b.status !== 'confirmed' && b.status !== 'pending_approval') throw conflict('This booking is closed.');
  if (b.starts_at <= now) throw conflict('This meeting has already started.');
  if (b.reschedule_count >= MAX_RESCHEDULES) throw conflict('This booking has been rescheduled too many times. Please contact the host.');
  const { page, type } = pageAndType(b);
  const ends = startsAt + type.duration_minutes * 60_000;
  db().tx(() => {
    const margin = 2 * 24 * 3600_000;
    const ok = isSlotAvailable(rulesFor(page, type), startsAt, {
      now,
      busy: busyFor(page.user_id, startsAt - margin, ends + margin, b.external_event_id),
      booked: bookedFor(page.user_id, startsAt - margin, ends + margin, b.id),
    });
    if (!ok) throw conflict('That time is no longer available. Please choose another.');
    db().run('UPDATE bookings SET starts_at = ?, ends_at = ?, reschedule_count = reschedule_count + 1, updated_at = ? WHERE id = ?', [startsAt, ends, now, b.id]);
  });
  let fresh = getBookingRow(b.id)!;
  if (fresh.status === 'confirmed') {
    await updateExternal(fresh.owner_id, fresh, { startsAt, endsAt: ends });
    if (fresh.bot_session_id) {
      await cancelLinkedBot(fresh);
      db().run('UPDATE bookings SET bot_session_id = NULL WHERE id = ?', [fresh.id]);
      if (fresh.mark_for_bot && fresh.video_url) {
        try {
          const { scheduleBot } = await import('@/server/services/cs13-bot/service');
          const bot = scheduleBot({ userId: fresh.owner_id, origin: 'booking', meetingUrl: fresh.video_url, title: `${type.name} with ${fresh.invitee_name}`, startsAt, durationMinutes: type.duration_minutes });
          db().run('UPDATE bookings SET bot_session_id = ? WHERE id = ?', [bot.id, fresh.id]);
        } catch (err) {
          log.errorOf('booking.bot_remark_failed', err, { bookingId: fresh.id });
        }
      }
    }
    fresh = getBookingRow(b.id)!;
    scheduleReminders(fresh, page, now);
  }
  inviteeEmail(fresh, page, type, token, 'rescheduled');
  ownerNotice(fresh, type, 'A booking was rescheduled');
  return inviteeView(fresh, page, type);
}

export function manageSlots(token: string, from: number, to: number, now = Date.now()) {
  const b = bookingByToken(token);
  const { page, type } = pageAndType(b);
  const span = Math.min(to, from + 35 * 24 * 3600_000);
  const margin = 24 * 3600_000;
  return computeSlots(rulesFor(page, type), {
    from,
    to: span,
    now,
    busy: busyFor(page.user_id, from - margin, span + margin, b.external_event_id),
    booked: bookedFor(page.user_id, from - margin * 2, span + margin * 2, b.id),
  });
}

export function icsFor(token: string) {
  const b = bookingByToken(token);
  const { page, type } = pageAndType(b);
  const { error, value } = createEvent({
    uid: `${b.id}@nudge-notes`,
    start: b.starts_at,
    startInputType: 'utc',
    startOutputType: 'utc',
    end: b.ends_at,
    endInputType: 'utc',
    endOutputType: 'utc',
    title: `${type.name} with ${page.host_display_name}`,
    description: [b.video_url ? `Join: ${b.video_url}` : '', b.recording_notice ? INVITE_NOTICE.text : '', `Manage: ${manageUrl(token)}`].filter(Boolean).join('\n\n'),
    location: b.status === 'confirmed' ? (b.video_url ?? undefined) : undefined,
    url: b.status === 'confirmed' ? (b.video_url ?? undefined) : undefined,
    status: b.status === 'cancelled' || b.status === 'declined' ? 'CANCELLED' : b.status === 'pending_approval' ? 'TENTATIVE' : 'CONFIRMED',
    organizer: { name: page.host_display_name },
    attendees: [{ name: b.invitee_name, email: b.invitee_email, rsvp: false, partstat: 'ACCEPTED', role: 'REQ-PARTICIPANT' }],
    sequence: b.reschedule_count,
    productId: 'nudge-notes/booking',
  });
  if (error || !value) throw new ApiError(500, 'ics_failed', 'The calendar file could not be created.');
  return { filename: `${type.slug}.ics`, body: value };
}

// ───────────── Owner: bookings list + approval steps ─────────────
export function listBookings(userId: string, opts: { from?: number; limit?: number } = {}) {
  return db().all<BookingRow & { type_name: string; page_title: string }>(
    `SELECT b.*, t.name AS type_name, p.title AS page_title FROM bookings b JOIN booking_types t ON t.id = b.type_id JOIN booking_pages p ON p.id = b.page_id
      WHERE b.owner_id = ? AND b.ends_at >= ? ORDER BY CASE b.status WHEN 'pending_approval' THEN 0 ELSE 1 END, b.starts_at LIMIT ?`,
    [userId, opts.from ?? Date.now() - 7 * 24 * 3600_000, opts.limit ?? 200],
  );
}

export async function ownerDecision(userId: string, bookingId: string, action: 'approve' | 'decline' | 'cancel') {
  const b = getBookingRow(bookingId);
  if (!b || b.owner_id !== userId) throw notFound('Booking not found');
  const { page, type } = pageAndType(b);
  if (action === 'cancel') return cancelBooking(b, 'owner');
  if (b.status !== 'pending_approval') throw conflict('This booking is not waiting for approval.');
  if (action === 'decline') {
    db().run("UPDATE bookings SET status = 'declined', updated_at = ? WHERE id = ?", [Date.now(), b.id]);
    const fresh = getBookingRow(b.id)!;
    inviteeEmail(fresh, page, type, null, 'declined');
    return fresh;
  }
  if (b.starts_at <= Date.now()) throw conflict('This time has already passed.');
  db().run("UPDATE bookings SET status = 'confirmed', updated_at = ? WHERE id = ?", [Date.now(), b.id]);
  const fresh = await onConfirmed(getBookingRow(b.id)!, page, type);
  // The invitee's manage token is not stored in plain text, so the confirmation links to the page they already have.
  inviteeEmail(fresh, page, type, null, 'confirmed');
  return fresh;
}

export async function fireReminder(payload: { bookingId?: unknown; startsAt?: unknown }) {
  const b = getBookingRow(String(payload.bookingId ?? ''));
  if (!b || b.status !== 'confirmed' || b.starts_at !== Number(payload.startsAt) || b.starts_at <= Date.now()) return { skipped: true };
  const { page, type } = pageAndType(b);
  inviteeEmail(b, page, type, null, 'reminder');
  return { sent: true };
}

export const BOOKING_CONSENT_VERSION = CONSENT_WORDING.version;
