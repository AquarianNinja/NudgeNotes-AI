'use client';

/**
 * Presentation mode (UF-01): full-screen slides stepping through the top-level topics and their children.
 * Keyboard: ←/→ (or PageUp/PageDown, Space) to move, Escape to exit. Focus is trapped while open and
 * returned afterwards; the slide counter is announced (aria-live).
 */
import * as React from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { IconButton, Pill } from '@/components/ui';
import { EvidenceList } from '@/components/notes/EvidenceChip';
import type { MindNode, MindNoteContent, MindNoteViewDTO } from './types';
import { buildChildren, rootOf } from './layout';
import { KIND_LABEL } from './theme';
import { nodeText } from './useMindNote';

export function PresentationMode({ meetingId, content, speakers, onClose }: { meetingId: string; content: MindNoteContent; speakers: MindNoteViewDTO['speakers']; onClose: () => void }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const kids = React.useMemo(() => buildChildren(content), [content]);
  const root = rootOf(content);
  const topics = root ? (kids.get(root.id) ?? []) : [];
  const total = topics.length + 1;
  const [i, setI] = React.useState(0);

  React.useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    el?.focus();
    el?.requestFullscreen?.().catch(() => undefined);
    return () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
      prev?.focus?.();
    };
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && e.target === ref.current)) {
      e.preventDefault();
      setI((x) => Math.min(total - 1, x + 1));
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      setI((x) => Math.max(0, x - 1));
    } else if (e.key === 'Tab' && ref.current) {
      const f = [...ref.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])')];
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  const renderList = (nodes: MindNode[], depth: number): React.ReactNode =>
    nodes.length ? (
      <ul className={depth === 0 ? 'mt-6 space-y-4' : 'mt-2 space-y-2 border-l border-divider pl-4'}>
        {nodes.map((n) => (
          <li key={n.id}>
            <div className="flex flex-wrap items-center gap-2">
              {n.kind !== 'point' && n.kind !== 'subtopic' && <Pill>{KIND_LABEL[n.kind]}</Pill>}
              <span className={depth === 0 ? 'text-[20px] font-medium text-fg sm:text-[24px]' : 'text-[16px] text-fg sm:text-[18px]'}>{nodeText(n.label, speakers)}</span>
              {depth === 0 && <EvidenceList meetingId={meetingId} evidence={n.evidence} speakers={speakers} max={1} />}
            </div>
            {depth < 1 && renderList(kids.get(n.id) ?? [], depth + 1)}
          </li>
        ))}
      </ul>
    ) : null;

  const topic = i > 0 ? topics[i - 1] : null;
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label="MindNote presentation" tabIndex={-1} onKeyDown={onKey} className="fixed inset-0 z-[95] flex flex-col bg-canvas text-fg outline-none">
      <div className="flex items-center justify-between gap-3 border-b border-divider px-4 py-3 sm:px-8">
        <span className="label-caps" aria-live="polite">
          Slide {i + 1} of {total}
        </span>
        <IconButton label="Exit presentation" onClick={onClose}>
          <X className="size-4" />
        </IconButton>
      </div>
      <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-16 sm:py-12">
        {topic ? (
          <div className="mx-auto max-w-4xl">
            <div className="label-caps">{KIND_LABEL[topic.kind]}</div>
            <h2 className="mt-2 font-serif text-[30px] font-semibold leading-tight sm:text-[40px]">{nodeText(topic.label, speakers)}</h2>
            {topic.detail && <p className="mt-3 text-[17px] text-fg-2">{nodeText(topic.detail, speakers)}</p>}
            {renderList(kids.get(topic.id) ?? [], 0)}
          </div>
        ) : (
          <div className="mx-auto max-w-4xl">
            <div className="label-caps">MindNote</div>
            <h2 className="mt-2 font-serif text-[32px] font-semibold leading-tight sm:text-[44px]">{nodeText(root?.label ?? content.centralTopic, speakers)}</h2>
            {renderList(topics, 1)}
          </div>
        )}
      </div>
      <div className="flex items-center justify-center gap-3 border-t border-divider px-4 py-3">
        <IconButton label="Previous slide" disabled={i === 0} onClick={() => setI((x) => Math.max(0, x - 1))}>
          <ChevronLeft className="size-5" />
        </IconButton>
        <IconButton label="Next slide" disabled={i === total - 1} onClick={() => setI((x) => Math.min(total - 1, x + 1))}>
          <ChevronRight className="size-5" />
        </IconButton>
      </div>
    </div>
  );
}
