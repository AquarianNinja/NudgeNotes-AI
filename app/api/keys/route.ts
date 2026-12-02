import { z } from 'zod';
import { authed, badRequest } from '@/server/lib/http';
import { deleteKey, listKeys, markTested, operatorKey, readUserKey, storeKey, type ProviderId } from '@/server/services/cs01-identity/vault';
import { testProviderKey } from '@/server/services/cs01-identity/key-test';
import { wakeWaiting } from '@/server/services/cs05-processing/queue';
import { log } from '@/server/lib/log';

const PROVIDERS = ['anthropic', 'openai', 'assemblyai', 'deepgram', 'google_stt', 'notion'] as const;
const Provider = z.enum(PROVIDERS);

/** BYOK key management (APP01-F005, APP01-F068). Plaintext keys are accepted on write but never returned. */
export const GET = authed({}, async ({ user }) => {
  const mine = listKeys(user.id);
  return {
    keys: PROVIDERS.map((p) => {
      const k = mine.find((x) => x.provider === p);
      return {
        provider: p,
        configured: !!k,
        last4: k?.last4 ?? null,
        lastTestedAt: k?.last_tested_at ?? null,
        lastTestOk: k?.last_test_ok == null ? null : !!k.last_test_ok,
        updatedAt: k?.updated_at ?? null,
        operatorAvailable: user.plan === 'pro' && !!operatorKey(p as ProviderId),
      };
    }),
  };
});

export const POST = authed(
  { body: z.object({ provider: Provider, secret: z.string().min(8).max(20_000), test: z.boolean().default(true) }) },
  async ({ user, body }) => {
    storeKey(user.id, body.provider, body.secret);
    log.info('vault.key_stored', { userId: user.id, provider: body.provider });
    let test: { ok: boolean; reason?: string } | null = null;
    if (body.test) {
      test = await testProviderKey(body.provider, body.secret.trim());
      markTested(user.id, body.provider, test.ok);
    }
    // Jobs waiting for a key can continue now (APP01-F007.6 "Needs your approval / not configured" → resume).
    wakeWaiting(user.id, body.provider === 'anthropic' ? 'ai_not_configured' : 'stt_not_configured');
    return { ok: true, test };
  },
);

export const DELETE = authed({ body: z.object({ provider: Provider }) }, async ({ user, body }) => {
  deleteKey(user.id, body.provider);
  log.info('vault.key_deleted', { userId: user.id, provider: body.provider });
  return { ok: true };
});

export const PUT = authed({ body: z.object({ provider: Provider }) }, async ({ user, body }) => {
  const secret = readUserKey(user.id, body.provider);
  if (!secret) throw badRequest('No key stored for this provider');
  const test = await testProviderKey(body.provider, secret);
  markTested(user.id, body.provider, test.ok);
  return { test };
});
