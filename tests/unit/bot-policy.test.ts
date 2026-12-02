import { describe, expect, it } from 'vitest';
import { evaluateAutoJoin, expectedMinutes, findConflicts, type AutoJoinInput } from '@/server/services/cs13-bot/policy';
import type { CalendarEventRow } from '@/server/services/cs13-calendar/events';

const now = Date.UTC(2026, 11, 1, 9, 0);
function ev(over: Partial<CalendarEventRow> = {}): CalendarEventRow {
  return {
    id: 'e1',
    user_id: 'u1',
    connection_id: 'c1',
    provider: 'google',
    external_id: 'x1',
    series_id: null,
    title: 'Weekly sync',
    description: 'Join https://zoom.us/j/81234567890',
    location: null,
    starts_at: now + 30 * 60_000,
    ends_at: now + 90 * 60_000,
    all_day: 0,
    status: 'confirmed',
    self_response: 'accepted',
    is_organizer: 1,
    organizer_email: 'me@acme.com',
    attendees_json: JSON.stringify([{ email: 'me@acme.com' }, { email: 'ann@acme.com' }]),
    conference_json: null,
    busy: 1,
    bot_mode: 'default',
    link_override: null,
    delegation_instructions: null,
    notice_added_at: null,
    synced_at: now,
    created_at: now,
    updated_at: now,
    ...over,
  };
}
const input = (over: Partial<AutoJoinInput> = {}, settings: Partial<AutoJoinInput['settings']> = {}): AutoJoinInput => ({
  event: ev(),
  settings: { botAutoJoin: true, botAutoJoinScope: 'all', botAutoJoinKeywords: [], ...settings },
  ownerDomain: 'acme.com',
  calendarStatus: 'connected',
  credits: { ok: true },
  now,
  ...over,
});

describe('[APP02-F002] auto-join scope rules', () => {
  it('is OFF unless the user turns it on', () => {
    expect(evaluateAutoJoin(input({}, { botAutoJoin: false })).reason).toBe('auto_join_off');
  });
  it('scope "only meetings I organise"', () => {
    expect(evaluateAutoJoin(input({}, { botAutoJoinScope: 'organised' })).join).toBe(true);
    expect(evaluateAutoJoin(input({ event: ev({ is_organizer: 0 }) }, { botAutoJoinScope: 'organised' })).reason).toBe('out_of_scope');
  });
  it('scope "only internal" — every attendee shares my domain', () => {
    expect(evaluateAutoJoin(input({}, { botAutoJoinScope: 'internal' })).join).toBe(true);
    const ext = ev({ attendees_json: JSON.stringify([{ email: 'me@acme.com' }, { email: 'bob@client.io' }]) });
    expect(evaluateAutoJoin(input({ event: ext }, { botAutoJoinScope: 'internal' })).reason).toBe('out_of_scope');
  });
  it('scope "keyword matches" (case-insensitive, title)', () => {
    expect(evaluateAutoJoin(input({ event: ev({ title: 'Daily STANDUP' }) }, { botAutoJoinScope: 'keywords', botAutoJoinKeywords: ['standup'] })).join).toBe(true);
    expect(evaluateAutoJoin(input({}, { botAutoJoinScope: 'keywords', botAutoJoinKeywords: ['standup'] })).reason).toBe('out_of_scope');
  });
  it('per-meeting override: "always" bypasses scope and the off switch; "never" always wins', () => {
    expect(evaluateAutoJoin(input({ event: ev({ bot_mode: 'send', is_organizer: 0 }) }, { botAutoJoin: false, botAutoJoinScope: 'organised' })).join).toBe(true);
    expect(evaluateAutoJoin(input({ event: ev({ bot_mode: 'skip' }) })).reason).toBe('skipped_by_you');
  });
});

describe('[APP02-F002] auto-join skips', () => {
  it.each([
    ['declined occurrence', { event: ev({ self_response: 'declined' }) }, 'declined'],
    ['cancelled / skipped occurrence', { event: ev({ status: 'cancelled' }) }, 'cancelled'],
    ['no supported link', { event: ev({ description: 'Room 4B' }) }, 'no_link'],
    ['expired calendar', { calendarStatus: 'expired' as const }, 'expired_calendar'],
    ['calendar blocked by policy', { calendarStatus: 'blocked' as const }, 'expired_calendar'],
    ['insufficient credits or budget', { credits: { ok: false, hint: 'Needs about 60 credits; 4 available.' } }, 'insufficient_credits'],
    ['meeting already ended', { event: ev({ starts_at: now - 120 * 60_000, ends_at: now - 60_000 }) }, 'ended'],
    ['all-day event', { event: ev({ all_day: 1 }) }, 'all_day'],
  ])('skips: %s', (_label, over, reason) => {
    const d = evaluateAutoJoin(input(over as Partial<AutoJoinInput>));
    expect(d.join).toBe(false);
    expect(d.reason).toBe(reason);
    expect(d.detail.length).toBeGreaterThan(5);
  });
  it('even an explicit "always" override skips declined meetings and missing credits', () => {
    expect(evaluateAutoJoin(input({ event: ev({ bot_mode: 'send', self_response: 'declined' }) })).reason).toBe('declined');
    expect(evaluateAutoJoin(input({ event: ev({ bot_mode: 'send' }), credits: { ok: false } })).reason).toBe('insufficient_credits');
  });
});

describe('[APP07-F017.2] clash awareness never authorises a bot', () => {
  it('reports overlaps between attended meetings only', () => {
    const a = ev({ id: 'a' });
    const b = ev({ id: 'b', starts_at: a.starts_at + 15 * 60_000 });
    const declined = ev({ id: 'c', self_response: 'declined' });
    const free = ev({ id: 'd', busy: 0 });
    const map = findConflicts([a, b, declined, free]);
    expect(map.get('a')).toEqual(['b']);
    expect(map.get('b')).toEqual(['a']);
    expect(map.has('c')).toBe(false);
    expect(map.has('d')).toBe(false);
    // The clash is informational: with auto-join off the decision is still "do not join".
    expect(evaluateAutoJoin(input({ event: a }, { botAutoJoin: false })).join).toBe(false);
  });
});

describe('[APP02-F009] reservation length', () => {
  it('reserves for the scheduled length, 60 minutes when unknown', () => {
    expect(expectedMinutes(now, now + 45 * 60_000)).toBe(45);
    expect(expectedMinutes(null, null)).toBe(60);
    expect(expectedMinutes(now, now)).toBe(60);
  });
});
