import 'server-only';
import crypto from 'node:crypto';
import { env } from '@/server/config/env';
import { registerVendor, VendorError, type BotVendor, type CreateBotInput, type VendorOutcome, type WebhookEvent } from './vendor';

/**
 * Recall.ai adapter (APP02-F007: Zoom, Google Meet, Microsoft Teams, Webex, GoTo Meeting).
 * Docs: Create Bot (POST /api/v1/bot/), Remove Bot From Call (POST /api/v1/bot/{id}/leave_call/),
 * Delete Scheduled Bot (DELETE /api/v1/bot/{id}/), Retrieve Bot (GET /api/v1/bot/{id}/),
 * status webhooks `bot.*` with data.data.code / sub_code, signatures `webhook-*` (or legacy `svix-*`)
 * HMAC-SHA256 over "{id}.{timestamp}.{body}" with the base64 key after "whsec_".
 */
export const RECALL_REGIONS = ['us-west-2', 'us-east-1', 'eu-central-1', 'ap-northeast-1'] as const;
const SIGNATURE_TOLERANCE_S = 5 * 60;

export function recallBaseUrl(): string | null {
  const region = env().RECALL_REGION;
  return (RECALL_REGIONS as readonly string[]).includes(region) ? `https://${region}.recall.ai` : null;
}

/** Workspace webhook secret (whsec_…), from the shared env schema. */
export function recallWebhookSecret(): string | null {
  const v = env().RECALL_WEBHOOK_SECRET;
  return v && v.startsWith('whsec_') ? v : null;
}

async function call(apiKey: string, method: string, path: string, body?: unknown) {
  const base = recallBaseUrl();
  if (!base) throw new VendorError('auth', 'region_not_configured');
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers: { Authorization: `Token ${apiKey}`, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new VendorError('transient', 'network_error');
  }
  if (res.ok) {
    const text = await res.text();
    return text ? (JSON.parse(text) as Record<string, unknown>) : {};
  }
  const errText = await res.text().catch(() => '');
  if (res.status === 401 || res.status === 403) throw new VendorError('auth', `http_${res.status}`, res.status);
  if (res.status === 429 || res.status >= 500) throw new VendorError('transient', `http_${res.status}`, res.status);
  if (res.status === 400 && /meeting_url|meeting url|invalid url|not a valid/i.test(errText)) throw new VendorError('invalid_link', 'meeting_url_rejected', 400);
  if (res.status === 404) throw new VendorError('rejected', 'not_found', 404);
  throw new VendorError('rejected', `http_${res.status}`, res.status);
}

const ORG_BLOCKS = new Set([
  'zoom_bot_blocked',
  'google_meet_bot_blocked',
  'zoom_email_blocked_by_admin',
  'google_meet_organisation_restricted',
  'zoom_authorized_participants_only',
  'zoom_anonymous_join_not_allowed',
  'zoom_sdk_key_blocked_by_host_admin',
  'zoom_web_disallowed',
  'zoom_account_blocked',
  'meeting_requires_sign_in',
  'zoom_sso_login_required',
  'zoom_email_required',
  'microsoft_teams_bot_not_invited',
  'google_meet_knocking_disabled',
  'meeting_locked',
]);
const INVALID_LINK = new Set([
  'meeting_not_found',
  'meeting_link_invalid',
  'meeting_link_expired',
  'meeting_password_incorrect',
  'webex_pin_required',
  'webex_password_required',
  'zoom_invalid_join_token',
  'zoom_meeting_not_accessible',
  'meeting_not_accessible',
  'zoom_invalid_webinar_invite',
]);
const UNSUPPORTED = new Set([
  'zoom_events_not_supported',
  'microsoft_teams_townhall_meeting_not_supported',
  'microsoft_teams_breakout_room_unsupported',
  'missing_webinar_license',
  'zoom_registration_required',
  'meeting_requires_registration',
  'zoom_government_not_supported',
]);

export function classifyRecall(code: string, subCode: string | null): VendorOutcome {
  const sc = subCode ?? '';
  switch (code) {
    case 'joining_call':
      return { phase: 'joining', exit: null, cause: null };
    case 'in_waiting_room':
      return { phase: 'waiting', exit: null, cause: null };
    case 'in_call_not_recording':
    case 'recording_permission_allowed':
      return { phase: 'waiting', exit: null, cause: null };
    case 'recording_permission_denied':
      return { phase: 'waiting', exit: 'recording_denied', cause: 'recording_denied' };
    case 'in_call_recording':
      return { phase: 'recording', exit: null, cause: null };
    case 'call_ended': {
      if (sc === 'timeout_exceeded_everyone_left') return { phase: 'left', exit: 'everyone_left', cause: null };
      if (sc === 'timeout_exceeded_noone_joined') return { phase: 'left', exit: 'no_one_joined', cause: null };
      if (sc === 'timeout_exceeded_waiting_room' || sc === 'call_ended_by_platform_waiting_room_timeout')
        return { phase: 'left', exit: 'waiting_room_timeout', cause: 'not_admitted' };
      if (sc === 'bot_kicked_from_waiting_room') return { phase: 'left', exit: 'not_admitted', cause: 'not_admitted' };
      if (sc.startsWith('timeout_exceeded_only_bots')) return { phase: 'left', exit: 'only_bots', cause: null };
      if (sc === 'timeout_exceeded_silence_detected') return { phase: 'left', exit: 'silence', cause: null };
      if (sc === 'timeout_exceeded_recording_permission_denied') return { phase: 'left', exit: 'recording_denied', cause: 'recording_denied' };
      if (sc === 'bot_kicked_from_call') return { phase: 'left', exit: 'removed', cause: null };
      if (sc === 'bot_received_leave_call') return { phase: 'left', exit: 'left_by_user', cause: null };
      if (sc === 'call_ended_by_host') return { phase: 'left', exit: 'host_ended', cause: null };
      if (sc === 'call_ended_by_platform_max_length' || sc === 'call_ended_by_platform_idle') return { phase: 'left', exit: 'platform_limit', cause: null };
      if (sc === 'meeting_not_started') return { phase: 'left', exit: 'no_one_joined', cause: null };
      return { phase: 'left', exit: 'meeting_ended', cause: null };
    }
    case 'done':
      return { phase: 'done', exit: null, cause: null };
    case 'fatal': {
      if (ORG_BLOCKS.has(sc) || /_bot_blocked$|blocked_by_admin/.test(sc)) return { phase: 'fatal', exit: 'error', cause: 'org_blocks_bots' };
      if (INVALID_LINK.has(sc)) return { phase: 'fatal', exit: 'error', cause: 'invalid_link' };
      if (UNSUPPORTED.has(sc)) return { phase: 'fatal', exit: 'error', cause: 'unsupported_platform' };
      return { phase: 'fatal', exit: 'error', cause: 'vendor_error' };
    }
    default:
      return { phase: 'info', exit: null, cause: null };
  }
}

export const recallVendor: BotVendor = {
  id: 'recall',
  label: 'Recall.ai',
  configured: () => !!recallBaseUrl(),

  buildCreateRequest(input: CreateBotInput) {
    const now = input.now ?? Date.now();
    const body: Record<string, unknown> = {
      meeting_url: input.meetingUrl,
      bot_name: input.botName.slice(0, 50),
      // Audio only (APP02-F006 excluded): mixed MP3, no video artifact.
      recording_config: { audio_mixed_mp3: {}, video_mixed_mp4: null, video_mixed_layout: 'audio_only' },
      // APP02-F008 leaving rules. No in_call_recording_timeout: never cut off mid-meeting (APP02-F009).
      automatic_leave: {
        waiting_room_timeout: Math.max(30, input.leave.waitingRoomSeconds),
        noone_joined_timeout: Math.max(30, input.leave.noOneJoinedSeconds),
        everyone_left_timeout: { timeout: Math.max(1, input.leave.everyoneLeftSeconds) },
        bot_detection: {
          using_participant_events: { timeout: Math.max(10, input.leave.onlyBotsSeconds), activate_after: Math.max(1, input.leave.onlyBotsAfterSeconds) },
        },
      },
      // APP02-F002: recording notice in the meeting chat on joining. The bot posts nothing else.
      chat: { on_bot_join: { send_to: 'everyone', message: input.chatNotice } },
      metadata: { nudge_ref: input.reference },
    };
    // Scheduled bots need join_at ≥ 10 minutes ahead; otherwise the bot joins now (ad-hoc).
    if (input.joinAt && input.joinAt - now >= 10 * 60_000) body.join_at = new Date(input.joinAt).toISOString();
    return body;
  },

  async createBot(input) {
    const data = await call(input.apiKey, 'POST', '/api/v1/bot/', this.buildCreateRequest(input));
    const id = typeof data.id === 'string' ? data.id : null;
    if (!id) throw new VendorError('transient', 'missing_bot_id');
    return { vendorBotId: id };
  },

  async leaveCall(apiKey, vendorBotId) {
    await call(apiKey, 'POST', `/api/v1/bot/${encodeURIComponent(vendorBotId)}/leave_call/`);
  },

  async deleteScheduledBot(apiKey, vendorBotId) {
    await call(apiKey, 'DELETE', `/api/v1/bot/${encodeURIComponent(vendorBotId)}/`);
  },

  async getBot(apiKey, vendorBotId) {
    const data = await call(apiKey, 'GET', `/api/v1/bot/${encodeURIComponent(vendorBotId)}/`);
    const changes = Array.isArray(data.status_changes) ? (data.status_changes as { code?: string; sub_code?: string | null; created_at?: string }[]) : [];
    return {
      id: vendorBotId,
      statuses: changes
        .filter((c) => typeof c.code === 'string')
        .map((c) => ({ code: c.code!, subCode: c.sub_code ?? null, at: c.created_at ? Date.parse(c.created_at) : Date.now() })),
    };
  },

  async audioDownload(apiKey, vendorBotId) {
    const data = await call(apiKey, 'GET', `/api/v1/bot/${encodeURIComponent(vendorBotId)}/`);
    const recordings = Array.isArray(data.recordings) ? (data.recordings as Record<string, unknown>[]) : [];
    const rec = recordings[0];
    if (!rec) return null;
    const shortcut = (rec.media_shortcuts as { audio_mixed?: { data?: { download_url?: string }; format?: string } } | undefined)?.audio_mixed;
    if (shortcut?.data?.download_url) return { url: shortcut.data.download_url, mime: shortcut.format === 'raw' ? 'audio/wav' : 'audio/mpeg' };
    if (typeof rec.id === 'string') {
      const list = await call(apiKey, 'GET', `/api/v1/audio_mixed/?recording_id=${encodeURIComponent(rec.id)}`);
      const results = Array.isArray(list.results) ? (list.results as { data?: { download_url?: string }; format?: string }[]) : [];
      const first = results.find((r) => r.data?.download_url);
      if (first) return { url: first.data!.download_url!, mime: first.format === 'raw' ? 'audio/wav' : 'audio/mpeg' };
    }
    return null;
  },

  verifyWebhook(headers, rawBody, now = Date.now()) {
    const secret = recallWebhookSecret();
    if (!secret) return { ok: false, reason: 'not_configured' };
    const id = headers.get('webhook-id') ?? headers.get('svix-id');
    const ts = headers.get('webhook-timestamp') ?? headers.get('svix-timestamp');
    const sigHeader = headers.get('webhook-signature') ?? headers.get('svix-signature');
    if (!id || !ts || !sigHeader) return { ok: false, reason: 'missing_headers' };
    const tsNum = Number(ts);
    if (!Number.isFinite(tsNum) || Math.abs(now / 1000 - tsNum) > SIGNATURE_TOLERANCE_S) return { ok: false, reason: 'stale_timestamp' };
    let key: Buffer;
    try {
      key = Buffer.from(secret.slice('whsec_'.length), 'base64');
    } catch {
      return { ok: false, reason: 'bad_secret' };
    }
    const expected = crypto.createHmac('sha256', key).update(`${id}.${ts}.${rawBody}`).digest();
    for (const part of sigHeader.split(' ')) {
      const [version, sig] = part.split(',');
      if (version !== 'v1' || !sig) continue;
      let given: Buffer;
      try {
        given = Buffer.from(sig, 'base64');
      } catch {
        continue;
      }
      if (given.length === expected.length && crypto.timingSafeEqual(given, expected)) return { ok: true, messageId: id };
    }
    return { ok: false, reason: 'bad_signature' };
  },

  parseWebhook(body): WebhookEvent | null {
    const b = body as { event?: string; data?: { data?: { code?: string; sub_code?: string | null; updated_at?: string }; bot?: { id?: string } } } | null;
    if (!b?.event?.startsWith('bot.') || !b.data?.bot?.id) return null;
    const code = b.data.data?.code ?? b.event.slice(4);
    return {
      messageId: null,
      vendorBotId: b.data.bot.id,
      code,
      subCode: b.data.data?.sub_code ?? null,
      at: b.data.data?.updated_at ? Date.parse(b.data.data.updated_at) : Date.now(),
    };
  },

  classify: classifyRecall,
};

registerVendor(recallVendor);
