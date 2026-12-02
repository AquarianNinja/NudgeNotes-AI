'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { InsetGroup, InsetRow, Skeleton, Switch, useToast } from '@/components/ui';

/** AI-training opt-in (APP02-F035): OFF by default, opt-in only, audited. */
export function TrainingOptIn() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useQuery({ queryKey: ['account', 'training'], queryFn: () => api<{ optedIn: boolean; eligible: boolean; reasons: string[]; policy: { legalStatus: string } }>('/api/account/training') });
  const m = useMutation({
    mutationFn: (optIn: boolean) => post('/api/account/training', { optIn }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['account', 'training'] });
      void qc.invalidateQueries({ queryKey: ['settings'] });
      toast('Saved');
    },
    onError: (e: Error) => toast(e.message, 'danger'),
  });
  const teamExcluded = q.data?.reasons.includes('team_or_enterprise');
  return (
    <InsetGroup
      title="Improving the product"
      footer={
        <>
          Off unless you turn it on. If you do, only your own feedback and corrections are used, de-identified first. Audio, voices and biometric data are never used. Local Only meetings and Team or
          Enterprise accounts are always excluded. Your personal dictionary is not shared-model training. {q.data?.policy.legalStatus}
        </>
      }
    >
      <InsetRow
        label="Share de-identified feedback and corrections"
        description={teamExcluded ? 'Not available for Team or Enterprise accounts.' : 'Helps improve transcription and notes quality.'}
        control={
          q.isLoading ? (
            <Skeleton className="h-7 w-12" />
          ) : (
            <Switch label="Share de-identified feedback and corrections" checked={!!q.data?.optedIn} disabled={teamExcluded || m.isPending} onChange={(v) => m.mutate(v)} />
          )
        }
      />
    </InsetGroup>
  );
}
