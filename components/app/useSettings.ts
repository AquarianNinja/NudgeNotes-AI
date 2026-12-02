'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, patch } from '@/lib/api';
import { useToast } from '@/components/ui';

/** Shared client hook for user settings (defaults with per-meeting overrides elsewhere). */
export type Settings = Record<string, unknown> & {
  theme: 'system' | 'light' | 'dark';
  timezone: string;
};

export function useSettings() {
  const qc = useQueryClient();
  const toast = useToast();
  const query = useQuery({ queryKey: ['settings'], queryFn: () => api<{ settings: Settings }>('/api/settings') });
  const mutation = useMutation({
    mutationFn: (p: Partial<Settings>) => patch<{ settings: Settings }>('/api/settings', p),
    onSuccess: (data) => {
      qc.setQueryData(['settings'], data);
      toast('Saved');
    },
    onError: (e: Error) => toast(e.message || 'Could not save', 'danger'),
  });
  return { settings: query.data?.settings, isLoading: query.isLoading, save: mutation.mutate, saving: mutation.isPending };
}
