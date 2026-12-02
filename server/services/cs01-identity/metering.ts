import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { PLANS, CREDIT_RATES } from '@/server/config/plans';
import { operatorKey, readUserKey, type ProviderId } from './vault';

/**
 * Metering and Authorization middleware (X-15, APP07-F022, APP01-F071).
 * No feature calls an AI/STT provider directly: adapters require a MeteringTicket, which only
 * `authorize()` can mint. Estimates come before chargeable work; budgets gate automatic work;
 * active recordings are never interrupted for cost; no automatic purchases or overage.
 */
declare const ticketBrand: unique symbol;
export type MeteringTicket = {
  readonly [ticketBrand]: true;
  id: string;
  userId: string;
  activity: Activity;
  provider: ProviderId;
  wallet: 'pro' | 'byok';
  /** Server-side secret for the adapter; never serialised to clients. */
  apiKey: string;
  reservationId: string | null;
  meetingId: string | null;
  jobId: string | null;
  estimate: Estimate;
};

export type Activity =
  | 'transcription'
  | 'live_transcription'
  | 'notes'
  | 'title'
  | 'mindnote'
  | 'infographic'
  | 'scorecard'
  | 'report'
  | 'speaker_clues'
  | 'cleanup'
  | 'drafting'
  | 'sensitive_suggestions'
  | 'photo_ocr'
  | 'bot_minutes'
  | 'diary_ai'
  | 'enhancement';

export interface UsageQuantities {
  inputTokens?: number;
  outputTokens?: number;
  audioSeconds?: number;
  botMinutes?: number;
}

export interface Estimate {
  wallet: 'pro' | 'byok';
  /** Pro: credits. BYOK: provider-native units (tokens or audio_seconds). Never interchangeable. */
  unit: 'credits' | 'tokens' | 'audio_seconds';
  amount: number;
  quantities: UsageQuantities;
  local: false;
}

export type RouteResolution =
  | { ok: true; wallet: 'pro' | 'byok'; apiKey: string }
  | { ok: false; reason: 'not_configured'; hint: string };

/** Which wallet pays and which key is used: BYOK first, then Pro operator keys (APP01-F005, APP01-F071). */
export function resolveRoute(userId: string, provider: ProviderId): RouteResolution {
  const own = readUserKey(userId, provider);
  if (own) return { ok: true, wallet: 'byok', apiKey: own };
  const user = db().get<{ plan: 'free' | 'pro' }>('SELECT plan FROM users WHERE id = ?', [userId]);
  if (user && PLANS[user.plan].appCloud) {
    const op = operatorKey(provider);
    if (op) return { ok: true, wallet: 'pro', apiKey: op };
    return { ok: false, reason: 'not_configured', hint: `App-provided ${provider} is not configured by the operator. Add your own key in Settings → AI keys.` };
  }
  return { ok: false, reason: 'not_configured', hint: `Add your own ${provider} key in Settings → AI keys, or upgrade to Pro.` };
}

export function estimate(wallet: 'pro' | 'byok', q: UsageQuantities): Estimate {
  if (wallet === 'pro') {
    const credits =
      ((q.inputTokens ?? 0) / 1000) * CREDIT_RATES.llmInputPer1k +
      ((q.outputTokens ?? 0) / 1000) * CREDIT_RATES.llmOutputPer1k +
      ((q.audioSeconds ?? 0) / 60) * CREDIT_RATES.sttPerMinute +
      (q.botMinutes ?? 0) * CREDIT_RATES.botPerMinute;
    return { wallet, unit: 'credits', amount: Math.round(credits * 100) / 100, quantities: q, local: false };
  }
  if (q.audioSeconds || q.botMinutes) {
    return { wallet, unit: 'audio_seconds', amount: (q.audioSeconds ?? 0) + (q.botMinutes ?? 0) * 60, quantities: q, local: false };
  }
  return { wallet, unit: 'tokens', amount: (q.inputTokens ?? 0) + (q.outputTokens ?? 0), quantities: q, local: false };
}

const monthStart = () => {
  const d = new Date();
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
};

/** Pro credit balance: grants − captures − held reservations (ledger is append-only). */
export function proBalance(userId: string) {
  ensureMonthlyGrant(userId);
  const r = db().get<{ granted: number; captured: number; refunded: number }>(
    `SELECT
       COALESCE(SUM(CASE WHEN kind IN ('grant','adjust') THEN amount END), 0) AS granted,
       COALESCE(SUM(CASE WHEN kind = 'capture' THEN amount END), 0) AS captured,
       COALESCE(SUM(CASE WHEN kind = 'refund' THEN amount END), 0) AS refunded
     FROM credit_ledger WHERE user_id = ? AND wallet = 'pro' AND unit = 'credits'`,
    [userId],
  )!;
  const held =
    db().get<{ h: number }>(`SELECT COALESCE(SUM(amount), 0) AS h FROM credit_reservations WHERE user_id = ? AND wallet = 'pro' AND status = 'held'`, [userId])?.h ?? 0;
  return { granted: r.granted, used: r.captured - r.refunded, held, available: r.granted - (r.captured - r.refunded) - held };
}

/** Monthly allowance grant for Pro (placeholder amount — pricing research pending). Idempotent per month. */
export function ensureMonthlyGrant(userId: string) {
  const user = db().get<{ plan: 'free' | 'pro' }>('SELECT plan FROM users WHERE id = ?', [userId]);
  if (!user || user.plan !== 'pro') return;
  const allowance = PLANS.pro.monthlyCredits;
  if (!allowance) return;
  const key = `grant:${userId}:${monthStart()}`;
  db().run(
    `INSERT OR IGNORE INTO credit_ledger (id, user_id, wallet, unit, amount, kind, activity, idempotency_key, created_at)
     VALUES (?, ?, 'pro', 'credits', ?, 'grant', 'monthly_allowance', ?, ?)`,
    [newId(), userId, allowance, key, Date.now()],
  );
}

/** Spend in the current month for a wallet/unit, optionally scoped to a meeting or template. */
export function spendThisMonth(userId: string, wallet: 'pro' | 'byok', unit: string, scope?: { meetingId?: string }) {
  const params: (string | number)[] = [userId, wallet, unit, monthStart()];
  let extra = '';
  if (scope?.meetingId) {
    extra = ' AND meeting_id = ?';
    params.push(scope.meetingId);
  }
  return (
    db().get<{ s: number }>(
      `SELECT COALESCE(SUM(amount), 0) AS s FROM credit_ledger WHERE user_id = ? AND wallet = ? AND unit = ? AND kind = 'capture' AND created_at >= ?${extra}`,
      params,
    )?.s ?? 0
  );
}

export interface BudgetCheck {
  withinBudget: boolean;
  /** Human-readable reasons; shown before chargeable work. */
  reasons: string[];
  available?: number;
}

export function checkBudgets(userId: string, est: Estimate, ctx: { meetingId?: string | null; templateId?: string | null }): BudgetCheck {
  const reasons: string[] = [];
  let available: number | undefined;
  if (est.wallet === 'pro') {
    const bal = proBalance(userId);
    available = bal.available;
    if (bal.available < est.amount) reasons.push(`Needs about ${est.amount} credits; ${Math.max(0, Math.floor(bal.available))} available.`);
  }
  const budgets = db().all<{ scope: string; scope_id: string | null; unit: string; limit_amount: number }>(
    'SELECT scope, scope_id, unit, limit_amount FROM budgets WHERE user_id = ? AND wallet = ? AND unit = ?',
    [userId, est.wallet, est.unit],
  );
  for (const b of budgets) {
    if (b.scope === 'global') {
      const spent = spendThisMonth(userId, est.wallet, est.unit);
      if (spent + est.amount > b.limit_amount) reasons.push(`Monthly ${est.wallet.toUpperCase()} budget of ${b.limit_amount} ${est.unit} would be exceeded.`);
    } else if (b.scope === 'meeting' && ctx.meetingId && b.scope_id === ctx.meetingId) {
      const spent = spendThisMonth(userId, est.wallet, est.unit, { meetingId: ctx.meetingId });
      if (spent + est.amount > b.limit_amount) reasons.push(`This meeting's budget of ${b.limit_amount} ${est.unit} would be exceeded.`);
    } else if (b.scope === 'template' && ctx.templateId && b.scope_id === ctx.templateId) {
      if (est.amount > b.limit_amount) reasons.push(`This template's per-run budget of ${b.limit_amount} ${est.unit} would be exceeded.`);
    }
  }
  return { withinBudget: reasons.length === 0, reasons, available };
}

export class MeteringError extends Error {
  constructor(
    public code: 'not_configured' | 'needs_approval' | 'insufficient_credits',
    public hint: string,
    public estimate?: Estimate,
  ) {
    super(code);
  }
}

export interface AuthorizeInput {
  userId: string;
  activity: Activity;
  provider: ProviderId;
  quantities: UsageQuantities;
  meetingId?: string | null;
  jobId?: string | null;
  templateId?: string | null;
  /** True when the user explicitly approved this estimate (manual run or approval of a paused job). */
  userApproved?: boolean;
}

/** The single gate for chargeable work. Throws MeteringError; callers turn it into a waiting state. */
export function authorize(input: AuthorizeInput): MeteringTicket {
  const route = resolveRoute(input.userId, input.provider);
  if (!route.ok) throw new MeteringError('not_configured', route.hint);
  const est = estimate(route.wallet, input.quantities);
  const check = checkBudgets(input.userId, est, { meetingId: input.meetingId, templateId: input.templateId });
  if (!check.withinBudget) {
    if (route.wallet === 'pro' && check.available !== undefined && check.available < est.amount) {
      // No automatic purchases or overage (APP07-F022) — even with approval, credits must exist.
      throw new MeteringError('insufficient_credits', check.reasons.join(' '), est);
    }
    if (!input.userApproved) throw new MeteringError('needs_approval', check.reasons.join(' '), est);
  }
  let reservationId: string | null = null;
  if (route.wallet === 'pro') {
    reservationId = newId();
    const now = Date.now();
    db().run(
      `INSERT INTO credit_reservations (id, user_id, wallet, unit, amount, purpose, status, meeting_id, job_id, created_at, updated_at)
       VALUES (?, ?, 'pro', 'credits', ?, ?, 'held', ?, ?, ?, ?)`,
      [reservationId, input.userId, est.amount, input.activity, input.meetingId ?? null, input.jobId ?? null, now, now],
    );
  }
  return {
    id: newId(),
    userId: input.userId,
    activity: input.activity,
    provider: input.provider,
    wallet: route.wallet,
    apiKey: route.apiKey,
    reservationId,
    meetingId: input.meetingId ?? null,
    jobId: input.jobId ?? null,
    estimate: est,
  } as MeteringTicket;
}

/** Record actual usage after the provider call (captures the reservation; refunds the difference). */
export function settle(ticket: MeteringTicket, actual: UsageQuantities & { model?: string; idempotencyKey?: string }) {
  const est = estimate(ticket.wallet, actual);
  const now = Date.now();
  db().tx(() => {
    db().run(
      `INSERT OR IGNORE INTO credit_ledger (id, user_id, wallet, unit, amount, kind, activity, provider, model, meeting_id, job_id, reservation_id, idempotency_key, usage_json, created_at)
       VALUES (?, ?, ?, ?, ?, 'capture', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        ticket.userId,
        ticket.wallet,
        est.unit,
        est.amount,
        ticket.activity,
        ticket.provider,
        actual.model ?? null,
        ticket.meetingId,
        ticket.jobId,
        ticket.reservationId,
        actual.idempotencyKey ?? `settle:${ticket.id}`,
        JSON.stringify(actual),
        now,
      ],
    );
    if (ticket.reservationId) {
      db().run("UPDATE credit_reservations SET status = 'captured', updated_at = ? WHERE id = ?", [now, ticket.reservationId]);
    }
    db().run(
      `INSERT INTO usage_events (id, user_id, activity, provider, model, wallet, input_tokens, output_tokens, audio_seconds, credits, meeting_id, job_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        newId(),
        ticket.userId,
        ticket.activity,
        ticket.provider,
        actual.model ?? null,
        ticket.wallet,
        actual.inputTokens ?? null,
        actual.outputTokens ?? null,
        actual.audioSeconds ?? null,
        ticket.wallet === 'pro' ? est.amount : null,
        ticket.meetingId,
        ticket.jobId,
        now,
      ],
    );
  });
}

/** Release a reservation when the call failed before any billable work (retries are never promised free). */
export function release(ticket: MeteringTicket) {
  if (ticket.reservationId) {
    db().run("UPDATE credit_reservations SET status = 'released', updated_at = ? WHERE id = ? AND status = 'held'", [Date.now(), ticket.reservationId]);
  }
}

export function usageSummary(userId: string) {
  const pro = proBalance(userId);
  const byActivity = db().all<{ activity: string; wallet: string; unit: string; total: number }>(
    `SELECT activity, wallet, unit, SUM(amount) AS total FROM credit_ledger
      WHERE user_id = ? AND kind = 'capture' AND created_at >= ? GROUP BY activity, wallet, unit ORDER BY total DESC`,
    [userId, monthStart()],
  );
  return { pro, byActivity };
}
