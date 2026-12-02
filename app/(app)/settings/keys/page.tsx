'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import { api, post, del, api as raw, ApiClientError } from '@/lib/api';
import { Banner, Button, Card, Field, Input, Pill, Textarea, useToast, ConfirmDialog, Skeleton } from '@/components/ui';
import { formatRelative } from '@/lib/format';

interface KeyRow {
  provider: string;
  configured: boolean;
  last4: string | null;
  lastTestedAt: number | null;
  lastTestOk: boolean | null;
  operatorAvailable: boolean;
}

const META: Record<string, { name: string; use: string; placeholder: string; multiline?: boolean; help: string }> = {
  anthropic: { name: 'Anthropic (Claude)', use: 'AI notes, titles, MindNote, reports, drafting', placeholder: 'sk-ant-…', help: 'Create a key in the Claude Console.' },
  openai: { name: 'OpenAI', use: 'Cloud transcription (gpt-4o-transcribe / Whisper)', placeholder: 'sk-…', help: 'Create a key in the OpenAI dashboard.' },
  assemblyai: { name: 'AssemblyAI', use: 'Cloud transcription with speaker labels', placeholder: 'API key', help: 'Copy the key from your AssemblyAI dashboard.' },
  deepgram: { name: 'Deepgram', use: 'Cloud and live transcription with speaker labels', placeholder: 'API key', help: 'Create a key with member scope in the Deepgram console.' },
  google_stt: { name: 'Google Cloud Speech-to-Text (Chirp)', use: 'Cloud transcription with Chirp models', placeholder: '{ "type": "service_account", … }', multiline: true, help: 'Paste a service-account JSON key with Speech-to-Text access.' },
  notion: { name: 'Notion', use: 'Export notes to Notion pages', placeholder: 'secret_…', help: 'Create an internal integration and share the target page with it.' },
};

function KeyCard({ row }: { row: KeyRow }) {
  const meta = META[row.provider];
  const qc = useQueryClient();
  const toast = useToast();
  const [secret, setSecret] = React.useState('');
  const [busy, setBusy] = React.useState<'save' | 'test' | null>(null);
  const [confirm, setConfirm] = React.useState(false);
  const id = `key-${row.provider}`;

  async function save() {
    setBusy('save');
    try {
      const res = await post<{ test: { ok: boolean; reason?: string } | null }>('/api/keys', { provider: row.provider, secret });
      setSecret('');
      toast(res.test?.ok ? 'Key saved and working' : `Key saved — test failed: ${res.test?.reason ?? 'unknown'}`, res.test?.ok ? 'success' : 'danger');
      qc.invalidateQueries({ queryKey: ['keys'] });
    } catch (e) {
      toast(e instanceof ApiClientError ? e.message : 'Could not save', 'danger');
    } finally {
      setBusy(null);
    }
  }
  async function test() {
    setBusy('test');
    try {
      const res = await raw<{ test: { ok: boolean; reason?: string } }>('/api/keys', { method: 'PUT', json: { provider: row.provider } });
      toast(res.test.ok ? 'Connection works' : `Test failed: ${res.test.reason}`, res.test.ok ? 'success' : 'danger');
      qc.invalidateQueries({ queryKey: ['keys'] });
    } finally {
      setBusy(null);
    }
  }
  async function remove() {
    await del('/api/keys', { provider: row.provider });
    setConfirm(false);
    qc.invalidateQueries({ queryKey: ['keys'] });
    toast('Key removed');
  }

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[15px] font-semibold">{meta?.name ?? row.provider}</div>
          <div className="text-[13px] text-fg-2">{meta?.use}</div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {row.configured ? (
            <Pill tone={row.lastTestOk === false ? 'danger' : 'success'} icon={row.lastTestOk === false ? <XCircle className="size-3" /> : <CheckCircle2 className="size-3" />}>
              Your key ••••{row.last4}
            </Pill>
          ) : (
            <Pill>Not added</Pill>
          )}
          {row.operatorAvailable && <Pill tone="info">Included with Pro</Pill>}
        </div>
      </div>
      {row.configured && row.lastTestedAt && (
        <p className="mt-2 text-[12.5px] text-fg-2">
          Last tested {formatRelative(row.lastTestedAt)} — {row.lastTestOk ? 'working' : 'failed'}.
        </p>
      )}
      <div className="mt-4 flex flex-col gap-3">
        <Field label={row.configured ? 'Replace key' : 'Add key'} htmlFor={id} hint={meta?.help}>
          {meta?.multiline ? (
            <Textarea id={id} rows={4} value={secret} onChange={(e) => setSecret(e.target.value)} placeholder={meta.placeholder} autoComplete="off" spellCheck={false} className="font-mono text-[12.5px]" />
          ) : (
            <Input id={id} type="password" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder={meta?.placeholder} autoComplete="off" spellCheck={false} />
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" size="sm" disabled={secret.trim().length < 8} loading={busy === 'save'} onClick={save}>
            Save and test
          </Button>
          {row.configured && (
            <>
              <Button size="sm" loading={busy === 'test'} onClick={test}>
                Test connection
              </Button>
              <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={() => setConfirm(true)}>
                Remove
              </Button>
            </>
          )}
        </div>
      </div>
      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={remove}
        tone="danger"
        title={`Remove your ${meta?.name ?? row.provider} key?`}
        description="Processing that needs this provider will wait until you add a key again or switch engines."
        confirmLabel="Remove key"
      />
    </Card>
  );
}

export default function KeysPage() {
  const q = useQuery({ queryKey: ['keys'], queryFn: () => api<{ keys: KeyRow[] }>('/api/keys') });
  return (
    <div className="flex flex-col gap-5">
      <div>
        <h2 className="flex items-center gap-2 text-[18px] font-semibold">
          <KeyRound className="size-5" aria-hidden /> Your API keys
        </h2>
        <p className="mt-1 max-w-2xl text-[13.5px] text-fg-2">
          Bring your own keys to use cloud AI and transcription on any plan. Keys are encrypted on our server, used only for your requests, and never shown again or sent to
          your browser. Your provider&apos;s own terms apply to what they keep —{' '}
          <Link className="text-accent-fg underline" href="/where-your-data-goes">
            where your data goes
          </Link>
          .
        </p>
      </div>
      <Banner tone="info">Usage on your own keys is measured in your provider&apos;s units (tokens or audio seconds) and kept separate from app credits.</Banner>
      {q.isLoading && <Skeleton className="h-40 w-full" />}
      <div className="grid gap-4 xl:grid-cols-2">{q.data?.keys.map((k) => <KeyCard key={k.provider} row={k} />)}</div>
    </div>
  );
}
