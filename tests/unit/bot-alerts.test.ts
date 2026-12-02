import { afterEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/server/db';
import { makeUser } from '../helpers/factories';
import { alertBotFailure, botFailureDedupeKey, BOT_ALERT_WINDOW_MS } from '@/server/services/cs13-bot/alerts';
import { FAILURE_COPY } from '@/server/services/cs13-bot/leaving';
import { classifyRecall } from '@/server/services/cs13-bot/recall';

const user = makeUser();
const bot = { user_id: user.id, meeting_key: 'evt-123', title: 'Quarterly review' };

afterEach(() => vi.useRealTimers());

describe('[APP07-F017.4] bot failure alerts', () => {
  it('sends one alert per meeting per cause within 30 minutes', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-01T09:00:00Z'));
    const first = alertBotFailure(bot, 'not_admitted');
    expect(first).toBeTruthy();
    vi.setSystemTime(new Date('2026-12-01T09:20:00Z'));
    expect(alertBotFailure(bot, 'not_admitted')).toBeNull();
    // A different cause for the same meeting is a separate alert.
    expect(alertBotFailure(bot, 'invalid_link')).toBeTruthy();
    vi.setSystemTime(new Date(Date.parse('2026-12-01T09:00:00Z') + BOT_ALERT_WINDOW_MS + 60_000));
    expect(alertBotFailure(bot, 'not_admitted')).toBeTruthy();
    const rows = db().all<{ dedupe_key: string; kind: string }>('SELECT dedupe_key, kind FROM notifications WHERE user_id = ? ORDER BY created_at', [user.id]);
    expect(rows.map((r) => r.dedupe_key)).toEqual([botFailureDedupeKey('evt-123', 'not_admitted'), botFailureDedupeKey('evt-123', 'invalid_link'), botFailureDedupeKey('evt-123', 'not_admitted')]);
    expect(rows.every((r) => r.kind === 'bot_failure')).toBe(true);
  });

  it('names a specific cause with an action for each required case', () => {
    for (const cause of ['not_admitted', 'org_blocks_bots', 'invalid_link', 'insufficient_credits', 'expired_calendar', 'unsupported_platform'] as const) {
      expect(FAILURE_COPY[cause].title.length).toBeGreaterThan(5);
      expect(FAILURE_COPY[cause].body.length).toBeGreaterThan(20);
    }
  });

  it('queues the optional email only when the user opted in for bot failures', () => {
    const u = makeUser();
    alertBotFailure({ user_id: u.id, meeting_key: 'm1', title: 'Sync' }, 'org_blocks_bots');
    expect(db().get('SELECT 1 FROM email_outbox WHERE related_user_id = ?', [u.id])).toBeUndefined();
    db().run("INSERT INTO notification_prefs (user_id, kind, in_app, push, email) VALUES (?, 'bot_failure', 1, 1, 1)", [u.id]);
    alertBotFailure({ user_id: u.id, meeting_key: 'm2', title: 'Sync' }, 'org_blocks_bots');
    expect(db().get<{ kind: string }>('SELECT kind FROM email_outbox WHERE related_user_id = ?', [u.id])!.kind).toBe('notify:bot_failure');
  });

  it('maps vendor sub-codes to the specific causes', () => {
    expect(classifyRecall('call_ended', 'bot_kicked_from_waiting_room').cause).toBe('not_admitted');
    expect(classifyRecall('call_ended', 'timeout_exceeded_waiting_room').cause).toBe('not_admitted');
    expect(classifyRecall('fatal', 'zoom_bot_blocked').cause).toBe('org_blocks_bots');
    expect(classifyRecall('fatal', 'google_meet_organisation_restricted').cause).toBe('org_blocks_bots');
    expect(classifyRecall('fatal', 'meeting_link_invalid').cause).toBe('invalid_link');
    expect(classifyRecall('fatal', 'meeting_password_incorrect').cause).toBe('invalid_link');
    expect(classifyRecall('fatal', 'microsoft_teams_townhall_meeting_not_supported').cause).toBe('unsupported_platform');
    expect(classifyRecall('fatal', 'something_new').cause).toBe('vendor_error');
    expect(classifyRecall('call_ended', 'timeout_exceeded_everyone_left')).toEqual({ phase: 'left', exit: 'everyone_left', cause: null });
    expect(classifyRecall('call_ended', 'timeout_exceeded_only_bots_detected_using_participant_events').exit).toBe('only_bots');
  });
});
