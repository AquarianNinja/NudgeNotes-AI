import { handleMcpHttp } from '@/server/services/cs11-knowledge/mcp/handler';

/**
 * MCP Streamable HTTP endpoint (APP01-F077 / F077.1): read-only, OFF by default, bearer-token only
 * (OAuth 2.1 access tokens or personal access tokens), per-request identity + permission checks.
 */
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  return handleMcpHttp(req);
}

export async function GET(req: Request) {
  return handleMcpHttp(req);
}

export async function DELETE(req: Request) {
  return handleMcpHttp(req);
}
