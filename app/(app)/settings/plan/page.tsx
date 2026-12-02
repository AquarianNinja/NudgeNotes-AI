'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { Banner, Button, Card, CardHeader, Pill, Progress, Skeleton, useToast } from '@/components/ui';
import { api, post } from '@/lib/api';

interface Usage {
  plan: { id: 'free' | 'pro'; name: string; summary: string; monthlyCredits: number | null; maxConcurrentBots: number; priceDisplay: string | null };
  plans: Usage['plan'][];
  summary: { pro: { granted: number; used: number; held: number; available: number }; byActivity: { activity: string; wallet: string; unit: string; total: number }[] };
  pendingCharges: { id: string; amount: number; unit: string; reason: string; created_at: number }[];
  billingProvider: string | null;
  devPlanSwitch: boolean;
}

const UNIT: Record<string, string> = { credits: 'credits', tokens: 'tokens', audio_seconds: 'audio sec' };

export default function PlanPage() {
  const q = useQuery({ queryKey: ['usage'], queryFn: () => api<Usage>('/api/usage') });
  const qc = useQueryClient();
  const router = useRouter();
  const toast = useToast();
  if (!q.data) return <Skeleton className="h-64 w-full" />;
  const { plan, summary } = q.data;
  const pro = summary.pro;

  async function switchPlan(id: 'free' | 'pro') {
    await post('/api/plan', { plan: id });
    toast(`Switched to ${id === 'pro' ? 'Pro' : 'Free'} (development only)`);
    qc.invalidateQueries({ queryKey: ['usage'] });
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 md:grid-cols-2">
        {q.data.plans.map((p) => (
          <Card key={p.id} className={p.id === plan.id ? 'border-action' : ''}>
            <CardHeader title={p.name} subtitle={p.summary} actions={p.id === plan.id ? <Pill tone="success">Current plan</Pill> : undefined} />
            <div className="flex flex-col gap-1 px-5 pb-5 pt-3 text-[13px] text-fg-2">
              <div>Price: {p.priceDisplay ?? 'not set — pricing research pending'}</div>
              <div>Monthly app credits: {p.monthlyCredits ?? 'none (use your own keys)'}</div>
              <div>Meeting bots at once: {p.maxConcurrentBots}</div>
              {q.data!.devPlanSwitch && p.id !== plan.id && (
                <Button size="sm" className="mt-3 w-fit" onClick={() => switchPlan(p.id)}>
                  Switch (development)
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
      {!q.data.billingProvider && (
        <Banner tone="info" title="Billing isn't connected yet">
          Plans are assigned by the operator until a payment provider is chosen. Buying once will unlock every platform on the same account (APP01-F071.1). Downgrading
          never deletes data.
        </Banner>
      )}

      {plan.id === 'pro' && (
        <Card>
          <CardHeader title="App credits this month" subtitle="Credits pay for app-provided cloud AI and transcription. No overage without your approval." />
          <div className="flex flex-col gap-3 px-5 pb-5 pt-4">
            <Progress value={pro.granted ? (pro.used + pro.held) / pro.granted : 0} label="Credits used" />
            <div className="flex flex-wrap gap-x-6 gap-y-1 text-[13px] text-fg-2 tabular">
              <span>Allowance {pro.granted}</span>
              <span>Used {Math.round(pro.used * 100) / 100}</span>
              <span>Reserved {Math.round(pro.held * 100) / 100}</span>
              <span className="font-medium text-fg">Available {Math.round(pro.available * 100) / 100}</span>
            </div>
            <p className="text-[12px] text-fg-3">Allowance and rates are placeholders until pricing research is complete.</p>
          </div>
        </Card>
      )}

      <Card>
        <CardHeader title="Usage this month" subtitle="Tokens, audio seconds and credits are never converted into each other." />
        <div className="px-5 pb-5 pt-3">
          {summary.byActivity.length === 0 ? (
            <p className="text-[13px] text-fg-2">No cloud usage yet. On-device processing is free and isn&apos;t metered.</p>
          ) : (
            <table className="w-full text-left text-[13.5px]">
              <thead className="text-[12px] text-fg-2">
                <tr>
                  <th className="py-2 font-medium">Activity</th>
                  <th className="py-2 font-medium">Paid by</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-divider">
                {summary.byActivity.map((r, i) => (
                  <tr key={i}>
                    <td className="py-2 capitalize">{r.activity.replace(/_/g, ' ')}</td>
                    <td className="py-2">{r.wallet === 'pro' ? 'App credits' : 'Your key'}</td>
                    <td className="py-2 text-right tabular">
                      {Math.round(r.total * 100) / 100} {UNIT[r.unit] ?? r.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </Card>

      {q.data.pendingCharges.length > 0 && (
        <Card>
          <CardHeader title="Pending charges" subtitle="Time beyond a bot's reservation waits for your approval (APP02-F009)." />
          <ul className="divide-y divide-divider px-5 pb-4">
            {q.data.pendingCharges.map((c) => (
              <li key={c.id} className="py-3 text-[13.5px]">
                {c.amount} {UNIT[c.unit] ?? c.unit} — {c.reason}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
