import { protectedResourceMetadata } from '@/server/services/cs11-knowledge/mcp/oauth';
import { CORS, preflight } from '@/server/services/cs11-knowledge/mcp/http';

/** RFC 9728 Protected Resource Metadata at the root well-known URI (fallback discovery, APP01-F077). */
export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json(protectedResourceMetadata(), { headers: { 'Cache-Control': 'public, max-age=300', ...CORS } });
}

export function OPTIONS() {
  return preflight();
}
