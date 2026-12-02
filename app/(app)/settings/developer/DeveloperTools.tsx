'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, CircleSlash, PlugZap, ShieldCheck, Terminal, Unplug, XCircle } from 'lucide-react';
import { api, del, patch, post, ApiClientError } from '@/lib/api';
import { formatDateTime, formatRelative } from '@/lib/format';
import { Banner, Button, Card, CardHeader, EmptyState, InsetGroup, InsetRow, Pill, Skeleton, Switch, useToast } from '@/components/ui';
import { SetupGuides, CopyField } from './SetupGuides';
import { TokenManager, type TokenView } from './TokenManager';

interface Scope {
  scope: string;
  label: string;
  description: string;
}

interface DevState {
  mcp: {
    enabled: boolean;
    calendarResource: boolean;
    serverUrl: string;
    issuer: string;
    reachability: 'local_only' | 'public_https' | 'insecure';
    scopes: Scope[];
    grants: { id: string; clientName: string; clientHost: string | null; scopes: string[]; connectedAt: number; lastUsedAt: number | null }[];
    tokens: TokenView[];
  };
  cli: { enabled: boolean; scopes: Scope[]; tokens: TokenView[] };
}

interface HistoryEntry {
  id: string;
  at: number;
  tool: string;
  operation: string;
  target: string | null;
  meetingId: string | null;
  meetingTitle: string | null;
  outcome: string;
}

const OUTCOME: Record<string, { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' }> = {
  ok: { label: 'Allowed', tone: 'success' },
  insufficient_scope: { label: 'Not permitted', tone: 'warning' },
  disabled: { label: 'Blocked — off', tone: 'warning' },
  not_found: { label: 'Not found', tone: 'neutral' },
  denied: { label: 'Denied', tone: 'danger' },
  rate_limited: { label: 'Slowed down', tone: 'warning' },
  error: { label: 'Error', tone: 'danger' },
};

const OPERATION: Record<string, string> = {
  initialize: 'Connected',
  list_meetings: 'Listed meetings',
  search_meetings: 'Searched meetings',
  get_meeting_summary: 'Read a summary',
  get_meeting_notes: 'Read notes',
  get_transcript: 'Read a transcript',
  list_action_items: 'Read action items',
  list_upcoming_events: 'Read upcoming events',
  summary: 'Read a summary',
  notes: 'Read notes',
  transcript: 'Read a transcript',
  actions: 'Read action items',
  calendar: 'Read upcoming events',
  test: 'Connection test',
};

function describe(e: HistoryEntry) {
  if (e.operation === 'initialize') return 'Connected';
  return (e.target && OPERATION[e.target]) || OPERATION[e.operation] || e.target || e.operation;
}

/** Settings → Developer tools: AI agent connection (MCP, APP01-F077/F077.1) and the command-line tool (APP01-F076). */
export function DeveloperTools() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['developer'], queryFn: () => api<DevState>('/api/developer') });
  const history = useQuery({ queryKey: ['developer', 'history'], queryFn: () => api<{ entries: HistoryEntry[] }>('/api/developer/history'), refetchInterval: 30_000 });
  const toggle = useMutation({
    mutationFn: (p: Partial<{ mcpEnabled: boolean; mcpCalendarResource: boolean; cliEnabled: boolean }>) => patch<DevState>('/api/developer', p),
    onSuccess: (data) => {
      qc.setQueryData(['developer'], data);
      qc.invalidateQueries({ queryKey: ['settings'] });
      toast('Saved');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const [test, setTest] = React.useState<{ ok: boolean; steps: { key: string; label: string; ok: boolean; detail: string }[] } | null>(null);
  const runTest = useMutation({
    mutationFn: () => post<NonNullable<typeof test>>('/api/developer/test'),
    onSuccess: (r) => {
      setTest(r);
      qc.invalidateQueries({ queryKey: ['developer', 'history'] });
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });

  async function disconnect(id: string, name: string) {
    try {
      await del(`/api/developer/grants/${id}`);
      qc.invalidateQueries({ queryKey: ['developer'] });
      toast(`${name} disconnected — its access ended immediately`);
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not disconnect', 'danger');
    }
  }

  if (q.isLoading) return <Skeleton className="h-96 w-full" />;
  if (q.isError) return <Banner tone="danger" title="Developer tools couldn't load">{(q.error as Error).message}</Banner>;
  const s = q.data!;
  const connected = s.mcp.grants.length + s.mcp.tokens.filter((t) => t.active).length;
  const scopeLabel = Object.fromEntries(s.mcp.scopes.map((x) => [x.scope, x.label]));

  return (
    <div className="flex flex-col gap-8">
      {/* ── AI agent connection (MCP) ── */}
      <section aria-labelledby="mcp-h" className="flex flex-col gap-4">
        <div>
          <h2 id="mcp-h" className="flex items-center gap-2 text-[18px] font-semibold">
            <PlugZap className="size-5" aria-hidden /> AI agent connection
          </h2>
          <p className="mt-1 max-w-2xl text-[13.5px] text-fg-2">
            Let AI assistants such as Claude, ChatGPT, Gemini or Cursor read your meetings through the Model Context Protocol (MCP). Access is read-only, you choose exactly what each tool may
            read, and you can disconnect any tool in one tap.
          </p>
        </div>
        <InsetGroup footer="Off by default. When off, connected tools get no data at all.">
          <InsetRow
            label="Allow AI tools to read my meetings"
            description="Read-only. Raw audio is never shared. Local Only meetings are never exposed."
            control={<Switch label="Allow AI tools to read my meetings" checked={s.mcp.enabled} disabled={toggle.isPending} onChange={(v) => toggle.mutate({ mcpEnabled: v })} />}
          />
          <InsetRow
            label="Share upcoming calendar events"
            description="Optional. Lets connected tools see upcoming meeting titles and times (no attendee emails). Off by default."
            control={
              <Switch
                label="Share upcoming calendar events"
                checked={s.mcp.calendarResource}
                disabled={toggle.isPending || !s.mcp.enabled}
                onChange={(v) => toggle.mutate({ mcpCalendarResource: v })}
              />
            }
          />
        </InsetGroup>

        <Card>
          <CardHeader title="Server address" subtitle="Paste this into your AI tool when it asks for an MCP server URL." />
          <div className="flex flex-col gap-3 px-5 pb-5 pt-3">
            <CopyField value={s.mcp.serverUrl} label="MCP server address" />
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-fg-2">
              <ShieldCheck className="size-3.5" aria-hidden /> Sign-in uses OAuth 2.1 with PKCE. Local tools can use a personal token instead.
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader title="Set up a tool" subtitle="Step-by-step guides." />
          <div className="px-5 pb-5 pt-3">
            <SetupGuides serverUrl={s.mcp.serverUrl} reachability={s.mcp.reachability} />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Test connection"
            subtitle="Checks the switch, the server and the read-only tools from this side."
            actions={
              <Button size="sm" variant="secondary" onClick={() => runTest.mutate()} loading={runTest.isPending}>
                Test connection
              </Button>
            }
          />
          <div className="px-5 pb-5 pt-3">
            {!test && <p className="text-[13px] text-fg-2">Run a test after turning the connection on or setting up a tool.</p>}
            {test && (
              <ul className="flex flex-col gap-2" aria-live="polite">
                {test.steps.map((st) => (
                  <li key={st.key} className="flex items-start gap-2.5 text-[13.5px]">
                    {st.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-label="Passed" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-warning" aria-label="Needs attention" />}
                    <span>
                      <span className="font-medium">{st.label}</span>
                      <span className="block text-fg-2">{st.detail}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Connected AI tools" subtitle={connected ? `${connected} connected` : 'None yet'} />
          <div className="px-5 pb-5 pt-3">
            {!s.mcp.grants.length ? (
              <p className="text-[13px] text-fg-2">Tools you approve with “Connect” appear here. Personal tokens are listed under Local tools below.</p>
            ) : (
              <ul className="divide-y divide-divider rounded-2xl border border-divider">
                {s.mcp.grants.map((g) => (
                  <li key={g.id} className="flex items-start gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-[14px] font-medium">
                        {g.clientName}
                        {g.clientHost && <span className="ml-2 text-[12.5px] font-normal text-fg-2">{g.clientHost}</span>}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {g.scopes.map((x) => (
                          <Pill key={x}>{scopeLabel[x] ?? x}</Pill>
                        ))}
                      </div>
                      <div className="mt-1 text-[12.5px] text-fg-2">
                        Connected {formatDateTime(g.connectedAt, { dateStyle: 'medium' })} · {g.lastUsedAt ? `last used ${formatRelative(g.lastUsedAt)}` : 'not used yet'}
                      </div>
                    </div>
                    <Button size="sm" variant="secondary" icon={<Unplug className="size-4" />} onClick={() => disconnect(g.id, g.clientName)}>
                      Disconnect
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Local tools (personal tokens)" subtitle="For tools on your computer, such as Gemini CLI or Cursor." />
          <div className="px-5 pb-5 pt-3">
            <TokenManager kind="mcp" tokens={s.mcp.tokens} scopes={s.mcp.scopes} disabled={!s.mcp.enabled} disabledHint="Tokens only work while “Allow AI tools to read my meetings” is on." />
          </div>
        </Card>

        <Card>
          <CardHeader title="Access history" subtitle="What connected tools read and when. Content itself is never logged." />
          <div className="px-5 pb-5 pt-3">
            {history.isLoading && <Skeleton className="h-24 w-full" />}
            {history.data && !history.data.entries.length && <EmptyState icon={<CircleSlash className="size-5" />} title="No access yet" description="Every request from a connected tool will be listed here." />}
            {history.data && history.data.entries.length > 0 && (
              <ul className="divide-y divide-divider rounded-2xl border border-divider text-[13px]">
                {history.data.entries.map((e) => (
                  <li key={e.id} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[10rem_1fr_auto] sm:items-center sm:gap-3">
                    <span className="tabular text-fg-2">{formatDateTime(e.at)}</span>
                    <span className="min-w-0">
                      <span className="font-medium">{e.tool}</span> · {describe(e)}
                      {e.meetingTitle && <span className="text-fg-2"> · {e.meetingTitle}</span>}
                    </span>
                    <Pill tone={OUTCOME[e.outcome]?.tone ?? 'neutral'}>{OUTCOME[e.outcome]?.label ?? e.outcome}</Pill>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </section>

      {/* ── Command-line tool (APP01-F076) ── */}
      <section aria-labelledby="cli-h" className="flex flex-col gap-4">
        <div>
          <h2 id="cli-h" className="flex items-center gap-2 text-[18px] font-semibold">
            <Terminal className="size-5" aria-hidden /> Command-line tool
          </h2>
          <p className="mt-1 max-w-2xl text-[13.5px] text-fg-2">Use Nudge Notes from a terminal with the same services as the app. Consequential actions still ask you to confirm.</p>
        </div>
        <InsetGroup footer="Off by default. When off, no command-line operation is possible, even with a valid token.">
          <InsetRow
            label="Allow the command-line tool"
            control={<Switch label="Allow the command-line tool" checked={s.cli.enabled} disabled={toggle.isPending} onChange={(v) => toggle.mutate({ cliEnabled: v })} />}
          />
        </InsetGroup>
        <Card>
          <CardHeader title="Command-line tokens" subtitle="Paste a token only when the tool asks for it. Never pass it as a command argument or save it in scripts or shell history." />
          <div className="px-5 pb-5 pt-3">
            <TokenManager kind="cli" tokens={s.cli.tokens} scopes={s.cli.scopes} disabled={!s.cli.enabled} disabledHint="Tokens only work while “Allow the command-line tool” is on." />
          </div>
        </Card>
      </section>
    </div>
  );
}
