'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarDays, FileText, Link as LinkIcon, Video } from 'lucide-react';
import { api, del, ApiClientError } from '@/lib/api';
import { Banner, Button, ConfirmDialog, Field, Input, InsetGroup, Pill, Skeleton, useToast } from '@/components/ui';
import { BotPreferences } from '@/components/bots/BotPreferences';
import { CalendarBanner } from './CalendarBanner';

/**
 * Calendar & integrations (CS-13 / CS-19): connection status, reconnect, disconnect and exactly what
 * each connection can access. Calendar edit and Google Docs access are asked for only when needed.
 */
interface Integrations {
  health: { banner: { kind: 'disconnected' | 'blocked'; provider: 'google' | 'microsoft' } | null };
  google: { operatorConfigured: boolean; connected: boolean; status: string | null; accountLabel: string | null; access: { calendarRead: boolean; calendarWrite: boolean; docs: boolean }; lastSyncedAt: number | null };
  microsoft: { operatorConfigured: boolean; connected: boolean; status: string | null; accountLabel: string | null; access: { calendarRead: boolean; calendarWrite: boolean }; lastSyncedAt: number | null };
  zoom: { operatorConfigured: boolean; connected: boolean; status: string | null };
  notion: { connected: boolean; last4: string | null; parentPageId: string | null };
  googleDocs: { operatorConfigured: boolean; connected: boolean };
  bots: { vendor: string; operatorConfigured: boolean; available: boolean; hint: string | null; webhooks: boolean };
}

const STATUS_COPY: Record<string, { tone: 'success' | 'danger' | 'info' | 'warning'; text: string }> = {
  connected: { tone: 'success', text: 'Connected.' },
  access_denied: { tone: 'warning', text: 'Access was not granted. Nothing was changed.' },
  blocked_by_policy: { tone: 'danger', text: "Blocked by your organisation's policy. Ask your administrator to allow this app." },
  exchange_failed: { tone: 'danger', text: 'The connection could not be completed. Please try again.' },
  invalid_state: { tone: 'warning', text: 'That sign-in link expired. Please try again.' },
  not_configured: { tone: 'warning', text: 'This integration is not configured by the operator.' },
};

const oauth = (provider: string, purpose: string) => `/api/integrations/oauth/${provider}/start?purpose=${purpose}&returnTo=/settings/calendar`;

function StatusPill({ configured, connected, status }: { configured: boolean; connected: boolean; status: string | null }) {
  if (!configured && !connected) return <Pill>Not configured by operator</Pill>;
  if (!connected) return <Pill>Not connected</Pill>;
  if (status === 'blocked') return <Pill tone="danger">Blocked by policy</Pill>;
  if (status === 'expired') return <Pill tone="warning">Disconnected</Pill>;
  if (status === 'error') return <Pill tone="warning">Sync problem</Pill>;
  return <Pill tone="success">Connected</Pill>;
}

function ConnectionRow({
  icon,
  name,
  configured,
  connected,
  status,
  account,
  access,
  connectHref,
  onDisconnect,
  extra,
}: {
  icon: React.ReactNode;
  name: string;
  configured: boolean;
  connected: boolean;
  status: string | null;
  account?: string | null;
  access: React.ReactNode;
  connectHref: string;
  onDisconnect?: () => void;
  extra?: React.ReactNode;
}) {
  const needsReconnect = connected && (status === 'expired' || status === 'blocked' || status === 'error');
  return (
    <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 gap-3">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2">{icon}</div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[14px] font-medium">{name}</span>
            <StatusPill configured={configured} connected={connected} status={status} />
          </div>
          {account && <div className="text-[12.5px] text-fg-2">{account}</div>}
          <div className="mt-1 text-[12.5px] text-fg-2">{access}</div>
          {extra}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        {configured && (!connected || needsReconnect) && (
          <a href={connectHref} className="inline-flex h-9 items-center rounded-full bg-action px-3.5 text-[13px] font-medium text-on-action hover:opacity-90">
            {needsReconnect ? 'Reconnect' : 'Connect'}
          </a>
        )}
        {connected && onDisconnect && (
          <Button size="sm" variant="ghost" onClick={onDisconnect}>
            Disconnect
          </Button>
        )}
      </div>
    </div>
  );
}

export function IntegrationsSettings() {
  const qc = useQueryClient();
  const toast = useToast();
  const sp = useSearchParams();
  const q = useQuery({ queryKey: ['integrations'], queryFn: () => api<Integrations>('/api/integrations') });
  const [confirm, setConfirm] = React.useState<null | { provider: 'google' | 'microsoft' | 'zoom' | 'notion'; label: string }>(null);
  const [notionToken, setNotionToken] = React.useState('');
  const [notionParent, setNotionParent] = React.useState('');
  const disconnect = useMutation({
    mutationFn: (p: string) => del(p === 'notion' ? '/api/integrations/notion' : `/api/integrations/${p}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['integrations'] });
      qc.invalidateQueries({ queryKey: ['calendar', 'status'] });
      qc.invalidateQueries({ queryKey: ['upcoming'] });
      toast('Disconnected', 'success');
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'Could not disconnect.', 'danger'),
  });
  const saveNotion = useMutation({
    mutationFn: () => api('/api/integrations/notion', { method: 'PUT', json: { token: notionToken.trim() || undefined, parentPage: notionParent.trim() || undefined } }),
    onSuccess: () => {
      setNotionToken('');
      qc.invalidateQueries({ queryKey: ['integrations'] });
      toast('Notion saved', 'success');
    },
    onError: (e) => toast(e instanceof ApiClientError ? e.message : 'Not saved.', 'danger'),
  });
  const statusCode = sp.get('status');
  const status = statusCode ? STATUS_COPY[statusCode] : null;
  const d = q.data;
  if (q.isLoading) return <Skeleton className="h-64" />;
  if (!d) return <Banner tone="danger" title="Integrations could not load">Try again in a moment.</Banner>;
  const writeConn = d.google.connected ? 'google' : d.microsoft.connected ? 'microsoft' : null;
  const canWrite = d.google.access.calendarWrite || d.microsoft.access.calendarWrite;
  const sync = (at: number | null) => (at ? `Last synced ${new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }).format(new Date(at))}.` : '');

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h2 className="text-[20px] font-semibold tracking-tight">Calendar & integrations</h2>
        <p className="mt-1 text-[13.5px] text-fg-2">Connect only what you use. You can disconnect at any time; disconnecting removes the synced copy of your calendar from this app.</p>
      </header>
      {status && <Banner tone={status.tone}>{status.text}</Banner>}
      <CalendarBanner health={d.health} />

      <InsetGroup title="Calendars">
        <ConnectionRow
          icon={<CalendarDays className="size-4" aria-hidden />}
          name="Google Calendar"
          configured={d.google.operatorConfigured}
          connected={d.google.connected && d.google.access.calendarRead}
          status={d.google.status}
          account={d.google.accountLabel}
          access={
            <>
              Reads your events (titles, times, attendees, invite text) for Upcoming, meeting links and free/busy. {d.google.access.calendarWrite ? 'Can also edit events you organise (recording notices, bookings).' : 'No edit access.'} {sync(d.google.lastSyncedAt)}
            </>
          }
          connectHref={oauth('google', 'calendar')}
          onDisconnect={() => setConfirm({ provider: 'google', label: 'Google (Calendar and Docs)' })}
        />
        <ConnectionRow
          icon={<CalendarDays className="size-4" aria-hidden />}
          name="Microsoft 365 / Outlook"
          configured={d.microsoft.operatorConfigured}
          connected={d.microsoft.connected}
          status={d.microsoft.status}
          account={d.microsoft.accountLabel}
          access={
            <>
              Reads your Outlook events for Upcoming, Teams links and free/busy. {d.microsoft.access.calendarWrite ? 'Can also edit events you organise.' : 'No edit access.'} {sync(d.microsoft.lastSyncedAt)}
            </>
          }
          connectHref={oauth('microsoft', 'calendar')}
          onDisconnect={() => setConfirm({ provider: 'microsoft', label: 'Microsoft 365' })}
        />
      </InsetGroup>

      <InsetGroup title="Meeting links">
        <ConnectionRow
          icon={<Video className="size-4" aria-hidden />}
          name="Zoom"
          configured={d.zoom.operatorConfigured}
          connected={d.zoom.connected}
          status={d.zoom.status}
          access="Creates Zoom meetings for bookings from your scheduler. Does not read your Zoom recordings."
          connectHref={oauth('zoom', 'zoom')}
          onDisconnect={() => setConfirm({ provider: 'zoom', label: 'Zoom' })}
        />
      </InsetGroup>

      <InsetGroup title="Document destinations" footer="Exports use your published notes. Contact-only speaker names and My Thoughts are never included. Word: download a .docx from a meeting's Export menu.">
        <ConnectionRow
          icon={<FileText className="size-4" aria-hidden />}
          name="Google Docs"
          configured={d.googleDocs.operatorConfigured}
          connected={d.googleDocs.connected}
          status={d.googleDocs.connected ? d.google.status : null}
          access="Only files this app creates (Google “drive.file” access). It cannot see your other documents."
          connectHref={oauth('google', 'docs')}
        />
        <div className="flex flex-col gap-3 px-4 py-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[14px] font-medium">Notion</span>
            {d.notion.connected ? <Pill tone="success">Token saved ••••{d.notion.last4}</Pill> : <Pill>Not connected</Pill>}
          </div>
          <p className="text-[12.5px] text-fg-2">Uses your own Notion integration token. It can only reach pages you share with that integration. Exports are created under the page you choose.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={d.notion.connected ? 'Replace integration token' : 'Internal integration token'} htmlFor="notion-token" hint="Stored encrypted. Never shown again.">
              <Input id="notion-token" type="password" autoComplete="off" value={notionToken} onChange={(e) => setNotionToken(e.target.value)} />
            </Field>
            <Field label="Parent page link" htmlFor="notion-parent" hint={d.notion.parentPageId ? `Current: ${d.notion.parentPageId}` : 'Paste the link of a page shared with your integration.'}>
              <Input id="notion-parent" inputMode="url" value={notionParent} onChange={(e) => setNotionParent(e.target.value)} />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="primary" disabled={!notionToken.trim() && !notionParent.trim()} loading={saveNotion.isPending} onClick={() => saveNotion.mutate()}>
              Save Notion
            </Button>
            {d.notion.connected && (
              <Button size="sm" variant="ghost" onClick={() => setConfirm({ provider: 'notion', label: 'Notion' })}>
                Remove
              </Button>
            )}
          </div>
        </div>
      </InsetGroup>

      <section className="flex flex-col gap-3">
        <h3 className="label-caps px-1">Meeting bot</h3>
        <InsetGroup>
          <div className="flex flex-wrap items-center gap-2 px-4 py-3 text-[13px]">
            <span className="font-medium">Bot service</span>
            {d.bots.available ? <Pill tone="success">Available</Pill> : <Pill>{d.bots.operatorConfigured ? 'Not included in your plan' : 'Not configured by operator'}</Pill>}
            {d.bots.hint && <span className="text-fg-2">{d.bots.hint}</span>}
          </div>
        </InsetGroup>
        <BotPreferences canWriteCalendar={canWrite} writeConnectUrl={writeConn ? oauth(writeConn, 'calendar_write') : null} />
      </section>

      <DeeplinkHandler />

      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm) disconnect.mutate(confirm.provider);
          setConfirm(null);
        }}
        title={`Disconnect ${confirm?.label ?? ''}?`}
        description="The app stops using this connection and deletes its stored access. You can reconnect later."
        confirmLabel="Disconnect"
        tone="danger"
      />
    </div>
  );
}

/** APP01-F078.1: register `web+nudge:` links (navigation only) with the browser. */
function DeeplinkHandler() {
  const [state, setState] = React.useState<'idle' | 'done' | 'unsupported' | 'error'>('idle');
  const register = () => {
    const nav = navigator as Navigator & { registerProtocolHandler?: (scheme: string, url: string) => void };
    if (typeof nav.registerProtocolHandler !== 'function') return setState('unsupported');
    try {
      nav.registerProtocolHandler('web+nudge', `${window.location.origin}/open?target=%s`);
      setState('done');
    } catch {
      setState('error');
    }
  };
  return (
    <InsetGroup title="Links from other apps" footer="Navigation only: links open a meeting, the recorder or a search. They never start, share or delete anything.">
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-3">
          <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2">
            <LinkIcon className="size-4" aria-hidden />
          </div>
          <div className="text-[13px]">
            <div className="text-[14px] font-medium">Open web+nudge: links in this browser</div>
            <div className="text-fg-2">
              For example <span className="font-mono">web+nudge:meeting/&lt;id&gt;</span>, <span className="font-mono">web+nudge:record</span>, <span className="font-mono">web+nudge:search?q=budget</span>.
            </div>
            <div role="status" className="mt-1 text-fg-2">
              {state === 'done' && 'Your browser may ask you to confirm. Links will open here.'}
              {state === 'unsupported' && 'This browser does not support registering link handlers.'}
              {state === 'error' && 'The browser did not allow registering the handler.'}
            </div>
          </div>
        </div>
        <Button size="sm" onClick={register}>
          Register handler
        </Button>
      </div>
    </InsetGroup>
  );
}
