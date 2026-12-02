import { authed } from '@/server/lib/http';
import { reportVersion } from '@/server/services/cs10-ai/reports';

type P = { reportId: string; versionId: string };

/** View a saved (earlier) report version in the app (APP12-F001 "cited reports saved"). Owner only. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => reportVersion(user.id, params.reportId, params.versionId));
