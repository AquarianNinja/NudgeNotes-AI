'use client';

/** MindNote Timeline (UF-01): every node in the order it came up, with speakers and audio-linked chips. */
import * as React from 'react';
import { Map as MapIcon } from 'lucide-react';
import { Button, EmptyState, Pill } from '@/components/ui';
import { EvidenceChip } from '@/components/notes/EvidenceChip';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { MindNode, MindNoteContent, MindNoteViewDTO } from './types';
import { KIND_LABEL } from './theme';
import { firstEvidenceMs, nodeText } from './useMindNote';

export function TimelineView({
  meetingId,
  content,
  speakers,
  speakerFilter,
  searchMatches,
  onShowOnMap,
}: {
  meetingId: string;
  content: MindNoteContent;
  speakers: MindNoteViewDTO['speakers'];
  speakerFilter: Set<string>;
  searchMatches: Set<string> | null;
  onShowOnMap: (id: string) => void;
}) {
  const items = React.useMemo(
    () =>
      content.nodes
        .filter((n): n is MindNode => n.kind !== 'root')
        .map((n) => ({ n, at: firstEvidenceMs(n) }))
        .sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity)),
    [content.nodes],
  );
  if (!items.length) return <EmptyState title="Nothing on the timeline yet" description="This MindNote has no nodes linked to the transcript." />;
  return (
    <ol className="relative space-y-3 border-l border-divider pl-5" aria-label="MindNote timeline">
      {items.map(({ n, at }) => {
        const dim = (speakerFilter.size > 0 && !n.speakerIds.some((s) => speakerFilter.has(s))) || (!!searchMatches && !searchMatches.has(n.id));
        return (
          <li key={n.id} className={cn('relative', dim && 'opacity-40')}>
            <span className="absolute -left-[26px] top-3 size-2.5 rounded-full border-2 border-surface bg-accent" aria-hidden />
            <div className="rounded-2xl border border-divider bg-surface px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-fg-2">
                <span className="tabular font-medium text-fg">{at != null ? formatClock(at) : '—'}</span>
                <Pill>{KIND_LABEL[n.kind]}</Pill>
                {n.speakerIds.map((s) => (
                  <span key={s}>{speakers[s]?.label ?? 'Unknown speaker'}</span>
                ))}
              </div>
              <p className="mt-1 text-[14.5px] font-medium text-fg">{nodeText(n.label, speakers)}</p>
              {n.detail && <p className="mt-0.5 text-[13px] text-fg-2">{nodeText(n.detail, speakers)}</p>}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {n.evidence[0] && <EvidenceChip meetingId={meetingId} evidence={n.evidence[0]} speakers={speakers} />}
                <Button size="sm" variant="ghost" icon={<MapIcon className="size-4" aria-hidden />} onClick={() => onShowOnMap(n.id)}>
                  Show on map
                </Button>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
