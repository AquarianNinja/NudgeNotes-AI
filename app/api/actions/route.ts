import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createAction, listActions, type ActionFilters } from '@/server/services/cs12-actions/actions';
import { CATEGORY_KEYS, type ActionCategory, type DueFilter } from '@/components/actions/model';
import { MACHINES } from '@/lib/states';

/**
 * GET /api/actions — Unified Action and Follow-Up Center (APP01-F052).
 * ?view=attention|open|closed|all &category= &status= &meetingId= &client= &project= &source= &priority= &due=any|overdue|today|week|none &q=
 * POST — manual creation (explicit user action).
 */
const VIEWS = ['attention', 'open', 'closed', 'all'] as const;
const PRIORITIES = ['urgent', 'high', 'medium', 'normal', 'low'] as const;
const DUES = ['any', 'overdue', 'today', 'week', 'none'] as const;

function pick<T extends string>(v: string | null, allowed: readonly T[]): T | undefined {
  return v && (allowed as readonly string[]).includes(v) ? (v as T) : undefined;
}

export const GET = authed({}, async ({ req, user }) => {
  const sp = req.nextUrl.searchParams;
  const status = sp.get('status');
  const f: ActionFilters = {
    view: pick(sp.get('view'), VIEWS) ?? 'attention',
    category: pick(sp.get('category'), CATEGORY_KEYS as ActionCategory[]),
    status: status && status in MACHINES.action.states ? status : undefined,
    meetingId: sp.get('meetingId')?.slice(0, 64) || undefined,
    client: sp.get('client')?.slice(0, 80) || undefined,
    project: sp.get('project')?.slice(0, 80) || undefined,
    source: sp.get('source')?.slice(0, 20) || undefined,
    priority: pick(sp.get('priority'), PRIORITIES),
    due: pick(sp.get('due'), DUES) as DueFilter | undefined,
    q: sp.get('q')?.slice(0, 200) || undefined,
  };
  return listActions(user.id, f);
});

const Create = z.object({
  title: z.string().trim().min(1).max(300),
  detail: z.string().trim().max(4000).nullable().optional(),
  category: z.enum(CATEGORY_KEYS as [ActionCategory, ...ActionCategory[]]).optional(),
  meetingId: z.string().max(64).nullable().optional(),
  dueAt: z.number().int().nullable().optional(),
  dueText: z.string().trim().max(120).nullable().optional(),
  ownerIsMe: z.boolean().optional(),
  ownerDisplay: z.string().trim().max(80).nullable().optional(),
});
export const POST = authed<z.infer<typeof Create>>({ body: Create }, async ({ user, body }) => ({ action: createAction(user.id, body) }));
