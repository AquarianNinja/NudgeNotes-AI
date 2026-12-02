import { authed } from '@/server/lib/http';
import { reportEstimate } from '@/server/services/cs10-ai/reports';

type P = { reportId: string };

/** Budget check / estimate per run (APP12-F001, APP07-F022). */
export const GET = authed<undefined, P>({}, async ({ user, params }) => reportEstimate(user.id, params.reportId));
