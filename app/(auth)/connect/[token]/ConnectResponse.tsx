'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Banner, Button } from '@/components/ui';
import { post, ApiClientError } from '@/lib/api';

/** Accept or decline a Team Chat invitation from the emailed link (UF-02 R1). */
export function ConnectResponse({ token, inviterName }: { token: string; inviterName: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState<'accept' | 'decline' | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [declined, setDeclined] = React.useState(false);

  async function respond(action: 'accept' | 'decline') {
    setBusy(action);
    setError(null);
    try {
      const r = await post<{ status: string; conversationId: string | null }>('/api/chat/invitations/respond', { token, action });
      if (action === 'accept') router.push(r.conversationId ? `/chat/${r.conversationId}` : '/chat');
      else setDeclined(true);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  if (declined) {
    return (
      <Banner tone="info" title="Invitation declined">
        You won’t be connected with {inviterName}. You can close this page.
      </Banner>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      {error && <Banner tone="danger">{error}</Banner>}
      <Button variant="primary" size="lg" className="w-full" loading={busy === 'accept'} disabled={!!busy} onClick={() => respond('accept')}>
        Accept and open chat
      </Button>
      <Button variant="ghost" size="lg" className="w-full" loading={busy === 'decline'} disabled={!!busy} onClick={() => respond('decline')}>
        Decline
      </Button>
    </div>
  );
}
