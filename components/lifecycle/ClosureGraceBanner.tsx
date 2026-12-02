'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post, ApiClientError } from '@/lib/api';
import { Banner, Button, useToast } from '@/components/ui';
import { formatDateTime } from '@/lib/format';

/**
 * Grace-period banner (APP02-F036): "signing in during grace offers restore". Self-contained so the
 * app shell (or any page) can mount it; renders nothing for active accounts.
 */
export interface ClosureStatus {
  status: 'active' | 'closing' | 'closed';
  requestedAt: number | null;
  graceUntil: number | null;
  canRestore: boolean;
  graceDays: number;
  deletionPeriodDays: number;
  revoked: Record<string, number> | null;
}

export function useClosureStatus() {
  return useQuery({ queryKey: ['account', 'closure'], queryFn: () => api<ClosureStatus>('/api/account/closure'), staleTime: 60_000 });
}

export function ClosureGraceBanner() {
  const qc = useQueryClient();
  const toast = useToast();
  const q = useClosureStatus();
  const restore = useMutation({
    mutationFn: () => post<ClosureStatus>('/api/account/restore'),
    onSuccess: () => {
      toast('Your account is restored. Nothing was deleted.', 'success');
      void qc.invalidateQueries({ queryKey: ['account', 'closure'] });
    },
    onError: (e: Error) => toast(e instanceof ApiClientError ? e.message : 'Could not restore', 'danger'),
  });
  if (!q.data || q.data.status !== 'closing') return null;
  return (
    <Banner
      tone="warning"
      title="Your account is scheduled for deletion"
      action={
        q.data.canRestore ? (
          <Button size="sm" variant="primary" loading={restore.isPending} onClick={() => restore.mutate()}>
            Restore account
          </Button>
        ) : undefined
      }
    >
      Everything will be deleted permanently after {formatDateTime(q.data.graceUntil)}. Restore now to keep your data. Shared links, developer tokens, calendar connections and voice profiles removed at closure are not reinstated.
    </Banner>
  );
}
