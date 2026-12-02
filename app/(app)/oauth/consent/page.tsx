import { requireUser } from '@/server/lib/page-auth';
import { consentView } from '@/server/services/cs11-knowledge/mcp/oauth';
import { MCP_SCOPES } from '@/server/services/cs11-knowledge/mcp/scopes';
import { ButtonLink, EmptyState } from '@/components/ui';
import { ShieldAlert } from 'lucide-react';
import { ConsentForm } from './ConsentForm';

export const metadata = { title: 'Connect an AI tool' };

const ERRORS: Record<string, { title: string; body: string }> = {
  unknown_client: { title: 'Unknown app', body: 'This AI tool isn’t registered with Nudge Notes. Start the connection again from the tool.' },
  bad_redirect: { title: 'Return address not recognised', body: 'The tool asked to return to an address it didn’t register, so the connection was stopped for your safety.' },
  rate_limited: { title: 'Too many attempts', body: 'Wait a minute and start the connection again from your AI tool.' },
  server_error: { title: 'Something went wrong', body: 'Start the connection again from your AI tool.' },
  expired: { title: 'This request has expired', body: 'Connection requests last 10 minutes. Start again from your AI tool.' },
};

/** OAuth 2.1 consent screen for the signed-in user (APP01-F077). */
export default async function ConsentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const requestId = typeof sp.request === 'string' ? sp.request.slice(0, 64) : '';
  const user = await requireUser(requestId ? `/oauth/consent?request=${encodeURIComponent(requestId)}` : '/oauth/consent');
  const errorCode = typeof sp.error === 'string' ? sp.error : null;
  const view = requestId && !errorCode ? consentView(user.id, requestId) : null;
  if (!view) {
    const e = ERRORS[errorCode ?? 'expired'] ?? ERRORS.server_error;
    return (
      <div className="mx-auto max-w-xl pt-6">
        <EmptyState
          icon={<ShieldAlert className="size-5" />}
          title={e.title}
          description={e.body}
          action={
            <ButtonLink href="/settings/developer" variant="secondary" size="sm">
              Open Developer tools
            </ButtonLink>
          }
        />
      </div>
    );
  }
  const scopes = MCP_SCOPES.filter((s) => view.scopes.includes(s.scope)).map((s) => ({
    scope: s.scope,
    label: s.label,
    description: s.description,
    available: s.scope !== 'calendar:read' || view.calendarEnabled,
  }));
  return (
    <div className="pt-2">
      <ConsentForm
        requestId={view.requestId}
        clientName={view.clientName}
        registration={view.registration}
        clientIdHost={view.clientIdHost}
        redirectHost={view.redirectHost}
        redirectIsLocalhost={view.redirectIsLocalhost}
        scopes={scopes}
        mcpEnabled={view.mcpEnabled}
        alreadyConnected={!!view.existingScopes}
      />
    </div>
  );
}
