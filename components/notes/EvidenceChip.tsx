'use client';

/**
 * Evidence chips (APP01-F039 "link notes to transcript segments"; UF-01 audio-linked nodes): each chip jumps
 * to the transcript (and its audio player) at the cited moment — /meetings/[id]/transcript?t=<ms>.
 */
import Link from 'next/link';
import { Play } from 'lucide-react';
import type { Evidence } from '@/lib/contracts';
import { formatClock } from '@/lib/format';
import { cn } from '@/lib/cn';

export function transcriptHref(meetingId: string, ms: number) {
  return `/meetings/${meetingId}/transcript?t=${Math.max(0, Math.round(ms))}`;
}

export function EvidenceChip({
  meetingId,
  evidence,
  speakers,
  className,
}: {
  meetingId: string;
  evidence: Evidence;
  speakers?: Record<string, { label: string }>;
  className?: string;
}) {
  const who = evidence.speakerId ? speakers?.[evidence.speakerId]?.label : undefined;
  const at = formatClock(evidence.startMs);
  return (
    <Link
      href={transcriptHref(meetingId, evidence.startMs)}
      aria-label={`Jump to transcript at ${at}${who ? `, ${who}` : ''}`}
      className={cn(
        'inline-flex h-7 items-center gap-1 rounded-full border border-divider bg-surface-2 px-2 text-[12px] font-medium tabular text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg',
        className,
      )}
    >
      <Play className="size-3" aria-hidden />
      {at}
      {who && <span className="max-w-28 truncate text-fg-3">· {who}</span>}
    </Link>
  );
}

export function EvidenceList({ meetingId, evidence, speakers, max = 3 }: { meetingId: string; evidence: Evidence[]; speakers?: Record<string, { label: string }>; max?: number }) {
  if (!evidence.length) return null;
  const shown = evidence.slice(0, max);
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      {shown.map((e) => (
        <EvidenceChip key={`${e.segKey}-${e.startMs}`} meetingId={meetingId} evidence={e} speakers={speakers} />
      ))}
      {evidence.length > max && <span className="text-[12px] text-fg-3">+{evidence.length - max}</span>}
    </span>
  );
}
