'use client';

import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api, post } from '@/lib/api';
import { formatRelative } from '@/lib/format';
import { Button, Spinner } from '@/components/ui';

interface N {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
  read_at: number | null;
  created_at: number;
}

export function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['notifications'], queryFn: () => api<{ items: N[] }>('/api/notifications') });
  async function markAll() {
    await post('/api/notifications', { read: 'all' });
    qc.invalidateQueries({ queryKey: ['notifications'] });
    qc.invalidateQueries({ queryKey: ['me'] });
  }
  return (
    <div className="absolute right-0 z-50 mt-2 w-[min(380px,calc(100vw-2rem))] rounded-[20px] border border-divider bg-surface p-2 shadow-[var(--shadow-soft)]" role="dialog" aria-label="Notifications">
      <div className="flex items-center justify-between px-3 py-2">
        <div className="text-[14px] font-semibold">Notifications</div>
        <Button size="sm" variant="ghost" onClick={markAll}>
          Mark all read
        </Button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto scrollbar-thin">
        {q.isLoading && (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        )}
        {q.data?.items.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-fg-2">You&apos;re all caught up.</p>}
        {q.data?.items.map((n) => {
          const body = (
            <div className={`rounded-2xl px-3 py-2.5 hover:bg-surface-2 ${n.read_at ? '' : 'bg-accent-soft/60'}`}>
              <div className="text-[13.5px] font-medium">{n.title}</div>
              {n.body && <div className="mt-0.5 text-[12.5px] text-fg-2">{n.body}</div>}
              <div className="mt-1 text-[11.5px] text-fg-3">{formatRelative(n.created_at)}</div>
            </div>
          );
          return n.link ? (
            <Link key={n.id} href={n.link} onClick={onClose} className="block">
              {body}
            </Link>
          ) : (
            <div key={n.id}>{body}</div>
          );
        })}
      </div>
    </div>
  );
}
