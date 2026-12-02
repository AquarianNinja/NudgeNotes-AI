'use client';

import * as React from 'react';
import { AlertTriangle, Lock, ShieldCheck } from 'lucide-react';
import { post, ApiClientError } from '@/lib/api';
import { Banner, Button, Card } from '@/components/ui';

export interface ConsentProps {
  requestId: string;
  clientName: string;
  registration: 'dynamic' | 'metadata_document';
  clientIdHost: string | null;
  redirectHost: string;
  redirectIsLocalhost: boolean;
  scopes: { scope: string; label: string; description: string; available: boolean }[];
  mcpEnabled: boolean;
  alreadyConnected: boolean;
}

const noopSubscribe = () => () => {};
function isFramed() {
  try {
    return window.top !== window.self;
  } catch {
    return true;
  }
}

/** OAuth consent for an AI tool (APP01-F077): per-scope choice, redirect host shown, explicit MCP switch-on, frame-busting. */
export function ConsentForm(p: ConsentProps) {
  const [chosen, setChosen] = React.useState<string[]>(p.scopes.filter((s) => s.available).map((s) => s.scope));
  const [enable, setEnable] = React.useState(false);
  const [busy, setBusy] = React.useState<'approve' | 'deny' | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  // Clickjacking defence: never let the consent screen work inside someone else's frame.
  const framed = React.useSyncExternalStore(noopSubscribe, isFramed, () => false);

  async function decide(approve: boolean) {
    setBusy(approve ? 'approve' : 'deny');
    setError(null);
    try {
      const res = await post<{ redirectTo: string }>('/api/oauth/decision', { requestId: p.requestId, approve, scopes: chosen, enableMcp: p.mcpEnabled ? undefined : enable });
      window.location.assign(res.redirectTo);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Something went wrong. Start the connection again from your AI tool.');
      setBusy(null);
    }
  }

  if (framed) return <Banner tone="danger" title="This page can’t be shown inside another site">Open Nudge Notes directly to approve AI tools.</Banner>;

  return (
    <Card className="mx-auto flex max-w-xl flex-col gap-5 p-6">
      <div className="flex flex-col gap-2">
        <span className="flex size-11 items-center justify-center rounded-full bg-accent-soft text-accent-fg" aria-hidden>
          <ShieldCheck className="size-5" />
        </span>
        <h1 className="text-[22px] font-semibold leading-tight">Allow {p.clientName} to read your Nudge Notes?</h1>
        <p className="text-[13.5px] text-fg-2">
          After you decide, you’ll go back to <strong className="text-fg">{p.redirectHost}</strong>.
          {p.clientIdHost && (
            <>
              {' '}
              This tool identifies itself as <strong className="text-fg">{p.clientIdHost}</strong>.
            </>
          )}
        </p>
      </div>

      {p.redirectIsLocalhost && (
        <Banner tone="warning" title="This tool runs on your own computer">
          Only approve if you started this connection yourself just now. Any program on your computer could ask to connect this way.
        </Banner>
      )}
      {p.registration === 'dynamic' && !p.redirectIsLocalhost && <p className="text-[12.5px] text-fg-2">This tool registered itself automatically; Nudge Notes can’t verify who publishes it. Approve only tools you trust.</p>}
      {p.alreadyConnected && <p className="text-[12.5px] text-fg-2">This tool is already connected. Approving replaces its current permissions with the ones below.</p>}

      <fieldset className="flex flex-col gap-1">
        <legend className="mb-2 text-[14px] font-semibold">It may read</legend>
        {p.scopes.map((s) => (
          <label key={s.scope} className="flex min-h-11 items-start gap-3 rounded-xl px-1 py-1.5 text-[14px]">
            <input
              type="checkbox"
              className="mt-1 size-4 accent-accent"
              disabled={!s.available}
              checked={s.available && chosen.includes(s.scope)}
              onChange={(e) => setChosen((c) => (e.target.checked ? [...c, s.scope] : c.filter((x) => x !== s.scope)))}
            />
            <span>
              <span className="font-medium">{s.label}</span>
              <span className="block text-[12.5px] text-fg-2">{s.available ? s.description : 'Turn on “Share upcoming calendar events” in Developer tools first.'}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <ul className="flex flex-col gap-1.5 rounded-2xl bg-surface-2 px-4 py-3 text-[13px] text-fg-2">
        <li className="flex gap-2">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Read-only: it can’t change, share, send or delete anything.
        </li>
        <li className="flex gap-2">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Raw audio, Local Only meetings and your private thoughts are never shared.
        </li>
        <li className="flex gap-2">
          <Lock className="mt-0.5 size-3.5 shrink-0" aria-hidden /> Every request is listed in Settings → Developer tools, where you can disconnect it in one tap.
        </li>
      </ul>

      {!p.mcpEnabled && (
        <label className="flex min-h-11 items-start gap-3 rounded-xl border border-divider px-3 py-2.5 text-[13.5px]">
          <input type="checkbox" className="mt-0.5 size-4 accent-accent" checked={enable} onChange={(e) => setEnable(e.target.checked)} />
          <span>
            <span className="font-medium">Turn on AI agent connection</span>
            <span className="block text-fg-2">It’s off right now. Turning it on lets the tools you approve read your meetings.</span>
          </span>
        </label>
      )}

      {error && (
        <p role="alert" className="flex items-start gap-2 text-[13px] text-danger-fg">
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}

      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={() => decide(false)} loading={busy === 'deny'} disabled={!!busy}>
          Deny
        </Button>
        <Button variant="primary" onClick={() => decide(true)} loading={busy === 'approve'} disabled={!!busy || !chosen.length || (!p.mcpEnabled && !enable)}>
          Approve
        </Button>
      </div>
    </Card>
  );
}
