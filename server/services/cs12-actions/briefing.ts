import 'server-only';
import { db } from '@/server/db';
import { getSettings, updateSettings } from '@/server/services/cs01-identity/settings';
import { createSchedule, deleteSchedule, listSchedules, nextRun } from '@/server/services/cs20-notify/scheduler';
import { notify } from '@/server/services/cs20-notify/notifications';
import { queueEmail } from '@/server/services/cs20-notify/outbox';
import { env } from '@/server/config/env';
import { badRequest } from '@/server/lib/http';
import { listActions } from './actions';

/**
 * Personal Follow-Up Briefing (APP01-F052) on the one scheduler engine (X-03, job `briefing.followup`).
 * In-app notification + optional email. Privacy-safe preview: counts and a link only — never item
 * wording, meeting content or names.
 */
export const BRIEFING_JOB = 'briefing.followup';

export function briefingSummary(userId: string) {
  const open = listActions(userId, { view: 'open', limit: 2000 });
  const attention = open.items.filter((v) => v.attention);
  const dueToday = listActions(userId, { view: 'open', due: 'today', limit: 2000 }).total;
  return {
    attention: attention.length,
    overdue: open.items.filter((v) => v.overdue).length,
    dueToday,
    draftsWaiting: open.items.filter((v) => v.status === 'draft_prepared').length,
    awaitingClarification: open.items.filter((v) => v.status === 'awaiting_clarification').length,
    notAccepted: open.items.filter((v) => !v.accepted && v.origin === 'ai').length,
    top: attention.slice(0, 3),
  };
}

function plural(n: number, one: string, many = `${one}s`) {
  return `${n} ${n === 1 ? one : many}`;
}

/** Privacy-safe one-line preview (counts only). */
export function briefingPreview(s: ReturnType<typeof briefingSummary>) {
  const parts = [plural(s.attention, 'item needs', 'items need') + ' your attention'];
  if (s.overdue) parts.push(`${s.overdue} overdue`);
  if (s.dueToday) parts.push(`${s.dueToday} due today`);
  if (s.draftsWaiting) parts.push(plural(s.draftsWaiting, 'draft') + ' ready to review');
  return parts.join(' · ');
}

export function briefingConfig(userId: string) {
  const s = getSettings(userId);
  const sched = listSchedules(userId, BRIEFING_JOB)[0] ?? null;
  return {
    enabled: s.followupBriefingEnabled,
    rule: s.followupBriefingRule,
    email: s.followupBriefingEmail,
    timezone: s.timezone,
    nextRunAt: s.followupBriefingEnabled ? (sched?.next_run_at ?? null) : null,
  };
}

/** Enable/disable and reschedule. Replaces any previous briefing schedule (one per user). */
export function configureBriefing(userId: string, input: { enabled: boolean; rule?: string; email?: boolean }) {
  const s = getSettings(userId);
  const rule = input.rule ?? s.followupBriefingRule;
  try {
    if (nextRun(rule, s.timezone, Date.now()) === null) throw new Error('no_future_run');
  } catch {
    throw badRequest('Choose a valid briefing time.');
  }
  db().tx(() => {
    for (const sc of listSchedules(userId, BRIEFING_JOB)) deleteSchedule(sc.id, userId);
    updateSettings(userId, { followupBriefingEnabled: input.enabled, followupBriefingRule: rule, followupBriefingEmail: input.email ?? s.followupBriefingEmail });
    if (input.enabled) createSchedule({ userId, kind: BRIEFING_JOB, rule, timezone: s.timezone, payload: {} });
  });
  return briefingConfig(userId);
}

/** Job body: build and deliver the briefing. Skips when disabled or when there is nothing to report. */
export function runBriefing(userId: string, firedFor: number | null) {
  const s = getSettings(userId);
  if (!s.followupBriefingEnabled) return { delivered: false, reason: 'disabled' };
  const summary = briefingSummary(userId);
  if (!summary.attention && !summary.overdue && !summary.dueToday) return { delivered: false, reason: 'nothing_to_report' };
  const title = 'Your follow-up briefing';
  const body = briefingPreview(summary);
  const link = '/actions?view=attention';
  const key = `briefing:${firedFor ?? new Date().toISOString().slice(0, 10)}`;
  const id = notify({ userId, kind: 'followup_briefing', title, body, link, dedupeKey: key, dedupeWindowMs: 6 * 3600_000 });
  if (s.followupBriefingEmail && id) {
    const user = db().get<{ email: string }>('SELECT email FROM users WHERE id = ?', [userId]);
    if (user) {
      queueEmail({
        to: user.email,
        subject: title,
        text: `${body}.\n\nOpen your Action Center: ${env().APP_URL}${link}\n\nYou receive this because Follow-up briefing is on in the Action Center.`,
        kind: 'followup_briefing',
        userId,
      });
    }
  }
  return { delivered: !!id, reason: id ? 'sent' : 'duplicate' };
}
