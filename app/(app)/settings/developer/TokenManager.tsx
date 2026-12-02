'use client';

import * as React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, Trash2 } from 'lucide-react';
import { del, post, ApiClientError } from '@/lib/api';
import { formatDateTime, formatRelative } from '@/lib/format';
import { Banner, Button, Field, IconButton, Input, Pill, Select, useToast } from '@/components/ui';
import { CopyField } from './SetupGuides';

export interface TokenView {
  id: string;
  name: string;
  prefix: string;
  scopes: string[];
  createdAt: number;
  expiresAt: number | null;
  lastUsedAt: number | null;
  revokedAt: number | null;
  active: boolean;
}

/** Create / list / revoke hashed personal tokens (MCP local tools APP01-F077, CLI APP01-F076). Plaintext is shown once. */
export function TokenManager({
  kind,
  tokens,
  scopes,
  disabled,
  disabledHint,
}: {
  kind: 'mcp' | 'cli';
  tokens: TokenView[];
  scopes: { scope: string; label: string; description: string }[];
  disabled?: boolean;
  disabledHint?: string;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [name, setName] = React.useState('');
  const [picked, setPicked] = React.useState<string[]>(kind === 'mcp' ? ['meetings:read', 'summary:read'] : ['meetings:read']);
  const [expiry, setExpiry] = React.useState<'30' | '90' | '365' | 'never'>('90');
  const [created, setCreated] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const label = kind === 'mcp' ? 'AI tool token' : 'command-line token';
  const scopeLabel = Object.fromEntries(scopes.map((s) => [s.scope, s.label]));

  async function create() {
    setBusy(true);
    setError(null);
    try {
      const res = await post<{ token: string }>('/api/developer/tokens', { kind, name, scopes: picked, expiresInDays: expiry === 'never' ? null : Number(expiry) });
      setCreated(res.token);
      setName('');
      qc.invalidateQueries({ queryKey: ['developer'] });
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Could not create the token');
    } finally {
      setBusy(false);
    }
  }

  async function revoke(id: string) {
    try {
      await del(`/api/developer/tokens/${id}?kind=${kind}`);
      qc.invalidateQueries({ queryKey: ['developer'] });
      toast('Token revoked — it stopped working immediately');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not revoke', 'danger');
    }
  }

  const active = tokens.filter((t) => t.active);
  return (
    <div className="flex flex-col gap-4">
      {created && (
        <Banner tone="success" title="Copy your token now — you won’t see it again">
          <div className="mt-2 flex flex-col gap-2">
            <CopyField value={created} label={label} />
            <span>Only a fingerprint is stored. Keep it in a password manager or environment variable; never put it in a command line, URL or shared file.</span>
            <div>
              <Button size="sm" variant="secondary" onClick={() => setCreated(null)}>
                I’ve saved it
              </Button>
            </div>
          </div>
        </Banner>
      )}
      {disabled && disabledHint && <p className="text-[12.5px] text-fg-2">{disabledHint}</p>}
      <form
        className="flex flex-col gap-3 rounded-2xl border border-divider p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void create();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
          <Field label="Token name" htmlFor={`${kind}-tok-name`} error={error} hint="e.g. “Cursor on work laptop”">
            <Input id={`${kind}-tok-name`} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
          </Field>
          <Field label="Expires" htmlFor={`${kind}-tok-exp`}>
            <Select id={`${kind}-tok-exp`} value={expiry} onChange={(e) => setExpiry(e.target.value as typeof expiry)}>
              <option value="30">In 30 days</option>
              <option value="90">In 90 days</option>
              <option value="365">In 1 year</option>
              <option value="never">Never (not recommended)</option>
            </Select>
          </Field>
        </div>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1 text-[13px] font-medium">Permissions</legend>
          {scopes.map((s) => (
            <label key={s.scope} className="flex min-h-11 items-start gap-3 rounded-xl px-1 py-1.5 text-[13.5px]">
              <input
                type="checkbox"
                className="mt-1 size-4 accent-accent"
                checked={picked.includes(s.scope)}
                onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.scope] : p.filter((x) => x !== s.scope)))}
              />
              <span>
                <span className="font-medium">{s.label}</span>
                <span className="block text-[12.5px] text-fg-2">{s.description}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <div>
          <Button type="submit" variant="primary" loading={busy} disabled={!name.trim() || !picked.length} icon={<KeyRound className="size-4" />}>
            Create token
          </Button>
        </div>
      </form>
      {active.length > 0 && (
        <ul className="divide-y divide-divider rounded-2xl border border-divider">
          {active.map((t) => (
            <li key={t.id} className="flex items-start gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
                  {t.name}
                  <code className="font-mono text-[12px] text-fg-2">{t.prefix}…</code>
                </div>
                <div className="mt-1 flex flex-wrap gap-1">
                  {t.scopes.map((s) => (
                    <Pill key={s}>{scopeLabel[s] ?? s}</Pill>
                  ))}
                </div>
                <div className="mt-1 text-[12.5px] text-fg-2">
                  Created {formatDateTime(t.createdAt, { dateStyle: 'medium' })} · {t.lastUsedAt ? `last used ${formatRelative(t.lastUsedAt)}` : 'never used'} ·{' '}
                  {t.expiresAt ? `expires ${formatDateTime(t.expiresAt, { dateStyle: 'medium' })}` : 'no expiry'}
                </div>
              </div>
              <IconButton label={`Revoke ${t.name}`} size="sm" variant="plain" onClick={() => revoke(t.id)}>
                <Trash2 className="size-4" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
