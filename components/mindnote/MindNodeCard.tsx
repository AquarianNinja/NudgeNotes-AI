'use client';

/**
 * Custom @xyflow/react node for MindNote (UF-01). The card body is a real <button>, so every node is
 * keyboard-focusable and Enter/Space opens the side panel (WCAG 2.2 AA); min height ≥ 44px.
 * Kind is always shown as text (never colour alone); pins and speakers are indicated too.
 */
import * as React from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { Pin, Link2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { MindLayout, MindNode, MindTheme } from './types';
import { cardClasses, KIND_LABEL, speakerDot } from './theme';
import { NODE_W } from './layout';

export interface MindNodeData extends Record<string, unknown> {
  node: MindNode;
  label: string;
  theme: MindTheme;
  layout: MindLayout;
  pinned: boolean;
  dimmed: boolean;
  highlighted: boolean;
  selected: boolean;
  speakers: { id: string; label: string; color: number }[];
  onOpen: (id: string) => void;
}

export type MindFlowNode = Node<MindNodeData, 'mind'>;

const hidden: React.CSSProperties = { opacity: 0, width: 1, height: 1, minWidth: 1, minHeight: 1, border: 0, pointerEvents: 'none' };

function MindNodeCardImpl({ data }: NodeProps<MindFlowNode>) {
  const { node, label, theme, layout, pinned, dimmed, highlighted, selected, speakers, onOpen } = data;
  const isRoot = node.kind === 'root';
  const [targetPos, sourcePos] = layout === 'tree' ? [Position.Top, Position.Bottom] : [Position.Left, Position.Right];
  const centred: React.CSSProperties = layout === 'radial' ? { ...hidden, left: '50%', top: '50%' } : hidden;
  const speakerText = speakers.map((s) => s.label).join(', ');
  return (
    <div style={{ width: NODE_W }} className={cn('transition-opacity motion-reduce:transition-none', dimmed && 'opacity-35')}>
      <Handle type="target" position={targetPos} style={centred} isConnectable={false} />
      <button
        type="button"
        onClick={() => onOpen(node.id)}
        aria-pressed={selected}
        aria-label={`${isRoot ? 'Central topic' : KIND_LABEL[node.kind]}: ${label}${pinned ? ', pinned' : ''}${speakerText ? `, speakers ${speakerText}` : ''}${node.evidence.length ? `, ${node.evidence.length} transcript link${node.evidence.length > 1 ? 's' : ''}` : ''}`}
        className={cn(
          'nodrag nopan flex min-h-[64px] w-full flex-col items-start gap-1 rounded-2xl border px-3 py-2 text-left shadow-[var(--shadow-soft)] outline-none transition-[box-shadow] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 focus-visible:ring-offset-canvas',
          cardClasses(theme, node.kind),
          isRoot && 'items-center text-center',
          selected && 'ring-2 ring-accent ring-offset-2 ring-offset-canvas',
          highlighted && !selected && 'ring-2 ring-warning ring-offset-1 ring-offset-canvas',
        )}
      >
        {!isRoot && (
          <span className="flex w-full items-center gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-fg-2">{KIND_LABEL[node.kind]}</span>
            {node.actionItemId && <Link2 className="size-3 text-fg-2" aria-hidden />}
            {node.edited && <span className="text-[10px] text-fg-3">· edited</span>}
            <span className="ml-auto flex items-center gap-1">
              {pinned && <Pin className="size-3.5 text-accent-fg" aria-hidden />}
              {speakers.slice(0, 4).map((s) => (
                <span key={s.id} title={s.label} className={cn('size-2 rounded-full ring-1 ring-surface', speakerDot(s.color))} aria-hidden />
              ))}
            </span>
          </span>
        )}
        <span className={cn('line-clamp-3 break-words', isRoot ? 'font-serif text-[15px] font-semibold' : node.kind === 'topic' ? 'text-[13.5px] font-semibold' : 'text-[13px] font-medium')}>{label}</span>
      </button>
      <Handle type="source" position={sourcePos} style={centred} isConnectable={false} />
    </div>
  );
}

export const MindNodeCard = React.memo(MindNodeCardImpl);
