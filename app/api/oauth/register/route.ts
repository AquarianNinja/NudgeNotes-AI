import { rateLimit } from '@/server/lib/rate-limit';
import { OAuthError, registerClient, type RegistrationInput } from '@/server/services/cs11-knowledge/mcp/oauth';
import { clientIp, oauthFailure, oauthJson, preflight } from '@/server/services/cs11-knowledge/mcp/http';

/** RFC 7591 Dynamic Client Registration (kept for MCP clients that do not use Client ID Metadata Documents). */
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    rateLimit(`oauth-register:${clientIp(req)}`, 20, 60 * 60_000);
    let body: RegistrationInput;
    try {
      body = JSON.parse((await req.text()).slice(0, 16_384)) as RegistrationInput;
    } catch {
      throw new OAuthError('invalid_client_metadata', 'Registration must be a JSON object.');
    }
    if (!body || typeof body !== 'object') throw new OAuthError('invalid_client_metadata', 'Registration must be a JSON object.');
    return oauthJson(registerClient(body), 201);
  } catch (err) {
    return oauthFailure(err);
  }
}

export function OPTIONS() {
  return preflight();
}
