'use client';

import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Lock, Send, Cloud, HardDrive } from 'lucide-react';
import { api } from '@/lib/api';
import { Button, Textarea } from '@/components/ui';
import { queueThought } from '@/client/offline/actions';
import { Kbd, TimelineStamp } from './shared';

/**
 * In-recorder My Thoughts box (X-07 personal-notes store, kind `my_thought`, timestamped to the
 * moment you started typing). Private to the owner; the Office Diary module owns the diary itself.
 */
interface LocalThought {
  id: string;
  body: string;
  tMs: number | null;
  synced: boolean;
}

export function ThoughtsPanel({ recKey, sessionId, nowMs }: { recKey: string; sessionId: string | null; nowMs: () => number }) {
  const [text, setText] = React.useState('');
  const [startedAt, setStartedAt] = React.useState<number | null>(null);
  const [local, setLocal] = React.useState<LocalThought[]>([]);
  const [saving, setSaving] = React.useState(false);
  const server = useQuery({
    queryKey: ['recording-thoughts', sessionId],
    enabled: !!sessionId,
    queryFn: () => api<{ thoughts: { id: string; body: string; tMs: number | null }[] }>(`/api/recordings/${sessionId}/thoughts`),
    refetchInterval: 20_000,
  });
  const merged = React.useMemo(() => {
    const serverItems = (server.data?.thoughts ?? []).map((t) => ({ ...t, synced: true }));
    const pending = local.filter((l) => !serverItems.some((s) => s.body === l.body && s.tMs === l.tMs));
    return [...serverItems, ...pending].sort((a, b) => (a.tMs ?? 0) - (b.tMs ?? 0));
  }, [server.data, local]);

  async function add() {
    const body = text.trim();
    if (!body) return;
    setSaving(true);
    const tMs = startedAt ?? nowMs();
    try {
      const id = await queueThought(recKey, body, tMs);
      setLocal((x) => [...x, { id, body, tMs, synced: false }]);
      setText('');
      setStartedAt(null);
      setTimeout(() => void server.refetch(), 1500);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-1.5 text-[12.5px] text-fg-2">
        <Lock className="size-3.5" aria-hidden /> Only you can see your thoughts.
      </p>
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void add();
        }}
      >
        <label htmlFor="thought-input" className="sr-only">
          Add a private thought
        </label>
        <Textarea
          id="thought-input"
          rows={3}
          maxLength={20_000}
          placeholder="A private thought, linked to this moment…"
          value={text}
          onChange={(e) => {
            if (!text && e.target.value) setStartedAt(nowMs());
            setText(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void add();
            }
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] text-fg-3">
            <Kbd>Ctrl</Kbd> + <Kbd>Enter</Kbd> to add
          </span>
          <Button type="submit" size="sm" variant="primary" disabled={!text.trim()} loading={saving} icon={<Send className="size-4" aria-hidden />}>
            Add thought
          </Button>
        </div>
      </form>
      {merged.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Thoughts in this meeting">
          {merged.map((t) => (
            <li key={t.id} className="rounded-2xl bg-surface-2 px-3.5 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <TimelineStamp ms={t.tMs} />
                {t.synced ? <Cloud className="size-3.5 text-fg-3" aria-label="Saved" /> : <HardDrive className="size-3.5 text-fg-3" aria-label="Saved on this device" />}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-[14px] text-fg">{t.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
