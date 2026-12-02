import { z } from 'zod';
import { authed, ApiError } from '@/server/lib/http';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { usageSummary } from '@/server/services/cs01-identity/metering';
import { PLANS, CREDIT_RATES } from '@/server/config/plans';
import { env } from '@/server/config/env';

/** Plan, credits and usage (APP01-F071, APP07-F022). Units are reported separately, never converted. */
export const GET = authed({}, async ({ user }) => {
  const summary = usageSummary(user.id);
  const budgets = db().all('SELECT id, scope, scope_id, wallet, unit, limit_amount, period FROM budgets WHERE user_id = ? ORDER BY created_at', [user.id]);
  const pending = db().all("SELECT id, amount, unit, reason, status, meeting_id, created_at FROM pending_charges WHERE user_id = ? AND status = 'awaiting_approval'", [user.id]);
  return {
    plan: PLANS[user.plan],
    plans: Object.values(PLANS),
    rates: CREDIT_RATES,
    summary,
    budgets,
    pendingCharges: pending,
    billingProvider: null, // No subscription billing provider chosen yet — plans are operator-assigned.
    devPlanSwitch: env().NODE_ENV !== 'production',
  };
});

const BudgetBody = z.object({
  action: z.enum(['create', 'delete']),
  id: z.string().optional(),
  scope: z.enum(['global', 'meeting', 'template']).optional(),
  scopeId: z.string().nullable().optional(),
  wallet: z.enum(['pro', 'byok']).optional(),
  unit: z.enum(['credits', 'tokens', 'audio_seconds']).optional(),
  limit: z.number().positive().optional(),
});

export const POST = authed({ body: BudgetBody }, async ({ user, body }) => {
  if (body.action === 'delete' && body.id) {
    db().run('DELETE FROM budgets WHERE id = ? AND user_id = ?', [body.id, user.id]);
    return { ok: true };
  }
  if (!body.scope || !body.wallet || !body.unit || !body.limit) throw new ApiError(400, 'bad_request', 'Scope, wallet, unit and limit are required');
  if (body.wallet === 'pro' && body.unit !== 'credits') throw new ApiError(400, 'bad_unit', 'Pro budgets are in credits');
  if (body.wallet === 'byok' && body.unit === 'credits') throw new ApiError(400, 'bad_unit', 'BYOK budgets use your provider units (tokens or audio seconds)');
  const now = Date.now();
  db().run(
    'INSERT INTO budgets (id, user_id, scope, scope_id, wallet, unit, limit_amount, period, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [newId(), user.id, body.scope, body.scopeId ?? null, body.wallet, body.unit, body.limit, body.scope === 'global' ? 'month' : 'none', now, now],
  );
  return { ok: true };
});
