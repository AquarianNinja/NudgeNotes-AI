import { authorizationServerMetadata } from '@/server/services/cs11-knowledge/mcp/oauth';
import { CORS, preflight } from '@/server/services/cs11-knowledge/mcp/http';

/** RFC 8414 Authorization Server Metadata (MCP authorization discovery, APP01-F077). */
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json(authorizationServerMetadata(), { headers: { 'Cache-Control': 'public, max-age=300', ...CORS } });
}

export function OPTIONS() {
  return preflight();
}
