'use client';

import * as React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Library, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { Card, Chip, EmptyState, Input, Pill, Skeleton } from '@/components/ui';
import { dayGroupLabel, formatDuration } from '@/lib/format';

interface Item {
  id: string;
  title: string;
  titleSource: string;
  source: string;
  status: string;
  startedAt: number | null;
  durationMs: number;
  tags: string[];
}

/** Source filter values (APP02-F020). "Browser" is added for web recordings — flagged as a GR-01 question. */
const SOURCES = [
  { value: 'browser', label: 'Browser' },
  { value: 'phone', label: 'Phone' },
  { value: 'desktop', label: 'Desktop' },
  { value: 'bot', label: 'Bot' },
  { value: 'watch', label: 'Watch' },
  { value: 'imported', label: 'Imported file' },
  { value: 'migrated', label: 'Migrated' },
];

const STATUS: Record<string, { label: string; tone: 'neutral' | 'progress' | 'success' | 'warning' | 'danger' }> = {
  recording: { label: 'Recording', tone: 'progress' },
  uploading: { label: 'Uploading', tone: 'progress' },
  processing: { label: 'Processing', tone: 'progress' },
  transcribing: { label: 'Transcribing', tone: 'progress' },
  awaiting_device_transcription: { label: 'Transcribe on device', tone: 'warning' },
  transcript_ready: { label: 'Transcript ready', tone: 'success' },
  generating_notes: { label: 'Generating notes', tone: 'progress' },
  notes_ready: { label: 'Notes ready', tone: 'success' },
  failed: { label: 'Needs attention', tone: 'danger' },
};

export function MeetingsLibrary() {
  const [q, setQ] = React.useState('');
  const [sources, setSources] = React.useState<string[]>([]);
  const [debounced, setDebounced] = React.useState('');
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 250);
    return () => clearTimeout(t);
  }, [q]);
  const params = new URLSearchParams();
  if (debounced) params.set('q', debounced);
  sources.forEach((s) => params.append('source', s));
  const query = useQuery({ queryKey: ['meetings', debounced, sources], queryFn: () => api<{ items: Item[] }>(`/api/meetings?${params}`) });

  const groups = React.useMemo(() => {
    const out = new Map<string, Item[]>();
    for (const m of query.data?.items ?? []) {
      const label = m.startedAt ? dayGroupLabel(m.startedAt) : 'Not yet recorded';
      if (!out.has(label)) out.set(label, []);
      out.get(label)!.push(m);
    }
    return [...out.entries()];
  }, [query.data]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" aria-hidden />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by title" aria-label="Filter meetings by title" className="pl-10" />
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by source">
          {SOURCES.map((s) => (
            <Chip
              key={s.value}
              selected={sources.includes(s.value)}
              onClick={() => setSources((cur) => (cur.includes(s.value) ? cur.filter((x) => x !== s.value) : [...cur, s.value]))}
            >
              {s.label}
            </Chip>
          ))}
          <Link href="/shared" className="inline-flex h-9 items-center rounded-full border border-divider bg-surface px-3.5 text-[13px] font-medium hover:bg-surface-2">
            Shared with me
          </Link>
        </div>
        <p className="text-[12.5px] text-fg-2">
          Looking for words inside transcripts and notes? Use{' '}
          <Link href="/search" className="text-accent-fg underline">
            search
          </Link>
          .
        </p>
      </div>

      {query.isLoading && (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-[72px] w-full" />
          ))}
        </div>
      )}
      {query.data && query.data.items.length === 0 && (
        <EmptyState icon={<Library className="size-5" />} title={debounced || sources.length ? 'No meetings match' : 'No meetings yet'} description="Record in your browser, import a file or send a bot to a calendar meeting." />
      )}
      {groups.map(([label, items]) => (
        <section key={label} aria-label={label} className="flex flex-col gap-2">
          <h2 className="label-caps px-1">{label}</h2>
          {items.map((m) => {
            const st = STATUS[m.status];
            return (
              <Link key={m.id} href={`/meetings/${m.id}`} className="block rounded-[20px] focus-visible:outline-offset-4">
                <Card className="flex items-center justify-between gap-3 px-5 py-4 transition-colors hover:bg-surface-2">
                  <div className="min-w-0">
                    <div className="truncate text-[15px] font-medium">{m.title}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-fg-2">
                      <span>{m.startedAt ? new Intl.DateTimeFormat(undefined, { timeStyle: 'short' }).format(new Date(m.startedAt)) : ''}</span>
                      {m.durationMs > 0 && <span>· {formatDuration(m.durationMs)}</span>}
                      <span>· {SOURCES.find((s) => s.value === m.source)?.label ?? m.source}</span>
                      {m.tags.slice(0, 3).map((t) => (
                        <span key={t}>· #{t}</span>
                      ))}
                    </div>
                  </div>
                  {st && <Pill tone={st.tone}>{st.label}</Pill>}
                </Card>
              </Link>
            );
          })}
        </section>
      ))}
    </div>
  );
}
