import { describe, expect, it } from 'vitest';
import { computeSlots, isSlotAvailable, validateWorkingHours, type SlotRules } from '@/server/services/cs13-booking/slots';
import { dayKey, zonedParts, zonedToEpoch } from '@/server/services/cs13-booking/tz';

const MIN = 60_000;
const london = (y: number, m: number, d: number, h: number, min = 0) => zonedToEpoch(y, m, d, h, min, 'Europe/London');
const base: SlotRules = {
  timezone: 'Europe/London',
  workingHours: { mon: [{ start: '09:00', end: '17:00' }], tue: [{ start: '09:00', end: '17:00' }] },
  durationMinutes: 30,
  stepMinutes: 30,
  minNoticeMinutes: 0,
  bufferBeforeMinutes: 0,
  bufferAfterMinutes: 0,
  dailyLimit: null,
  horizonDays: 60,
};
// Monday 2 Nov 2026 (GMT, after the October change).
const MON = { y: 2026, m: 11, d: 2 };

describe('[APP10-F003] booking slots: working hours, notice, buffers, limits', () => {
  it('offers slots only inside working hours in the host time zone', () => {
    const now = london(MON.y, MON.m, MON.d - 1, 12);
    const slots = computeSlots(base, { from: london(MON.y, MON.m, MON.d, 0), to: london(MON.y, MON.m, MON.d, 23, 59), now, busy: [], booked: [] });
    expect(slots).toHaveLength(16);
    expect(slots[0].start).toBe(london(MON.y, MON.m, MON.d, 9));
    expect(slots.at(-1)!.start).toBe(london(MON.y, MON.m, MON.d, 16, 30));
    expect(slots.every((s) => s.end - s.start === 30 * MIN)).toBe(true);
  });

  it('respects minimum notice', () => {
    const now = london(MON.y, MON.m, MON.d, 10, 5);
    const slots = computeSlots({ ...base, minNoticeMinutes: 60 }, { from: now, to: london(MON.y, MON.m, MON.d, 23), now, busy: [], booked: [] });
    expect(slots[0].start).toBe(london(MON.y, MON.m, MON.d, 11, 30));
  });

  it('keeps buffers around busy calendar time and around existing bookings', () => {
    const now = london(MON.y, MON.m, MON.d - 1, 12);
    const busy = [{ start: london(MON.y, MON.m, MON.d, 12), end: london(MON.y, MON.m, MON.d, 13) }];
    const rules = { ...base, bufferBeforeMinutes: 15, bufferAfterMinutes: 15 };
    const starts = computeSlots(rules, { from: london(MON.y, MON.m, MON.d, 0), to: london(MON.y, MON.m, MON.d, 23), now, busy, booked: [] }).map((s) => s.start);
    expect(starts).toContain(london(MON.y, MON.m, MON.d, 11));
    expect(starts).not.toContain(london(MON.y, MON.m, MON.d, 11, 30));
    expect(starts).not.toContain(london(MON.y, MON.m, MON.d, 12));
    expect(starts).not.toContain(london(MON.y, MON.m, MON.d, 13));
    expect(starts).toContain(london(MON.y, MON.m, MON.d, 13, 30));
    // Buffers belong to bookings: the existing booking's after-buffer plus the new slot's before-buffer
    // keep a 30-minute gap after a 15:00–15:30 booking.
    const booked = [{ start: london(MON.y, MON.m, MON.d, 15), end: london(MON.y, MON.m, MON.d, 15, 30) }];
    const s2 = computeSlots({ ...rules, stepMinutes: 15 }, { from: london(MON.y, MON.m, MON.d, 0), to: london(MON.y, MON.m, MON.d, 23), now, busy: [], booked }).map((s) => s.start);
    expect(s2).not.toContain(london(MON.y, MON.m, MON.d, 15, 30));
    expect(s2).not.toContain(london(MON.y, MON.m, MON.d, 15, 45));
    expect(s2).toContain(london(MON.y, MON.m, MON.d, 16));
    expect(s2).toContain(london(MON.y, MON.m, MON.d, 14));
    expect(s2).not.toContain(london(MON.y, MON.m, MON.d, 14, 15));
  });

  it('applies the daily limit per host-local day', () => {
    const now = london(MON.y, MON.m, MON.d - 1, 12);
    const booked = [
      { start: london(MON.y, MON.m, MON.d, 9), end: london(MON.y, MON.m, MON.d, 9, 30) },
      { start: london(MON.y, MON.m, MON.d, 10), end: london(MON.y, MON.m, MON.d, 10, 30) },
    ];
    const slots = computeSlots({ ...base, dailyLimit: 2 }, { from: london(MON.y, MON.m, MON.d, 0), to: london(MON.y, MON.m, MON.d + 1, 23), now, busy: [], booked });
    expect(slots.some((s) => dayKey(s.start, 'Europe/London') === '2026-11-02')).toBe(false);
    expect(slots.some((s) => dayKey(s.start, 'Europe/London') === '2026-11-03')).toBe(true);
  });

  it('stops at the booking horizon', () => {
    const now = london(MON.y, MON.m, MON.d - 1, 12);
    const slots = computeSlots({ ...base, horizonDays: 1 }, { from: now, to: now + 30 * 24 * 60 * MIN, now, busy: [], booked: [] });
    expect(slots.every((s) => s.start <= now + 24 * 60 * MIN)).toBe(true);
  });

  it('re-checks a requested slot server-side (stale client)', () => {
    const now = london(MON.y, MON.m, MON.d - 1, 12);
    const at = london(MON.y, MON.m, MON.d, 10);
    expect(isSlotAvailable(base, at, { now, busy: [], booked: [] })).toBe(true);
    expect(isSlotAvailable(base, at, { now, busy: [{ start: at, end: at + 30 * MIN }], booked: [] })).toBe(false);
    expect(isSlotAvailable(base, at + 7 * MIN, { now, busy: [], booked: [] })).toBe(false);
  });

  it('validates working-hours input', () => {
    expect(validateWorkingHours({ mon: [{ start: '09:00', end: '17:00' }] })).not.toBeNull();
    expect(validateWorkingHours({ mon: [{ start: '18:00', end: '09:00' }] })).toBeNull();
    expect(validateWorkingHours({ funday: [] })).toBeNull();
  });
});

describe('[APP10-F003] time zones incl. DST', () => {
  it('converts wall-clock times with the offset in force that day (New York spring forward)', () => {
    // 2026-03-08 is the US spring-forward Sunday.
    expect(new Date(zonedToEpoch(2026, 3, 1, 9, 0, 'America/New_York')).toISOString()).toBe('2026-03-01T14:00:00.000Z');
    expect(new Date(zonedToEpoch(2026, 3, 8, 9, 0, 'America/New_York')).toISOString()).toBe('2026-03-08T13:00:00.000Z');
    // Non-existent 02:30 moves past the gap to 03:30 EDT.
    expect(new Date(zonedToEpoch(2026, 3, 8, 2, 30, 'America/New_York')).toISOString()).toBe('2026-03-08T07:30:00.000Z');
  });

  it('resolves the repeated hour at fall-back to its first occurrence', () => {
    expect(new Date(zonedToEpoch(2026, 11, 1, 1, 30, 'America/New_York')).toISOString()).toBe('2026-11-01T05:30:00.000Z');
    expect(new Date(zonedToEpoch(2026, 11, 1, 9, 0, 'America/New_York')).toISOString()).toBe('2026-11-01T14:00:00.000Z');
  });

  it('keeps working hours at local 09:00 across the London DST change', () => {
    const rules: SlotRules = { ...base, workingHours: { fri: [{ start: '09:00', end: '10:00' }], mon: [{ start: '09:00', end: '10:00' }] }, durationMinutes: 60, stepMinutes: 60 };
    const now = Date.UTC(2026, 2, 20);
    const slots = computeSlots(rules, { from: Date.UTC(2026, 2, 26), to: Date.UTC(2026, 2, 31), now, busy: [], booked: [] });
    const iso = slots.map((s) => new Date(s.start).toISOString());
    expect(iso).toContain('2026-03-27T09:00:00.000Z'); // Friday, GMT
    expect(iso).toContain('2026-03-30T08:00:00.000Z'); // Monday, BST (UTC+1)
    for (const s of slots) expect(zonedParts(s.start, 'Europe/London').h).toBe(9);
  });

  it('computes slots for a host in Asia/Kolkata (non-hour offset)', () => {
    const rules: SlotRules = { ...base, timezone: 'Asia/Kolkata', workingHours: { mon: [{ start: '10:00', end: '11:00' }] } };
    const slots = computeSlots(rules, { from: Date.UTC(2026, 10, 1), to: Date.UTC(2026, 10, 3), now: Date.UTC(2026, 9, 30), busy: [], booked: [] });
    expect(slots.map((s) => new Date(s.start).toISOString())).toEqual(['2026-11-02T04:30:00.000Z', '2026-11-02T05:00:00.000Z']);
  });
});
