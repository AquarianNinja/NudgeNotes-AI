'use client';

/**
 * Discussion Evolution — Decision Evolution core view (UF-01.2): proposal → alternatives → objections →
 * clarifications → decision, each step with evidence. "Unresolved" is shown ONLY when the meeting stated it
 * was left open (outcome 'unresolved' with evidence); otherwise "No decision recorded in transcript".
 */
import * as React from 'react';
import { Map as MapIcon } from 'lucide-react';
import { Button, EmptyState, Pill } from '@/components/ui';
import { EvidenceList } from '@/components/notes/EvidenceChip';
import { cn } from '@/lib/cn';
import type { DiscussionEvolution, EvolutionStage, MindNoteContent, MindNoteViewDTO } from './types';
import { nodeText } from './useMindNote';

const STAGE_LABEL: Record<EvolutionStage, string> = {
  proposal: 'Proposal',
  alternative: 'Alternative',
  objection: 'Objection',
  clarification: 'Clarification',
  decision: 'Decision',
};
const STAGE_DOT: Record<EvolutionStage, string> = {
  proposal: 'bg-lavender',
  alternative: 'bg-sky',
  objection: 'bg-rose',
  clarification: 'bg-sand',
  decision: 'bg-mint',
};

export function OutcomePill({ outcome }: { outcome: DiscussionEvolution['outcome'] }) {
  if (outcome === 'decided') return <Pill tone="success">Decided</Pill>;
  if (outcome === 'unresolved') return <Pill tone="warning">Unresolved (stated in meeting)</Pill>;
  return <Pill>No decision recorded in transcript</Pill>;
}

export function EvolutionView({ meetingId, content, view, onShowOnMap }: { meetingId: string; content: MindNoteContent; view: MindNoteViewDTO; onShowOnMap: (id: string) => void }) {
  if (!content.evolutions.length) {
    return <EmptyState title="No discussion evolution found" description="No proposal, objection or decision sequence could be linked to the transcript for this meeting. Nothing is invented." />;
  }
  return (
    <div className="space-y-4">
      {content.evolutions.map((e) => (
        <section key={e.id} aria-labelledby={`evo-${e.id}`} className="rounded-[20px] border border-divider bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h3 id={`evo-${e.id}`} className="text-[15.5px] font-semibold text-fg">
              {nodeText(e.topic, view.speakers)}
            </h3>
            <div className="flex items-center gap-2">
              <OutcomePill outcome={e.outcome} />
              {e.nodeId && (
                <Button size="sm" variant="ghost" icon={<MapIcon className="size-4" aria-hidden />} onClick={() => onShowOnMap(e.nodeId!)}>
                  Show on map
                </Button>
              )}
            </div>
          </div>
          <ol className="mt-4 space-y-0">
            {e.steps.map((s, i) => (
              <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
                {i < e.steps.length - 1 && <span className="absolute left-[7px] top-5 h-[calc(100%-12px)] w-px bg-divider" aria-hidden />}
                <span className={cn('mt-1 size-4 shrink-0 rounded-full border-2 border-surface ring-1 ring-divider-strong', STAGE_DOT[s.stage])} aria-hidden />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-fg-2">
                    <span className="font-semibold uppercase tracking-wide text-fg">{STAGE_LABEL[s.stage]}</span>
                    {s.speakerId && <span>{view.speakers[s.speakerId]?.label ?? 'Unknown speaker'}</span>}
                  </div>
                  <p className="mt-0.5 text-[14px] text-fg">{nodeText(s.text, view.speakers)}</p>
                  <div className="mt-1.5">
                    <EvidenceList meetingId={meetingId} evidence={s.evidence} speakers={view.speakers} />
                  </div>
                </div>
              </li>
            ))}
          </ol>
          {e.outcome === 'unresolved' && e.outcomeEvidence.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-divider pt-3 text-[13px] text-fg-2">
              Left open in the meeting:
              <EvidenceList meetingId={meetingId} evidence={e.outcomeEvidence} speakers={view.speakers} />
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
