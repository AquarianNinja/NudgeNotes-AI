import type { z } from 'zod';
import { authed } from '@/server/lib/http';
import { createReport, listReports, ReportInputSchema } from '@/server/services/cs10-ai/reports';

/** Multi-meeting and recurring reports (APP12-F001). Private by default. */
export const GET = authed({}, async ({ user }) => ({ reports: listReports(user.id) }));

export const POST = authed<z.infer<typeof ReportInputSchema>>({ body: ReportInputSchema }, async ({ user, body }) => ({ report: createReport(user.id, body) }));
