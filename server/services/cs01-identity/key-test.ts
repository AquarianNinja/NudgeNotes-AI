import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import type { ProviderId } from './vault';

/**
 * "Test connection" for BYOK keys (APP01-F005). Uses a cheap read-only call per provider.
 * Never logs or returns the key; returns only ok + a short reason.
 */
export async function testProviderKey(provider: ProviderId, secret: string): Promise<{ ok: boolean; reason?: string }> {
  const timeout = AbortSignal.timeout(12_000);
  try {
    switch (provider) {
      case 'anthropic': {
        const client = new Anthropic({ apiKey: secret, maxRetries: 0 });
        await client.models.list({ limit: 1 }, { signal: timeout });
        return { ok: true };
      }
      case 'openai': {
        const r = await fetch('https://api.openai.com/v1/models', { headers: { Authorization: `Bearer ${secret}` }, signal: timeout });
        return r.ok ? { ok: true } : { ok: false, reason: `Provider answered ${r.status}` };
      }
      case 'assemblyai': {
        const r = await fetch('https://api.assemblyai.com/v2/transcript?limit=1', { headers: { Authorization: secret }, signal: timeout });
        return r.ok ? { ok: true } : { ok: false, reason: `Provider answered ${r.status}` };
      }
      case 'deepgram': {
        const r = await fetch('https://api.deepgram.com/v1/projects', { headers: { Authorization: `Token ${secret}` }, signal: timeout });
        return r.ok ? { ok: true } : { ok: false, reason: `Provider answered ${r.status}` };
      }
      case 'google_stt': {
        let parsed: { client_email?: string; private_key?: string };
        try {
          parsed = JSON.parse(secret);
        } catch {
          return { ok: false, reason: 'Paste the full service-account JSON key file.' };
        }
        if (!parsed.client_email || !parsed.private_key) return { ok: false, reason: 'The JSON is missing client_email or private_key.' };
        const { GoogleAuth } = await import('google-auth-library');
        const auth = new GoogleAuth({ credentials: parsed, scopes: ['https://www.googleapis.com/auth/cloud-platform'] });
        const token = await auth.getAccessToken();
        return token ? { ok: true } : { ok: false, reason: 'Could not obtain an access token.' };
      }
      case 'notion': {
        const r = await fetch('https://api.notion.com/v1/users/me', {
          headers: { Authorization: `Bearer ${secret}`, 'Notion-Version': '2022-06-28' },
          signal: timeout,
        });
        return r.ok ? { ok: true } : { ok: false, reason: `Provider answered ${r.status}` };
      }
      default:
        return { ok: false, reason: 'Testing is not available for this provider.' };
    }
  } catch (err) {
    const status = (err as { status?: number }).status;
    if (status === 401 || status === 403) return { ok: false, reason: 'The key was rejected.' };
    return { ok: false, reason: 'Could not reach the provider. Check your network.' };
  }
}
