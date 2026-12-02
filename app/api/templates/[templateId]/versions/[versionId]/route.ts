import { authed } from '@/server/lib/http';
import { getItemVersionConfig } from '@/server/services/cs10-ai/library';

type P = { templateId: string; versionId: string };

/** Template versioning (APP01-F039): read an earlier version's settings. */
export const GET = authed<undefined, P>({}, async ({ user, params }) => getItemVersionConfig(user.id, params.templateId, params.versionId));
