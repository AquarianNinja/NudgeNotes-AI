import { authed } from '@/server/lib/http';
import { getConnection, grantedScopes } from '@/server/services/cs13-calendar/connections';
import { GOOGLE_SCOPES, MICROSOFT_SCOPES, providerConfigured } from '@/server/services/cs13-calendar/providers';
import { calendarHealth } from '@/server/services/cs13-calendar/view';
import { destinationStatus } from '@/server/services/cs19-integrations/exports';
import { listKeys } from '@/server/services/cs01-identity/vault';
import { recallWebhookSecret, recallBaseUrl } from '@/server/services/cs13-bot/recall';
import { botRoute } from '@/server/services/cs13-bot/credits';
import { isConfigured } from '@/server/config/env';

/** Integrations settings: connection status, what each can access, reconnect / disconnect. */
export const GET = authed({}, async ({ user }) => {
  const g = getConnection(user.id, 'google');
  const m = getConnection(user.id, 'microsoft');
  const z = getConnection(user.id, 'zoom');
  const gScopes = g ? grantedScopes(g) : [];
  const mScopes = m ? grantedScopes(m) : [];
  const notionKey = listKeys(user.id).find((k) => k.provider === 'notion');
  const bot = botRoute(user.id);
  return {
    health: calendarHealth(user.id),
    google: {
      operatorConfigured: providerConfigured('google'),
      connected: !!g,
      status: g?.status ?? null,
      accountLabel: g?.account_label ?? null,
      access: {
        calendarRead: gScopes.includes(GOOGLE_SCOPES.calendarRead) || gScopes.includes(GOOGLE_SCOPES.calendarWrite),
        calendarWrite: gScopes.includes(GOOGLE_SCOPES.calendarWrite),
        docs: gScopes.includes(GOOGLE_SCOPES.docs),
      },
      lastSyncedAt: g?.last_synced_at ?? null,
    },
    microsoft: {
      operatorConfigured: providerConfigured('microsoft'),
      connected: !!m,
      status: m?.status ?? null,
      accountLabel: m?.account_label ?? null,
      access: { calendarRead: mScopes.includes(MICROSOFT_SCOPES.calendarRead) || mScopes.includes(MICROSOFT_SCOPES.calendarWrite), calendarWrite: mScopes.includes(MICROSOFT_SCOPES.calendarWrite) },
      lastSyncedAt: m?.last_synced_at ?? null,
    },
    zoom: { operatorConfigured: providerConfigured('zoom'), connected: !!z, status: z?.status ?? null },
    notion: { connected: !!notionKey, last4: notionKey?.last4 ?? null, parentPageId: destinationStatus(user.id).notion.parentPageId },
    googleDocs: destinationStatus(user.id).google_docs,
    bots: {
      vendor: 'Recall.ai',
      operatorConfigured: isConfigured('RECALL_API_KEY') && !!recallBaseUrl(),
      available: bot.ok,
      hint: bot.ok ? null : bot.hint,
      webhooks: !!recallWebhookSecret(),
    },
  };
});
