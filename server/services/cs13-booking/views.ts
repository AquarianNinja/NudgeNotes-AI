import 'server-only';
import { flagEnabled } from '@/server/config/flags';
import { getConnection } from '@/server/services/cs13-calendar/connections';
import { canWrite } from '@/server/services/cs13-calendar/invite-notice';
import { providerConfigured } from '@/server/services/cs13-calendar/providers';
import { listTypes, questionsOf, remindersOf, workingHoursOf, type BookingPageRow, type BookingRow, type BookingTypeRow } from './service';

export function typeView(t: BookingTypeRow) {
  return {
    id: t.id,
    slug: t.slug,
    name: t.name,
    description: t.description,
    durationMinutes: t.duration_minutes,
    requiresApproval: t.requires_approval === 1,
    questions: questionsOf(t),
    enabled: t.enabled === 1,
    position: t.position,
    price: t.price_json ? (JSON.parse(t.price_json) as { amount: number; currency: string }) : null,
  };
}

export function pageView(p: BookingPageRow) {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    description: p.description,
    timezone: p.timezone,
    enabled: p.enabled === 1,
    workingHours: workingHoursOf(p),
    minNoticeMinutes: p.min_notice_minutes,
    bufferBeforeMinutes: p.buffer_before_minutes,
    bufferAfterMinutes: p.buffer_after_minutes,
    dailyLimit: p.daily_limit,
    horizonDays: p.horizon_days,
    slotStepMinutes: p.slot_step_minutes,
    videoMode: p.video_mode,
    personalLink: p.personal_link,
    recordingNotice: p.recording_notice === 1,
    markForBot: p.mark_for_bot === 1,
    addToCalendar: p.add_to_calendar === 1,
    reminderMinutes: remindersOf(p),
    types: listTypes(p.id).map(typeView),
  };
}

export function ownerBookingView(b: BookingRow & { type_name: string; page_title: string }) {
  let answers: Record<string, string> = {};
  try {
    answers = JSON.parse(b.answers_json);
  } catch {
    /* keep empty */
  }
  return {
    id: b.id,
    pageId: b.page_id,
    pageTitle: b.page_title,
    typeName: b.type_name,
    status: b.status,
    startsAt: b.starts_at,
    endsAt: b.ends_at,
    inviteeName: b.invitee_name,
    inviteeEmail: b.invitee_email,
    inviteeTimezone: b.invitee_timezone,
    answers,
    videoUrl: b.video_url,
    videoProvider: b.video_provider,
    onCalendar: !!b.external_event_id,
    recordingNotice: b.recording_notice === 1,
    botSessionId: b.bot_session_id,
    cancelledBy: b.cancelled_by,
    rescheduleCount: b.reschedule_count,
  };
}

/** What automatic link creation / calendar writing can do for this owner right now (honest status). */
export function schedulerCapabilities(userId: string) {
  const g = getConnection(userId, 'google');
  const m = getConnection(userId, 'microsoft');
  const z = getConnection(userId, 'zoom');
  return {
    zoom: { operatorConfigured: providerConfigured('zoom'), connected: !!z && z.status === 'connected' },
    googleMeet: { operatorConfigured: providerConfigured('google'), connected: !!g && g.status === 'connected', canWrite: canWrite(g) },
    teams: { operatorConfigured: providerConfigured('microsoft'), connected: !!m && m.status === 'connected', canWrite: canWrite(m) },
    calendarBusySource: !!g || !!m,
    paymentsFlag: flagEnabled('booking_payments'),
  };
}
