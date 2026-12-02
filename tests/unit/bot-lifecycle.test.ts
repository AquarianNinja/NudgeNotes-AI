import crypto from 'node:crypto';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

vi.hoisted(() => {
  process.env.RECALL_API_KEY = 'rk_test_operator';
  process.env.RECALL_WEBHOOK_SECRET = `whsec_${Buffer.from('nudge-test-webhook-secret-32bytes!').toString('base64')}`;
});

import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { ApiError } from '@/server/lib/http';
import { PLANS } from '@/server/config/plans';
import { setFlag } from '@/server/config/flags';
import { updateSettings, getSettings } from '@/server/services/cs01-identity/settings';
import { CONSENT_WORDING } from '@/server/services/cs14-consent-privacy/consent-gate';
import { saveConnection, type ConnectionRow } from '@/server/services/cs13-calendar/connections';
import { upsertEvent, type NormalizedEvent } from '@/server/services/cs13-calendar/events';
import { setVendorForTests, type BotVendor, type CreateBotInput } from '@/server/services/cs13-bot/vendor';
import { classifyRecall, recallVendor } from '@/server/services/cs13-bot/recall';
import { leaveConfigFromSettings } from '@/server/services/cs13-bot/leaving';
import { approveOverage, settleBotUsage } from '@/server/services/cs13-bot/credits';
import { planAutoJoin } from '@/server/services/cs13-bot/planner';
import {
  applyVendorStatus,
  confirmBotConsent,
  dispatchBot,
  finalizeBot,
  getBotById,
  leaveNow,
  scheduleBot,
  type BotRow,
} from '@/server/services/cs13-bot/service';
import { POST as webhookPOST } from '@/app/api/webhooks/bot/[vendor]/route';

// ───────────── Mock vendor adapter (real Recall mapping, no network) ─────────────
const calls = { create: [] as CreateBotInput[], leave: [] as string[], del: [] as string[] };
const mockVendor: BotVendor = {
  ...recallVendor,
  id: 'recall',
  configured: () => true,
  createBot: async (input) => {
    calls.create.push(input);
    return { vendorBotId: `vb-${calls.create.length}-${crypto.randomUUID()}` };
  },
  leaveCall: async (_k, id) => void calls.leave.push(id),
  deleteScheduledBot: async (_k, id) => void calls.del.push(id),
  getBot: async (_k, id) => ({ id, statuses: [] }),
  audioDownload: async () => ({ url: 'https://files.example.test/bot-audio.mp3', mime: 'audio/mpeg' }),
  classify: classifyRecall,
};
setVendorForTests(mockVendor);
afterAll(() => setVendorForTests(null));

const owner = makeUser({ plan: 'pro', name: 'Ada Owner', email: 'ada@acme.com' });
const MIN = 60_000;

let seq = 0;
function connect(userId: string): ConnectionRow {
  return saveConnection(userId, 'google', { access_token: 'at', refresh_token: 'rt', expires_in: 3600, scope: 'openid email https://www.googleapis.com/auth/calendar.events.readonly' }, []);
}
function addEvent(conn: ConnectionRow, over: Partial<NormalizedEvent> = {}) {
  seq++;
  // Staggered 2 h apart so fixtures never hit the concurrency limit by accident.
  const start = Date.now() + 30 * MIN + seq * 120 * MIN;
  const ev: NormalizedEvent = {
    externalId: `ext-${seq}`,
    seriesId: null,
    title: `Meeting ${seq}`,
    description: `Join Zoom: https://zoom.us/j/8${String(1000000000 + seq)}`,
    location: null,
    startsAt: start,
    endsAt: start + 60 * MIN,
    allDay: false,
    status: 'confirmed',
    selfResponse: 'accepted',
    isOrganizer: true,
    organizerEmail: 'ada@acme.com',
    attendees: [{ email: 'ada@acme.com' }, { email: 'ben@acme.com' }],
    conference: [],
    busy: true,
    ...over,
  };
  upsertEvent({ id: conn.id, user_id: conn.user_id, provider: 'google' }, ev, Date.now());
  return db().get<{ id: string; starts_at: number; ends_at: number }>('SELECT id, starts_at, ends_at FROM calendar_events WHERE user_id = ? AND external_id = ?', [conn.user_id, ev.externalId])!;
}
const consent = { consentConfirmed: true, wordingVersion: CONSENT_WORDING.version };
type RecallBody = {
  automatic_leave: { waiting_room_timeout: number; everyone_left_timeout: { timeout: number }; in_call_recording_timeout?: number };
  recording_config: unknown;
  chat: { on_bot_join: unknown };
  join_at?: string;
  bot_name: string;
} & Record<string, unknown>;
const conn = connect(owner.id);

beforeEach(() => {
  calls.create.length = 0;
  calls.leave.length = 0;
  calls.del.length = 0;
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('[APP02-F002] consent before the bot joins', () => {
  it('manual sends need the user to confirm the recording notice', () => {
    const e = addEvent(conn);
    expect(() => scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id })).toThrow(/Confirm the recording notice/);
    const bot = scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, ...consent });
    expect(bot.consent_state).toBe('confirmed');
    expect(db().get('SELECT kind, method FROM consent_records WHERE id = ?', [bot.consent_record_id])).toEqual({ kind: 'recording', method: 'bot_chat_notice' });
  });

  it('auto-join bots do not join without confirmation when no approved standing consent exists', async () => {
    const user = makeUser({ plan: 'pro' });
    const c = connect(user.id);
    updateSettings(user.id, { botAutoJoin: true, botAutoJoinScope: 'all' });
    const e = addEvent(c);
    planAutoJoin(user.id);
    const bot = db().get<BotRow>('SELECT * FROM bot_sessions WHERE user_id = ? AND meeting_key = ?', [user.id, e.id])!;
    expect(bot.origin).toBe('auto');
    expect(bot.consent_state).toBe('needs_confirmation');
    expect(db().get('SELECT 1 FROM notifications WHERE user_id = ? AND kind = ?', [user.id, 'bot_consent'])).toBeTruthy();
    await dispatchBot(bot.id, e.starts_at - 11 * MIN);
    expect(calls.create).toHaveLength(0);
    expect(getBotById(bot.id)!.state).toBe('scheduled');
    await dispatchBot(bot.id, e.starts_at + 6 * MIN);
    const after = getBotById(bot.id)!;
    expect(after.state).toBe('cancelled');
    expect(after.exit_reason).toBe('consent_not_confirmed');
  });

  it('after the user confirms, the bot joins and posts the recording notice in chat', async () => {
    const user = makeUser({ plan: 'pro' });
    const c = connect(user.id);
    updateSettings(user.id, { botAutoJoin: true, botAutoJoinScope: 'organised' });
    const e = addEvent(c);
    planAutoJoin(user.id);
    const bot = db().get<BotRow>('SELECT * FROM bot_sessions WHERE user_id = ? AND meeting_key = ?', [user.id, e.id])!;
    confirmBotConsent(user.id, bot.id, CONSENT_WORDING.version);
    await dispatchBot(bot.id, e.starts_at - 11 * MIN);
    expect(calls.create).toHaveLength(1);
    expect(calls.create[0].chatNotice).toBe(CONSENT_WORDING.botNotice);
    expect(getBotById(bot.id)!.vendor_bot_id).toBeTruthy();
  });

  it('standing consent is used only when the legally approved flag is on', async () => {
    const user = makeUser({ plan: 'pro' });
    const c = connect(user.id);
    updateSettings(user.id, { botAutoJoin: true, botAutoJoinScope: 'all' });
    setFlag('standing_consent', true);
    try {
      const e = addEvent(c);
      planAutoJoin(user.id);
      const bot = db().get<BotRow>('SELECT * FROM bot_sessions WHERE user_id = ? AND meeting_key = ?', [user.id, e.id])!;
      expect(bot.consent_state).toBe('standing');
      await dispatchBot(bot.id, e.starts_at - 11 * MIN);
      expect(calls.create).toHaveLength(1);
      expect(getBotById(bot.id)!.consent_record_id).toBeTruthy();
    } finally {
      setFlag('standing_consent', false);
    }
  });
});

describe('[APP02-F012] one bot per meeting, several at once', () => {
  it('refuses a second bot for the same meeting (also via its pasted link)', () => {
    const e = addEvent(conn, { description: 'https://zoom.us/j/81112223334' });
    scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, ...consent });
    expect(() => scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, ...consent })).toThrow(/already scheduled/);
    expect(() => scheduleBot({ userId: owner.id, origin: 'paste', meetingUrl: 'https://us02web.zoom.us/j/81112223334?pwd=x', ...consent })).toThrow(/already scheduled/);
  });

  it('treats a personal meeting room link at different times as different meetings', () => {
    const user = makeUser({ plan: 'pro' });
    const room = 'https://zoom.us/my/ada.room';
    const t = Date.now() + 5 * 3600_000;
    scheduleBot({ userId: user.id, origin: 'paste', meetingUrl: room, startsAt: t, durationMinutes: 30, ...consent });
    expect(scheduleBot({ userId: user.id, origin: 'paste', meetingUrl: room, startsAt: t + 2 * 3600_000, durationMinutes: 30, ...consent }).state).toBe('scheduled');
    expect(() => scheduleBot({ userId: user.id, origin: 'paste', meetingUrl: room, startsAt: t + 10 * MIN, durationMinutes: 30, ...consent })).toThrow(/already scheduled/);
  });

  it('allows at most 3 concurrent bots by default (plan engine)', () => {
    expect(PLANS.pro.maxConcurrentBots).toBe(3);
    expect(PLANS.free.maxConcurrentBots).toBe(3);
    const user = makeUser({ plan: 'pro' });
    const startsAt = Date.now() + 3 * 3600_000;
    for (let i = 0; i < 3; i++) scheduleBot({ userId: user.id, origin: 'paste', meetingUrl: `https://meet.google.com/abc-defg-hi${'jkl'[i]}`, startsAt, durationMinutes: 60, ...consent });
    let err: unknown;
    try {
      scheduleBot({ userId: user.id, origin: 'paste', meetingUrl: 'https://meet.google.com/zzz-zzzz-zzz', startsAt: startsAt + 30 * MIN, durationMinutes: 60, ...consent });
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).code).toBe('concurrency_limit');
    // A meeting that does not overlap is fine.
    expect(scheduleBot({ userId: user.id, origin: 'paste', meetingUrl: 'https://meet.google.com/yyy-yyyy-yyy', startsAt: startsAt + 5 * 3600_000, ...consent }).state).toBe('scheduled');
  });
});

describe('[APP02-F009] credit hold before the bot joins', () => {
  it('reserves credits for the scheduled length through the engine, tagged bot_hold', async () => {
    const e = addEvent(conn);
    const bot = scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, ...consent });
    await dispatchBot(bot.id, e.starts_at - 11 * MIN);
    const hold = db().get<{ purpose: string; status: string; amount: number; unit: string }>('SELECT purpose, status, amount, unit FROM credit_reservations WHERE id = ?', [getBotById(bot.id)!.reservation_id]);
    expect(hold).toEqual({ purpose: 'bot_hold', status: 'held', amount: 60, unit: 'credits' });
    expect(getBotById(bot.id)!.reserved_minutes).toBe(60);
  });

  it('does not join when credits are short, and alerts the user with the specific cause', async () => {
    const poor = makeUser({ plan: 'pro' });
    const c = connect(poor.id);
    db().run("INSERT INTO credit_ledger (id, user_id, wallet, unit, amount, kind, created_at) VALUES (?, ?, 'pro', 'credits', -995, 'adjust', ?)", [crypto.randomUUID(), poor.id, Date.now()]);
    const e = addEvent(c);
    const bot = scheduleBot({ userId: poor.id, origin: 'manual', eventId: e.id, ...consent });
    await dispatchBot(bot.id, e.starts_at - 11 * MIN);
    const after = getBotById(bot.id)!;
    expect(calls.create).toHaveLength(0);
    expect(after.state).toBe('failed');
    expect(after.failure_cause).toBe('insufficient_credits');
    expect(db().get('SELECT title FROM notifications WHERE user_id = ? AND dedupe_key = ?', [poor.id, `bot_fail:${e.id}:insufficient_credits`])).toEqual({ title: 'Not enough credits for the bot' });
  });

  it('time beyond the hold becomes a pending charge the user approves (never cut off)', () => {
    const e = addEvent(conn);
    const bot = scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, ...consent });
    const hold = { ticketId: 't1', wallet: 'pro', reservationId: null, minutes: 60, estimate: { wallet: 'pro', unit: 'credits', amount: 60, quantities: { botMinutes: 60 }, local: false } };
    db().run('UPDATE bot_sessions SET hold_json = ? WHERE id = ?', [JSON.stringify(hold), bot.id]);
    const out = settleBotUsage(getBotById(bot.id)!, 75);
    expect(out).toMatchObject({ capturedMinutes: 60, overageMinutes: 15 });
    const pc = db().get<{ status: string; reason: string; amount: number }>('SELECT status, reason, amount FROM pending_charges WHERE id = ?', [out.pendingChargeId]);
    expect(pc).toEqual({ status: 'awaiting_approval', reason: 'bot_overage:15', amount: 15 });
    expect(approveOverage(owner.id, out.pendingChargeId!, null)).toBe(true);
    expect(db().get<{ status: string }>('SELECT status FROM pending_charges WHERE id = ?', [out.pendingChargeId])!.status).toBe('approved');
  });
});

describe('[APP02-F008] leaving rules → vendor configuration', () => {
  it('maps the adjustable defaults to Recall automatic_leave, audio only, chat notice, no output', () => {
    const leave = leaveConfigFromSettings(getSettings(owner.id));
    const body = recallVendor.buildCreateRequest({
      apiKey: 'k',
      meetingUrl: 'https://zoom.us/j/81234567890',
      botName: 'Ada’s notetaker',
      joinAt: Date.now() + 20 * MIN,
      leave,
      chatNotice: CONSENT_WORDING.botNotice,
      reference: 'bot-1',
    }) as unknown as RecallBody;
    expect(body.automatic_leave).toEqual({
      waiting_room_timeout: 18 * 60,
      noone_joined_timeout: 15 * 60,
      everyone_left_timeout: { timeout: 60 },
      bot_detection: { using_participant_events: { timeout: 10 * 60, activate_after: 20 * 60 } },
    });
    expect(body.automatic_leave.in_call_recording_timeout).toBeUndefined();
    expect(body.recording_config).toEqual({ audio_mixed_mp3: {}, video_mixed_mp4: null, video_mixed_layout: 'audio_only' });
    expect(body.chat.on_bot_join).toEqual({ send_to: 'everyone', message: CONSENT_WORDING.botNotice });
    expect(typeof body.join_at).toBe('string');
    // APP07-F017.2: the bot never speaks or acts — no output media or realtime control.
    for (const k of ['output_media', 'automatic_audio_output', 'automatic_video_output', 'realtime_endpoints']) expect(body[k]).toBeUndefined();
  });

  it('uses adjusted values and joins immediately when the meeting is less than 10 minutes away', () => {
    updateSettings(owner.id, { botLeaveEveryoneLeftSeconds: 120, botLeaveWaitingRoomMinutes: 5 });
    const body = recallVendor.buildCreateRequest({
      apiKey: 'k',
      meetingUrl: 'https://zoom.us/j/81234567890',
      botName: 'x'.repeat(60),
      joinAt: Date.now() + 2 * MIN,
      leave: leaveConfigFromSettings(getSettings(owner.id)),
      chatNotice: 'n',
      reference: 'r',
    }) as unknown as RecallBody;
    expect(body.automatic_leave.everyone_left_timeout.timeout).toBe(120);
    expect(body.automatic_leave.waiting_room_timeout).toBe(300);
    expect(body.join_at).toBeUndefined();
    expect(body.bot_name).toHaveLength(50);
    updateSettings(owner.id, { botLeaveEveryoneLeftSeconds: 60, botLeaveWaitingRoomMinutes: 18 });
  });

  it('[APP02-F005] bot names are free text up to 50 characters', () => {
    const e = addEvent(conn);
    expect(() => scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, botName: 'x'.repeat(51), ...consent })).toThrow(/50 characters/);
    expect(scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, botName: 'Ada (notes)', ...consent }).bot_name).toBe('Ada (notes)');
  });
});

describe('[APP02-F007] Recall.ai adapter', () => {
  it('calls the regional Create Bot endpoint with the token header', async () => {
    const fetchMock = vi.fn(async () => Response.json({ id: 'rb-123' }));
    vi.stubGlobal('fetch', fetchMock);
    const out = await recallVendor.createBot({ apiKey: 'rk_live', meetingUrl: 'https://meet.google.com/abc-defg-hij', botName: 'N', joinAt: null, leave: leaveConfigFromSettings(getSettings(owner.id)), chatNotice: 'n', reference: 'r' });
    expect(out.vendorBotId).toBe('rb-123');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://us-west-2.recall.ai/api/v1/bot/');
    expect((init.headers as Record<string, string>).Authorization).toBe('Token rk_live');
  });

  it('maps a rejected meeting URL to an invalid-link error', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{"meeting_url":["Invalid meeting url"]}', { status: 400 })));
    await expect(recallVendor.createBot({ apiKey: 'k', meetingUrl: 'https://zoom.us/j/1', botName: 'N', joinAt: null, leave: leaveConfigFromSettings(getSettings(owner.id)), chatNotice: 'n', reference: 'r' })).rejects.toMatchObject({ kind: 'invalid_link' });
  });

  it('verifies webhook signatures (HMAC-SHA256, v1, replay window)', () => {
    const body = JSON.stringify({ event: 'bot.done', data: { data: { code: 'done' }, bot: { id: 'x' } } });
    const headers = signed(body);
    expect(recallVendor.verifyWebhook(headers, body)).toEqual({ ok: true, messageId: headers.get('webhook-id') });
    expect(recallVendor.verifyWebhook(headers, `${body} `)).toEqual({ ok: false, reason: 'bad_signature' });
    expect(recallVendor.verifyWebhook(signed(body, Math.floor(Date.now() / 1000) - 3600), body)).toEqual({ ok: false, reason: 'stale_timestamp' });
    expect(recallVendor.verifyWebhook(new Headers(), body)).toEqual({ ok: false, reason: 'missing_headers' });
  });
});

function signed(body: string, ts = Math.floor(Date.now() / 1000)) {
  const id = `msg_${crypto.randomUUID()}`;
  const key = Buffer.from(process.env.RECALL_WEBHOOK_SECRET!.slice(6), 'base64');
  const sig = crypto.createHmac('sha256', key).update(`${id}.${ts}.${body}`).digest('base64');
  return new Headers({ 'webhook-id': id, 'webhook-timestamp': String(ts), 'webhook-signature': `v1,${sig}`, 'content-type': 'application/json' });
}

async function postWebhook(vendorBotId: string, code: string, subCode: string | null, at: string) {
  const body = JSON.stringify({ event: `bot.${code}`, data: { data: { code, sub_code: subCode, updated_at: at }, bot: { id: vendorBotId, metadata: {} } } });
  const req = new NextRequest('http://localhost:3002/api/webhooks/bot/recall', { method: 'POST', headers: signed(body), body });
  return webhookPOST(req, { params: Promise.resolve({ vendor: 'recall' }) });
}

describe('[APP02-F008][APP02-F007] status flow: every exit saves', () => {
  it('records, leaves when everyone left, downloads audio as a bot channel and hands off to the pipeline', async () => {
    const e = addEvent(conn);
    const bot = scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, ...consent });
    await dispatchBot(bot.id, e.starts_at - 11 * MIN);
    const vid = getBotById(bot.id)!.vendor_bot_id!;
    const t0 = Date.now();
    const iso = (d: number) => new Date(t0 + d * 1000).toISOString();
    expect((await postWebhook(vid, 'joining_call', null, iso(1))).status).toBe(200);
    await postWebhook(vid, 'in_waiting_room', null, iso(2));
    expect(getBotById(bot.id)!.state).toBe('waiting');
    await postWebhook(vid, 'in_call_recording', null, iso(3));
    const rec = getBotById(bot.id)!;
    expect(rec.state).toBe('recording');
    expect(db().get<{ source: string; calendar_event_id: string }>('SELECT source, calendar_event_id FROM meetings WHERE id = ?', [rec.meeting_id])).toEqual({ source: 'bot', calendar_event_id: e.id });
    await postWebhook(vid, 'call_ended', 'timeout_exceeded_everyone_left', iso(1800));
    expect(getBotById(bot.id)!.state).toBe('processing');
    expect(getBotById(bot.id)!.exit_reason).toBe('everyone_left');
    await postWebhook(vid, 'done', null, iso(1810));
    expect(db().get('SELECT 1 FROM jobs WHERE kind = ? AND idempotency_key = ?', ['bot.finalize', `bot.finalize:${bot.id}`])).toBeTruthy();

    vi.stubGlobal('fetch', vi.fn(async () => new Response(new Uint8Array([0x49, 0x44, 0x33, 1, 2, 3, 4]))));
    expect(await finalizeBot(bot.id)).toEqual({ saved: true });
    const done = getBotById(bot.id)!;
    expect(done.state).toBe('completed');
    const asset = db().get<{ role: string; channel_id: string; mime: string }>('SELECT role, channel_id, mime FROM media_assets WHERE id = ?', [done.audio_asset_id]);
    expect(asset?.role).toBe('original');
    expect(db().get<{ kind: string }>('SELECT kind FROM channels WHERE id = ?', [asset!.channel_id])!.kind).toBe('bot_mixed');
    expect(db().get<{ status: string }>('SELECT status FROM meetings WHERE id = ?', [done.meeting_id])!.status).toBe('awaiting_device_transcription');
    expect(db().get<{ body: string }>("SELECT body FROM notifications WHERE user_id = ? AND kind = 'bot_left' ORDER BY created_at DESC", [owner.id])!.body).toContain('Everyone left');
    const transitions = db().all<{ to_state: string }>("SELECT to_state FROM state_transitions WHERE machine = 'bot' AND entity_id = ? ORDER BY rowid", [bot.id]).map((r) => r.to_state);
    expect(transitions).toEqual(['scheduled', 'joining', 'waiting', 'recording', 'processing', 'completed']);
  });

  it('a bot left in the waiting room fails with "not admitted" and nothing is invented', async () => {
    const e = addEvent(conn);
    const bot = scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, ...consent });
    await dispatchBot(bot.id, e.starts_at - 11 * MIN);
    const vid = getBotById(bot.id)!.vendor_bot_id!;
    applyVendorStatus(bot.id, { code: 'joining_call', subCode: null, at: 1 }, 'poll');
    applyVendorStatus(bot.id, { code: 'in_waiting_room', subCode: null, at: 2 }, 'poll');
    applyVendorStatus(bot.id, { code: 'call_ended', subCode: 'timeout_exceeded_waiting_room', at: 3 }, 'poll');
    const after = getBotById(bot.id)!;
    expect(after.state).toBe('failed');
    expect(after.failure_cause).toBe('not_admitted');
    expect(after.meeting_id).toBeNull();
    expect(db().get<{ status: string }>('SELECT status FROM credit_reservations WHERE id = ?', [after.reservation_id])!.status).toBe('released');
    expect(vid).toBeTruthy();
  });

  it('rejects unsigned webhooks and ignores replays', async () => {
    const body = JSON.stringify({ event: 'bot.done', data: { data: { code: 'done' }, bot: { id: 'nope' } } });
    const bad = new NextRequest('http://localhost:3002/api/webhooks/bot/recall', { method: 'POST', headers: { 'webhook-id': 'm1', 'webhook-timestamp': String(Math.floor(Date.now() / 1000)), 'webhook-signature': 'v1,AAAA' }, body });
    expect((await webhookPOST(bad, { params: Promise.resolve({ vendor: 'recall' }) })).status).toBe(401);
    const headers = signed(body);
    const first = await webhookPOST(new NextRequest('http://localhost:3002/api/webhooks/bot/recall', { method: 'POST', headers, body }), { params: Promise.resolve({ vendor: 'recall' }) });
    const again = await webhookPOST(new NextRequest('http://localhost:3002/api/webhooks/bot/recall', { method: 'POST', headers, body }), { params: Promise.resolve({ vendor: 'recall' }) });
    expect(first.status).toBe(200);
    expect(await again.json()).toMatchObject({ duplicate: true });
  });

  it('"Leave now" asks the vendor to leave; cancelling a scheduled bot releases its hold', async () => {
    const e = addEvent(conn);
    const bot = scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, ...consent });
    await dispatchBot(bot.id, e.starts_at - 11 * MIN);
    applyVendorStatus(bot.id, { code: 'in_call_recording', subCode: null, at: 10 }, 'poll');
    const left = await leaveNow(owner.id, bot.id);
    expect(calls.leave).toEqual([left.vendor_bot_id]);
    expect(left.exit_reason).toBe('left_by_user');
    applyVendorStatus(bot.id, { code: 'call_ended', subCode: 'bot_received_leave_call', at: 20 }, 'poll');
    expect(getBotById(bot.id)!.state).toBe('processing');

    const e2 = addEvent(conn);
    const b2 = scheduleBot({ userId: owner.id, origin: 'manual', eventId: e2.id, ...consent });
    await dispatchBot(b2.id, e2.starts_at - 11 * MIN);
    const cancelled = await leaveNow(owner.id, b2.id, e2.starts_at - 10 * MIN);
    expect(cancelled.state).toBe('cancelled');
    expect(calls.del).toHaveLength(1);
    expect(db().get<{ status: string }>('SELECT status FROM credit_reservations WHERE id = ?', [cancelled.reservation_id])!.status).toBe('released');
  });

  it('never sends delegation instructions to the vendor (focus only, never authorises action)', async () => {
    const e = addEvent(conn);
    const bot = scheduleBot({ userId: owner.id, origin: 'manual', eventId: e.id, instructions: 'Approve the budget if asked', ...consent });
    await dispatchBot(bot.id, e.starts_at - 11 * MIN);
    expect(calls.create).toHaveLength(1);
    const sent = JSON.stringify(recallVendor.buildCreateRequest(calls.create[0]));
    expect(sent).not.toContain('Approve the budget');
  });
});
