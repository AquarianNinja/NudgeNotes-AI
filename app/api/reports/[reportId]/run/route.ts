import { authed } from '@/server/lib/http';
import { requestReportRun } from '@/server/services/cs10-ai/reports';
import { toJobDTO } from '@/server/services/cs10-ai/runs';

type P = { reportId: string };

/** Manual run after the owner saw the estimate (a manual run is the owner's approval; credits are still enforced). */
export const POST = authed<undefined, P>({}, async ({ user, params }) => ({ job: toJobDTO(requestReportRun(user.id, params.reportId)) }));
