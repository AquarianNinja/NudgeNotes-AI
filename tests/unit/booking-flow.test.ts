import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { ApiError } from '@/server/lib/http';
import { INVITE_NOTICE } from '@/server/services/cs13-calendar/invite-notice';
import {
  book,
  createPage,
  createType,
  fireReminder,
  icsFor,
  manageCancel,
  manageReschedule,
  manageSlots,
  manageView,
  ownerDecision,
  publicPage,
  publicSlots,
} from '@/server/services/cs13-booking/service';

const DAY = 24 * 3600_000;
const owner = makeUser({ name: 'Ada Host', email: 'ada.host@acme.com' });
const ALL_WEEK = Object.fromEntries(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'].map((d) => [d, [{ start: '09:00', end: '17:00' }]]));

const page = createPage(owner.id, {
  slug: 'ada-host',
  title: 'Meet Ada',
  timezone: 'Europe/London',
  workingHours: ALL_WEEK,
  minNoticeMinutes: 2 * 24 * 60,
  personalLink: 'https://zoom.us/my/ada.host',
  recordingNotice: true,
  markForBot: true,
});

function slots(type = '30-min') {
  const now = Date.now();
  return publicSlots('ada-host', type, now, now + 10 * DAY);
}
const invitee = (email: string) => ({ type: '30-min', name: 'Ben Booker', email, timezone: 'America/New_York' });

async function expectApiError(p: Promise<unknown> | (() => unknown), code: string | number) {
  try {
    await (typeof p === 'function' ? p() : p);
  } catch (e) {
    expect(e).toBeInstanceOf(ApiError);
    if (typeof code === 'number') expect((e as ApiError).status).toBe(code);
    else expect((e as ApiError).code).toBe(code);
    return;
  }
  throw new Error('expected an ApiError');
}

describe('[APP10-F003] public booking page shows free/busy only', () => {
  it('exposes no owner email or calendar details', () => {
    const p = publicPage('ada-host');
    const json = JSON.stringify(p);
    expect(p.hostName).toBe('Ada Host');
    expect(json).not.toContain('ada.host@acme.com');
    expect(p.recordingNotice).toBe(INVITE_NOTICE.text);
    expect(p.types.map((t) => t.slug)).toEqual(['30-min']);
  });

  it('hides slots that clash with busy calendar time', () => {
    const before = slots();
    const target = before[2];
    db().run(
      `INSERT INTO integration_connections (id, user_id, provider, scopes_json, ciphertext, iv, tag, created_at, updated_at) VALUES ('conn-b', ?, 'google', '[]', 'x', 'x', 'x', 0, 0)`,
      [owner.id],
    );
    db().run(
      `INSERT INTO calendar_events (id, user_id, connection_id, provider, external_id, title, starts_at, ends_at, busy, synced_at, created_at, updated_at)
       VALUES ('busy-1', ?, 'conn-b', 'google', 'b1', 'Secret board meeting', ?, ?, 1, 0, 0, 0)`,
      [owner.id, target.start, target.end],
    );
    const after = slots();
    expect(after.some((s) => s.start === target.start)).toBe(false);
    expect(JSON.stringify(after)).not.toContain('Secret');
    db().run("DELETE FROM calendar_events WHERE id = 'busy-1'");
  });
});

describe('[APP10-F003] booking, reschedule and cancel via tokenised links', () => {
  it('books a free slot, emails a manage link and .ics, and never double-books', async () => {
    const s = slots();
    const r = await book('ada-host', { ...invitee('ben@client.io'), startsAt: s[0].start });
    expect(r.token.length).toBeGreaterThan(20);
    expect(r.booking.status).toBe('confirmed');
    expect(r.booking.videoUrl).toBe('https://zoom.us/my/ada.host');
    const row = db().get<{ manage_token_hash: string }>('SELECT manage_token_hash FROM bookings WHERE invitee_email = ?', ['ben@client.io'])!;
    expect(row.manage_token_hash).not.toBe(r.token); // only the hash is stored
    const mail = db().get<{ subject: string; text_body: string }>("SELECT subject, text_body FROM email_outbox WHERE to_email = ? AND kind = 'booking.confirmed'", ['ben@client.io'])!;
    expect(mail.subject).toMatch(/Confirmed/);
    expect(mail.text_body).toContain(`/book/manage/${r.token}`);
    expect(mail.text_body).toContain('.ics');
    expect(mail.text_body).toContain(INVITE_NOTICE.text);
    await expectApiError(book('ada-host', { ...invitee('carl@client.io'), startsAt: s[0].start }), 409);
    expect(slots().some((x) => x.start === s[0].start)).toBe(false);
    // Reminders are email-only jobs before the start (OQ-56).
    expect(db().all("SELECT 1 FROM jobs WHERE kind = 'booking.reminder'").length).toBeGreaterThanOrEqual(2);
  });

  it('booked meetings marked for the bot still wait for the owner to confirm consent (APP02-F002)', async () => {
    const s = slots();
    await book('ada-host', { ...invitee('dora@client.io'), startsAt: s[4].start });
    const b = db().get<{ bot_session_id: string }>('SELECT bot_session_id FROM bookings WHERE invitee_email = ?', ['dora@client.io'])!;
    const bot = db().get<{ origin: string; consent_state: string; state: string }>('SELECT origin, consent_state, state FROM bot_sessions WHERE id = ?', [b.bot_session_id])!;
    expect(bot).toEqual({ origin: 'booking', consent_state: 'needs_confirmation', state: 'scheduled' });
  });

  it('reschedules and cancels only with the right token', async () => {
    const s = slots();
    const { token } = await book('ada-host', { ...invitee('eve@client.io'), startsAt: s[8].start });
    expect(manageView(token).status).toBe('confirmed');
    expect(() => manageView('x'.repeat(32))).toThrow(/not valid/);
    const options = manageSlots(token, Date.now(), Date.now() + 10 * DAY);
    expect(options.some((o) => o.start === s[8].start)).toBe(true); // its own time is not "busy"
    const target = options.find((o) => o.start > s[8].start + 3 * 3600_000)!;
    const moved = await manageReschedule(token, target.start);
    expect(moved.startsAt).toBe(target.start);
    expect(slots().some((x) => x.start === s[8].start)).toBe(true); // old time freed
    expect(db().get("SELECT 1 FROM email_outbox WHERE to_email = 'eve@client.io' AND kind = 'booking.rescheduled'")).toBeTruthy();
    // A reminder for the old time is skipped.
    expect(await fireReminder({ bookingId: db().get<{ id: string }>("SELECT id FROM bookings WHERE invitee_email = 'eve@client.io'")!.id, startsAt: s[8].start })).toEqual({ skipped: true });

    const ics = icsFor(token);
    expect(ics.body).toContain('BEGIN:VCALENDAR');
    expect(ics.body).toMatch(/UID:.*@nudge-notes/);
    expect(ics.body).toContain('zoom.us/my/ada.host');

    expect((await manageCancel(token)).status).toBe('cancelled');
    await expectApiError(manageCancel(token), 'conflict');
    expect(icsFor(token).body).toContain('STATUS:CANCELLED');
  });
});

describe('[APP10-F003] spam limits, approval step, payments flag', () => {
  it('rejects the honeypot and caps bookings per email per day', async () => {
    const s = slots();
    await expectApiError(book('ada-host', { ...invitee('bot@spam.io'), startsAt: s[10].start, website: 'http://spam' }), 'bad_request');
    for (let i = 0; i < 3; i++) await book('ada-host', { ...invitee('fan@client.io'), startsAt: s[12 + i * 2].start });
    await expectApiError(book('ada-host', { ...invitee('fan@client.io'), startsAt: s[20].start }), 429);
  });

  it('holds bookings for approval when the meeting type requires it', async () => {
    createType(owner.id, page.id, { slug: 'deep-dive', name: 'Deep dive', durationMinutes: 60, requiresApproval: true, questions: [{ id: 'topic', label: 'Topic', type: 'text', required: true }] });
    const s = slots('deep-dive');
    await expectApiError(book('ada-host', { ...invitee('gus@client.io'), type: 'deep-dive', startsAt: s[0].start }), 'bad_request'); // required question
    const r = await book('ada-host', { ...invitee('gus@client.io'), type: 'deep-dive', startsAt: s[0].start, answers: { topic: 'Pricing' } });
    expect(r.booking.status).toBe('pending_approval');
    expect(r.booking.videoUrl).toBeNull();
    const id = db().get<{ id: string }>("SELECT id FROM bookings WHERE invitee_email = 'gus@client.io'")!.id;
    expect((await ownerDecision(owner.id, id, 'approve')).status).toBe('confirmed');
    await expectApiError(ownerDecision(owner.id, id, 'approve'), 'conflict');
  });

  it('keeps paid bookings behind the booking_payments flag (OQ-55)', () => {
    expect(() => createType(owner.id, page.id, { slug: 'paid-call', name: 'Paid', durationMinutes: 30, price: { amount: 50, currency: 'GBP' } })).toThrow(/not available yet/);
  });
});
