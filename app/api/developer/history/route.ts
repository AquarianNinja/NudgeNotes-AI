import { authed } from '@/server/lib/http';
import { accessHistory } from '@/server/services/cs11-knowledge/developer';

/** GET — MCP access history (APP01-F077): who, what, which meeting, outcome. Never content. */
export const GET = authed({}, async ({ user }) => ({ entries: accessHistory(user.id, 100) }));
