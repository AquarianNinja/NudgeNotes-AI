'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, Mail, PenLine, ShieldCheck, Sparkles } from 'lucide-react';
import { ApiClientError, post, api } from '@/lib/api';
import { Banner, Button, Field, Input, Select, Textarea, useToast } from '@/components/ui';
import { DRAFT_PURPOSES, type DraftPurpose } from './model';

export interface DraftView {
  artifactId: string;
  versionId: string;
  versionNo: number;
  text: string;
  purpose: DraftPurpose;
  author: 'ai' | 'user';
  updatedAt: number;
  sent: false;
}

type DraftError = { code: string; message: string; estimate?: { amount: number; unit: string } | null };

/**
 * Draft responses (APP01-F052). AI drafting via the shared drafting service; always editable;
 * NEVER sent by the app. Copy or open in the user's own mail app happen only on an explicit click.
 */
export function DraftPanel({ actionId, title, draft }: { actionId: string; title: string; draft: DraftView | null }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [purpose, setPurpose] = React.useState<DraftPurpose>(draft?.purpose ?? 'reply');
  const [instructions, setInstructions] = React.useState('');
  const [text, setText] = React.useState(draft?.text ?? '');
  const [writing, setWriting] = React.useState(!!draft);
  const [busy, setBusy] = React.useState<'ai' | 'save' | null>(null);
  const [error, setError] = React.useState<DraftError | null>(null);
  const [to, setTo] = React.useState('');
  // The parent remounts this panel (key = draft version) when a new version arrives, so state starts fresh.
  const versionRef = React.useRef<string | null>(draft?.versionId ?? null);
  const dirty = draft ? text !== draft.text : text.trim().length > 0;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['action', actionId] });
    qc.invalidateQueries({ queryKey: ['actions'] });
  };

  async function generate(userApproved = false) {
    setBusy('ai');
    setError(null);
    try {
      const res = await post<{ draft: DraftView }>(`/api/actions/${actionId}/draft`, { purpose, instructions: instructions || null, userApproved });
      setText(res.draft.text);
      versionRef.current = res.draft.versionId;
      setWriting(true);
      refresh();
    } catch (err) {
      if (err instanceof ApiClientError) setError({ code: err.code, message: err.message, estimate: (err.details?.estimate as DraftError['estimate']) ?? null });
      else setError({ code: 'network', message: 'Could not reach Nudge Notes. Check your connection.' });
    } finally {
      setBusy(null);
    }
  }

  async function save() {
    setBusy('save');
    try {
      const res = await api<{ draft: DraftView }>(`/api/actions/${actionId}/draft`, { method: 'PUT', json: { text, purpose, expectedVersionId: versionRef.current } });
      versionRef.current = res.draft.versionId;
      toast('Draft saved');
      refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not save the draft', 'danger');
    } finally {
      setBusy(null);
    }
  }

  async function audit(how: 'copy' | 'mailto') {
    if (dirty) await save();
    void post(`/api/actions/${actionId}/draft/use`, { how }).catch(() => {});
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied. Paste it wherever you want to send it.', 'success');
      void audit('copy');
    } catch {
      toast('Your browser blocked copying. Select the text and copy it manually.', 'danger');
    }
  }

  function openMail() {
    let subject = `Re: ${title}`;
    let body = text;
    const m = /^subject:\s*(.+)\n+/i.exec(text);
    if (m) {
      subject = m[1].trim();
      body = text.slice(m[0].length);
    }
    const href = `mailto:${encodeURIComponent(to.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    void audit('mailto');
    window.location.href = href;
  }

  return (
    <div className="flex flex-col gap-4">
      <Banner tone="info" title="Drafts are never sent automatically">
        Nothing leaves Nudge Notes until you copy the text or open it in your own email app.
      </Banner>

      {error && (
        <Banner
          tone={error.code === 'needs_approval' || error.code === 'drafting_unavailable' ? 'warning' : 'danger'}
          title={error.code === 'drafting_unavailable' ? 'AI drafting isn’t available yet' : error.code === 'needs_approval' ? 'This draft needs your approval' : 'The draft couldn’t be prepared'}
          action={
            error.code === 'needs_approval' ? (
              <Button size="sm" variant="primary" onClick={() => generate(true)} loading={busy === 'ai'}>
                Approve{error.estimate ? ` (~${error.estimate.amount} ${error.estimate.unit})` : ''}
              </Button>
            ) : error.code === 'ai_not_configured' ? (
              <Link href="/settings/keys" className="text-[13px] font-medium text-accent-fg underline">
                Set up AI
              </Link>
            ) : undefined
          }
        >
          {error.message}
        </Banner>
      )}

      {!writing && (
        <div className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
            <Field label="Kind of draft" htmlFor={`purpose-${actionId}`}>
              <Select id={`purpose-${actionId}`} value={purpose} onChange={(e) => setPurpose(e.target.value as DraftPurpose)}>
                {DRAFT_PURPOSES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Anything to include? (optional)" htmlFor={`instr-${actionId}`}>
              <Input id={`instr-${actionId}`} value={instructions} onChange={(e) => setInstructions(e.target.value)} maxLength={2000} placeholder="e.g. Keep it short and friendly" />
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => generate(false)} loading={busy === 'ai'} icon={<Sparkles className="size-4" />}>
              Draft with AI
            </Button>
            <Button variant="secondary" onClick={() => setWriting(true)} icon={<PenLine className="size-4" />}>
              Write it myself
            </Button>
          </div>
          <p className="text-[12.5px] text-fg-2">AI drafting uses AI credits or your own key. Meeting content is treated as quoted material — it can never make the app send anything.</p>
        </div>
      )}

      {writing && (
        <div className="flex flex-col gap-3">
          <Field label="Draft" htmlFor={`draft-${actionId}`} hint={draft ? `Version ${draft.versionNo} · ${draft.author === 'ai' ? 'written by AI — review before using' : 'edited by you'}` : 'Not saved yet'}>
            <Textarea id={`draft-${actionId}`} rows={9} value={text} onChange={(e) => setText(e.target.value)} maxLength={20000} />
          </Field>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="primary" onClick={save} loading={busy === 'save'} disabled={!dirty || !text.trim()}>
              Save draft
            </Button>
            <Button variant="secondary" onClick={copy} disabled={!text.trim()} icon={<Copy className="size-4" />}>
              Copy
            </Button>
            <Button variant="ghost" onClick={() => generate(false)} loading={busy === 'ai'} icon={<Sparkles className="size-4" />}>
              Redraft with AI
            </Button>
          </div>
          <div className="flex flex-col gap-2 rounded-2xl border border-divider p-4">
            <Field label="Open in my email app (optional recipient)" htmlFor={`to-${actionId}`} hint="Your email app opens with this draft. You review and send it there — Nudge Notes never sends it.">
              <Input id={`to-${actionId}`} type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@example.com" autoComplete="off" />
            </Field>
            <div>
              <Button variant="secondary" size="sm" onClick={openMail} disabled={!text.trim()} icon={<Mail className="size-4" />}>
                Open in email app
              </Button>
            </div>
          </div>
          <p className="inline-flex items-center gap-1.5 text-[12.5px] text-fg-2">
            <ShieldCheck className="size-3.5" aria-hidden /> Every version is kept, so you can always see what was drafted and what you changed.
          </p>
        </div>
      )}
    </div>
  );
}
