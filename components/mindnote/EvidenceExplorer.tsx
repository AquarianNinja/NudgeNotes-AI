'use client';

/** Evidence Explorer (UF-01): every node with the transcript excerpts that support it; filter by kind and speaker. */
import * as React from 'react';
import { Map as MapIcon } from 'lucide-react';
import { Button, EmptyState, Field, Pill, Select } from '@/components/ui';
import { EvidenceChip } from '@/components/notes/EvidenceChip';
import type { MindNodeKind, MindNoteContent, MindNoteViewDTO } from './types';
import { KIND_LABEL } from './theme';
import { nodeText } from './useMindNote';

export function EvidenceExplorer({
  meetingId,
  content,
  view,
  searchMatches,
  onShowOnMap,
}: {
  meetingId: string;
  content: MindNoteContent;
  view: MindNoteViewDTO;
  searchMatches: Set<string> | null;
  onShowOnMap: (id: string) => void;
}) {
  const [kind, setKind] = React.useState<MindNodeKind | 'all'>('all');
  const [speaker, setSpeaker] = React.useState<string>('all');
  const ids = { kind: React.useId(), speaker: React.useId() };
  const speakerIds = React.useMemo(() => [...new Set(content.nodes.flatMap((n) => n.speakerIds))], [content.nodes]);
  const kinds = React.useMemo(() => [...new Set(content.nodes.filter((n) => n.kind !== 'root').map((n) => n.kind))], [content.nodes]);
  const nodes = content.nodes.filter(
    (n) =>
      n.kind !== 'root' &&
      n.evidence.length > 0 &&
      (kind === 'all' || n.kind === kind) &&
      (speaker === 'all' || n.speakerIds.includes(speaker) || n.evidence.some((e) => e.speakerId === speaker)) &&
      (!searchMatches || searchMatches.has(n.id)),
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <Field label="Kind" htmlFor={ids.kind}>
          <Select id={ids.kind} value={kind} onChange={(e) => setKind(e.target.value as MindNodeKind | 'all')}>
            <option value="all">All kinds</option>
            {kinds.map((k) => (
              <option key={k} value={k}>
                {KIND_LABEL[k]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Speaker" htmlFor={ids.speaker}>
          <Select id={ids.speaker} value={speaker} onChange={(e) => setSpeaker(e.target.value)}>
            <option value="all">All speakers</option>
            {speakerIds.map((s) => (
              <option key={s} value={s}>
                {view.speakers[s]?.label ?? 'Unknown speaker'}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <p className="text-[13px] text-fg-2" aria-live="polite">
        {nodes.length} node{nodes.length === 1 ? '' : 's'} with transcript evidence
      </p>
      {!nodes.length ? (
        <EmptyState title="No matching evidence" description="Change the filters to see more nodes." />
      ) : (
        <ul className="space-y-3">
          {nodes.map((n) => (
            <li key={n.id} className="rounded-[20px] border border-divider bg-surface p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <Pill>{KIND_LABEL[n.kind]}</Pill>
                  <p className="mt-1.5 text-[14.5px] font-semibold text-fg">{nodeText(n.label, view.speakers)}</p>
                </div>
                <Button size="sm" variant="ghost" icon={<MapIcon className="size-4" aria-hidden />} onClick={() => onShowOnMap(n.id)}>
                  Show on map
                </Button>
              </div>
              <ul className="mt-3 space-y-2">
                {n.evidence.map((e) => (
                  <li key={`${e.segKey}-${e.startMs}`} className="flex flex-col gap-1 rounded-xl bg-surface-2 px-3 py-2 sm:flex-row sm:items-start sm:gap-3">
                    <EvidenceChip meetingId={meetingId} evidence={e} speakers={view.speakers} className="shrink-0" />
                    <p className="text-[13.5px] text-fg">{view.excerpts[e.segKey]?.text ?? <span className="text-fg-3">Excerpt not available in this transcript version.</span>}</p>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
