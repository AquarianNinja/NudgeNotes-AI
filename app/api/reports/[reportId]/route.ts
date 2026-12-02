import type { z } from 'zod';
import { authed } from '@/server/lib/http';
import { deleteReport, ReportInputSchema, reportView, updateReport } from '@/server/services/cs10-ai/reports';

type P = { reportId: string };
const Patch = ReportInputSchema.partial();

export const GET = authed<undefined, P>({}, async ({ user, params }) => reportView(user.id, params.reportId));

export const PATCH = authed<z.infer<typeof Patch>, P>({ body: Patch }, async ({ user, params, body }) => ({ report: updateReport(user.id, params.reportId, body) }));

export const DELETE = authed<undefined, P>({}, async ({ user, params }) => {
  deleteReport(user.id, params.reportId);
  return { ok: true };
});
