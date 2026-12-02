import 'server-only';

/**
 * Meeting-bot vendor adapter (APP02-F007). The product logic (consent, credit hold, leaving
 * rules, alerts) is vendor-neutral; a vendor only creates/removes bots, reports status, and
 * hands back the recorded audio. Bots record audio only (APP02-F006 excluded) and never speak,
 * vote, approve or commit for the user: no output media, only the recording notice in chat.
 */
export interface LeaveConfig {
  /** APP02-F008 defaults: 60 s after everyone leaves. */
  everyoneLeftSeconds: number;
  /** 15 min if nobody joins. */
  noOneJoinedSeconds: number;
  /** 18 min in the waiting room. */
  waitingRoomSeconds: number;
  /** 10 min with only bots… */
  onlyBotsSeconds: number;
  /** …once the bot has been in the call for 20 min. */
  onlyBotsAfterSeconds: number;
}

export interface CreateBotInput {
  apiKey: string;
  meetingUrl: string;
  botName: string;
  /** Scheduled join time (ms); null → join now. */
  joinAt: number | null;
  leave: LeaveConfig;
  /** APP02-F002 recording notice posted in the meeting chat on joining. */
  chatNotice: string;
  /** Our bot session id (opaque) so webhooks can be matched. */
  reference: string;
  now?: number;
}

export interface VendorStatus {
  code: string;
  subCode: string | null;
  at: number;
}

export interface VendorBotInfo {
  id: string;
  statuses: VendorStatus[];
}

export interface WebhookEvent {
  messageId: string | null;
  vendorBotId: string;
  code: string;
  subCode: string | null;
  at: number;
}

export type VendorErrorKind = 'invalid_link' | 'unsupported' | 'auth' | 'transient' | 'rejected';

export class VendorError extends Error {
  constructor(
    public kind: VendorErrorKind,
    public code: string,
    public status?: number,
  ) {
    super(code);
  }
}

export interface BotVendor {
  id: string;
  label: string;
  /** Operator-side configuration present (base URL / region valid). Keys come from resolveRoute(). */
  configured(): boolean;
  /** Pure: the exact request body sent to the vendor (tested for leaving-rule mapping). */
  buildCreateRequest(input: CreateBotInput): Record<string, unknown>;
  createBot(input: CreateBotInput): Promise<{ vendorBotId: string }>;
  leaveCall(apiKey: string, vendorBotId: string): Promise<void>;
  /** Remove a scheduled bot that has not joined yet. */
  deleteScheduledBot(apiKey: string, vendorBotId: string): Promise<void>;
  getBot(apiKey: string, vendorBotId: string): Promise<VendorBotInfo>;
  /** Signed download URL of the mixed audio once the bot is done (null when nothing was recorded). */
  audioDownload(apiKey: string, vendorBotId: string): Promise<{ url: string; mime: string } | null>;
  /** Webhook signature verification per vendor docs. */
  verifyWebhook(headers: Headers, rawBody: string, now?: number): { ok: true; messageId: string | null } | { ok: false; reason: string };
  parseWebhook(body: unknown): WebhookEvent | null;
  /** Map vendor code/sub-code to a vendor-neutral outcome. */
  classify(code: string, subCode: string | null): VendorOutcome;
}

export type BotPhase = 'joining' | 'waiting' | 'recording' | 'left' | 'done' | 'fatal' | 'info';

export type ExitReason =
  | 'everyone_left'
  | 'no_one_joined'
  | 'waiting_room_timeout'
  | 'only_bots'
  | 'host_ended'
  | 'removed'
  | 'left_by_user'
  | 'not_admitted'
  | 'recording_denied'
  | 'silence'
  | 'platform_limit'
  | 'meeting_ended'
  | 'error';

/** APP07-F017.4 specific causes (+ a few honest extras). */
export type FailureCause =
  | 'not_admitted'
  | 'org_blocks_bots'
  | 'invalid_link'
  | 'insufficient_credits'
  | 'expired_calendar'
  | 'unsupported_platform'
  | 'recording_denied'
  | 'concurrency_limit'
  | 'not_configured'
  | 'vendor_error';

export interface VendorOutcome {
  phase: BotPhase;
  exit: ExitReason | null;
  /** Set when this outcome means the bot could not do its job (only meaningful if nothing was recorded). */
  cause: FailureCause | null;
}

type G = { __nudgeBotVendors?: Map<string, BotVendor>; __nudgeBotVendorOverride?: BotVendor | null };
const g = globalThis as unknown as G;

export function registerVendor(v: BotVendor) {
  (g.__nudgeBotVendors ??= new Map()).set(v.id, v);
}

/** Test hook: route every vendor call to a mock adapter. */
export function setVendorForTests(v: BotVendor | null) {
  g.__nudgeBotVendorOverride = v;
}

export function getVendor(id?: string | null): BotVendor | null {
  if (g.__nudgeBotVendorOverride) return g.__nudgeBotVendorOverride;
  const all = g.__nudgeBotVendors ?? new Map<string, BotVendor>();
  return (id ? all.get(id) : all.get('recall')) ?? null;
}
