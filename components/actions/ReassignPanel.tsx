'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { formatDateTime } from '@/lib/format';
import { Banner, Button, Card, Field, Input, Select, Skeleton, Textarea, useToast } from '@/components/ui';
import type { ActionView } from './model';

interface Request {
  id: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'superseded';
  from: string;
  to: string;
  reason: string | null;
  createdAt: number;
  decidedAt: number | null;
  changes: string[];
  unchanged: string[];
}

type TargetKind = 'speaker' | 'me' | 'person';

/**
 * Owner reassignment (APP01-F017.2): a separate, user-authorised, audited workflow.
 * Renaming a speaker never reassigns; this is the only way ownership changes.
 */
export function ReassignPanel({ action }: { action: ActionView }) {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({
    queryKey: ['action', action.id, 'reassign'],
    queryFn: () => api<{ candidates: { id: string; label: string }[]; history: Request[]; unchanged: string[] }>(`/api/actions/${action.id}/reassign`),
  });
  const [kind, setKind] = React.useState<TargetKind>('me');
  const [speakerId, setSpeakerId] = React.useState('');
  const [name, setName] = React.useState('');
  const [reason, setReason] = React.useState('');
  const [authorised, setAuthorised] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const pending = q.data?.history.find((r) => r.status === 'pending') ?? null;

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['action', action.id] });
    qc.invalidateQueries({ queryKey: ['actions'] });
  };

  async function request() {
    setBusy(true);
    try {
      const to = kind === 'speaker' ? { kind, speakerId } : kind === 'person' ? { kind, name } : { kind };
      await post(`/api/actions/${action.id}/reassign`, { to, reason: reason || null });
      setAuthorised(false);
      refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not start the change', 'danger');
    } finally {
      setBusy(false);
    }
  }

  async function decide(decision: 'confirm' | 'cancel') {
    if (!pending) return;
    setBusy(true);
    try {
      await post(`/api/actions/${action.id}/reassign/${pending.id}`, { decision, authorised: decision === 'confirm' ? authorised : undefined });
      toast(decision === 'confirm' ? 'Owner changed' : 'Change cancelled', decision === 'confirm' ? 'success' : 'info');
      refresh();
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Could not update the owner', 'danger');
    } finally {
      setBusy(false);
    }
  }

  if (q.isLoading) return <Skeleton className="h-40 w-full" />;
  if (q.isError) return <Banner tone="danger" title="Couldn't load owner options">{(q.error as Error).message}</Banner>;
  const data = q.data!;
  const canRequest = kind === 'me' || (kind === 'speaker' && !!speakerId) || (kind === 'person' && !!name.trim());

  return (
    <div className="flex flex-col gap-4">
      <Banner tone="info" title="Owners are protected">
        Renaming a speaker only changes how their name is shown — it never moves responsibility. Changing who owns this item is a separate step that you confirm, and it’s recorded.
      </Banner>
      <div className="text-[14px]">
        <span className="text-fg-2">Current owner: </span>
        <span className="font-medium">{action.owner.isMe ? `${action.owner.label ?? 'You'} (you)` : (action.owner.label ?? 'No owner stated')}</span>
      </div>

      {pending ? (
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center gap-2 text-[14px] font-medium">
            <span>{pending.from}</span>
            <ArrowRight className="size-4 text-fg-2" aria-label="to" />
            <span>{pending.to}</span>
          </div>
          {pending.reason && <p className="text-[13px] text-fg-2">Reason: {pending.reason}</p>}
          <div className="text-[13px]">
            <div className="font-medium">This changes: {pending.changes.join(', ')}</div>
            <div className="mt-1 text-fg-2">This does not change: {pending.unchanged.join(' · ')}</div>
          </div>
          <label className="flex min-h-11 items-start gap-3 rounded-xl bg-surface-2 px-3 py-2.5 text-[13.5px]">
            <input type="checkbox" className="mt-0.5 size-4 accent-accent" checked={authorised} onChange={(e) => setAuthorised(e.target.checked)} />
            <span>I authorise changing who owns this item. I understand it will be recorded in the item’s history.</span>
          </label>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => decide('confirm')} disabled={!authorised} loading={busy} icon={<ShieldCheck className="size-4" />}>
              Confirm owner change
            </Button>
            <Button variant="ghost" onClick={() => decide('cancel')} disabled={busy}>
              Cancel
            </Button>
          </div>
        </Card>
      ) : (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-[13px] font-medium">New owner</legend>
          <div className="flex flex-wrap gap-4 text-[14px]">
            {(['me', 'speaker', 'person'] as TargetKind[]).map((k) => (
              <label key={k} className="flex min-h-11 items-center gap-2">
                <input type="radio" name={`owner-kind-${action.id}`} value={k} checked={kind === k} onChange={() => setKind(k)} disabled={k === 'speaker' && !data.candidates.length} />
                {k === 'me' ? 'Me' : k === 'speaker' ? 'A speaker in this meeting' : 'Someone else'}
              </label>
            ))}
          </div>
          {kind === 'speaker' && (
            <Field label="Speaker" htmlFor={`spk-${action.id}`}>
              <Select id={`spk-${action.id}`} value={speakerId} onChange={(e) => setSpeakerId(e.target.value)}>
                <option value="">Choose a speaker</option>
                {data.candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
          )}
          {kind === 'person' && (
            <Field label="Name" htmlFor={`person-${action.id}`}>
              <Input id={`person-${action.id}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
            </Field>
          )}
          <Field label="Reason (optional)" htmlFor={`reason-${action.id}`}>
            <Textarea id={`reason-${action.id}`} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
          </Field>
          <div>
            <Button variant="secondary" onClick={request} disabled={!canRequest} loading={busy}>
              Review change
            </Button>
          </div>
        </fieldset>
      )}

      {data.history.filter((r) => r.status !== 'pending').length > 0 && (
        <div>
          <h4 className="label-caps mb-2">Owner history</h4>
          <ul className="flex flex-col gap-1.5 text-[13px]">
            {data.history
              .filter((r) => r.status !== 'pending')
              .map((r) => (
                <li key={r.id} className="text-fg-2">
                  {formatDateTime(r.decidedAt ?? r.createdAt)} · {r.from} → {r.to} · <span className="text-fg">{r.status === 'confirmed' ? 'Confirmed' : r.status === 'cancelled' ? 'Cancelled' : 'Replaced by a newer request'}</span>
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}
