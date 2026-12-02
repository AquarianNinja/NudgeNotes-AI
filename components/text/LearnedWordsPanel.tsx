'use client';

import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Trash2, X } from 'lucide-react';
import { api, post } from '@/lib/api';
import { InsetGroup, Button, EmptyState, IconButton, Pill, Skeleton, useToast } from '@/components/ui';
import { SettingSelect } from '@/components/app/SettingControls';

/**
 * Personal learning from your corrections (APP01-F011). Who approves learned words is open (OQ-08):
 * the placeholder setting defaults to "Ask me". Pending words are not used until approved.
 */
interface Word {
  id: string;
  word: string;
  heardAs: string | null;
  status: 'pending' | 'approved' | 'rejected';
  occurrences: number;
}

export function LearnedWordsPanel() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['dictionary', 'learned'], queryFn: () => api<{ words: Word[]; approval: string }>('/api/dictionary/learned') });
  const [alsoRule, setAlsoRule] = React.useState(true);
  const decide = useMutation({
    mutationFn: (v: { id: string; decision: 'approve' | 'reject' | 'remove' }) =>
      post<{ ruleId: string | null }>(`/api/dictionary/learned/${v.id}`, { decision: v.decision, createRule: v.decision === 'approve' && alsoRule }),
    onSuccess: (d, v) => {
      qc.invalidateQueries({ queryKey: ['dictionary'] });
      toast(v.decision === 'approve' ? (d.ruleId ? 'Added to your dictionary, with a replacement rule' : 'Added to your dictionary') : v.decision === 'reject' ? 'Word ignored' : 'Word removed');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  if (q.isLoading) return <Skeleton className="h-40 w-full" />;
  const words = q.data?.words ?? [];
  const pending = words.filter((w) => w.status === 'pending');
  const approved = words.filter((w) => w.status === 'approved');
  return (
    <div className="flex flex-col gap-6">
      <InsetGroup title="Approval" footer="Who approves learned words is not decided yet (OQ-08); this is a placeholder you control.">
        <SettingSelect
          k="learnedWordsApproval"
          label="When the app learns a word from your edits"
          options={[
            { value: 'ask_me', label: 'Ask me first' },
            { value: 'automatic', label: 'Add it automatically' },
          ]}
        />
      </InsetGroup>
      <section aria-labelledby="pending-words" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h3 id="pending-words" className="label-caps">
            Waiting for you ({pending.length})
          </h3>
          <label className="flex items-center gap-2 text-[13px] text-fg-2">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={alsoRule} onChange={(e) => setAlsoRule(e.target.checked)} />
            Also fix what it was heard as
          </label>
        </div>
        {pending.length ? (
          <ul className="divide-y divide-divider rounded-[20px] border border-divider bg-surface">
            {pending.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-[14px] font-medium">{w.word}</div>
                  <div className="text-[12.5px] text-fg-2">
                    {w.heardAs ? `Heard as “${w.heardAs}” · ` : ''}corrected {w.occurrences} time{w.occurrences === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="primary" icon={<Check className="size-4" />} onClick={() => decide.mutate({ id: w.id, decision: 'approve' })} disabled={decide.isPending}>
                    Add
                  </Button>
                  <Button size="sm" variant="ghost" icon={<X className="size-4" />} onClick={() => decide.mutate({ id: w.id, decision: 'reject' })} disabled={decide.isPending}>
                    Ignore
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="Nothing to review" description="When you correct a word in a transcript, it appears here so future transcripts get it right." />
        )}
      </section>
      {approved.length > 0 && (
        <section aria-labelledby="approved-words" className="flex flex-col gap-2">
          <h3 id="approved-words" className="label-caps px-1">
            Learned words in use ({approved.length})
          </h3>
          <ul className="flex flex-wrap gap-1.5">
            {approved.map((w) => (
              <li key={w.id} className="inline-flex h-8 items-center gap-1 rounded-full border border-divider bg-surface pl-3 pr-1 text-[13px]">
                {w.word}
                <IconButton label={`Remove ${w.word}`} size="sm" variant="plain" className="size-7" onClick={() => decide.mutate({ id: w.id, decision: 'remove' })}>
                  <Trash2 className="size-3.5" />
                </IconButton>
              </li>
            ))}
          </ul>
          <p className="px-1 text-[12px] text-fg-2">
            <Pill>Personal</Pill> Learning is personal in this release; team-wide learning arrives with team sharing.
          </p>
        </section>
      )}
    </div>
  );
}
