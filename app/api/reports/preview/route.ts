import { z } from 'zod';
import { authed } from '@/server/lib/http';
import { previewReport, ReportFiltersSchema } from '@/server/services/cs10-ai/reports';

const Body = z.object({ filters: ReportFiltersSchema });

/** Report builder: which meetings match the filters (free, no AI call). */
export const POST = authed<z.infer<typeof Body>>({ body: Body }, async ({ user, body }) => previewReport(user.id, body.filters));
