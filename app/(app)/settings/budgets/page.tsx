'use client';

import * as React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { api, post, ApiClientError } from '@/lib/api';
import { Banner, Button, Card, CardHeader, Field, IconButton, Input, Select, Skeleton, useToast, EmptyState } from '@/components/ui';

interface Budget {
  id: string;
  scope: 'global' | 'meeting' | 'template';
  scope_id: string | null;
  wallet: 'pro' | 'byok';
  unit: string;
  limit_amount: number;
  period: string;
}

/** APP07-F022: budgets (global/meeting/template; Pro and BYOK separate). Automatic generation runs within budget and pauses above it. */
export default function BudgetsPage() {
  const q = useQuery({ queryKey: ['usage'], queryFn: () => api<{ budgets: Budget[] }>('/api/usage') });
  const qc = useQueryClient();
  const toast = useToast();
  const [wallet, setWallet] = React.useState<'pro' | 'byok'>('pro');
  const [unit, setUnit] = React.useState('credits');
  const [limit, setLimit] = React.useState('');


  async function add() {
    try {
      await post('/api/usage', { action: 'create', scope: 'global', wallet, unit, limit: Number(limit) });
      setLimit('');
      qc.invalidateQueries({ queryKey: ['usage'] });
      toast('Budget added');
    } catch (e) {
      toast(e instanceof ApiClientError ? e.message : 'Could not add', 'danger');
    }
  }
  async function remove(id: string) {
    await post('/api/usage', { action: 'delete', id });
    qc.invalidateQueries({ queryKey: ['usage'] });
  }

  return (
    <div className="flex flex-col gap-6">
      <Banner tone="info" title="How budgets work">
        Automatic AI work (like notes after each meeting) runs within your budgets and pauses for your review above them. Active recordings are never interrupted for cost,
        and nothing is ever bought automatically. Per-meeting and per-template budgets can be set from a meeting or template.
      </Banner>
      <Card>
        <CardHeader title="Monthly budgets" />
        <div className="px-5 pb-5 pt-3">
          {!q.data ? (
            <Skeleton className="h-16 w-full" />
          ) : q.data.budgets.length === 0 ? (
            <EmptyState title="No budgets yet" description="Without a budget, Pro work is limited by your available credits; work on your own keys is not limited." />
          ) : (
            <ul className="divide-y divide-divider">
              {q.data.budgets.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-3 text-[14px]">
                  <span>
                    <span className="font-medium capitalize">{b.scope}</span> · {b.wallet === 'pro' ? 'App credits' : 'Your keys'} · {b.limit_amount}{' '}
                    {b.unit.replace('_', ' ')} {b.period === 'month' ? 'per month' : 'per run'}
                  </span>
                  <IconButton label="Delete budget" size="sm" variant="plain" onClick={() => remove(b.id)}>
                    <Trash2 className="size-4" />
                  </IconButton>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
      <Card className="p-5">
        <h3 className="text-[15px] font-semibold">Add a monthly budget</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Paid by" htmlFor="b-wallet">
            <Select id="b-wallet" value={wallet} onChange={(e) => {
              const w = e.target.value as 'pro' | 'byok';
              setWallet(w);
              setUnit(w === 'pro' ? 'credits' : 'tokens');
            }}>
              <option value="pro">App credits (Pro)</option>
              <option value="byok">Your own keys</option>
            </Select>
          </Field>
          <Field label="Unit" htmlFor="b-unit">
            <Select id="b-unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
              {wallet === 'pro' ? (
                <option value="credits">Credits</option>
              ) : (
                <>
                  <option value="tokens">AI tokens</option>
                  <option value="audio_seconds">Audio seconds</option>
                </>
              )}
            </Select>
          </Field>
          <Field label="Limit" htmlFor="b-limit">
            <Input id="b-limit" type="number" min={1} value={limit} onChange={(e) => setLimit(e.target.value)} />
          </Field>
        </div>
        <Button className="mt-4" variant="primary" size="sm" disabled={!Number(limit)} onClick={add}>
          Add budget
        </Button>
      </Card>
    </div>
  );
}
