import { authed } from '@/server/lib/http';
import { rateLimit } from '@/server/lib/rate-limit';
import { runConnectionTest } from '@/server/services/cs11-knowledge/developer';

/** POST — "Test connection" (APP01-F077.1): exercises the real MCP endpoint in-process and reports each step. */
export const POST = authed({}, async ({ user }) => {
  rateLimit(`mcp-test:${user.id}`, 10, 60_000);
  return runConnectionTest(user.id);
});
