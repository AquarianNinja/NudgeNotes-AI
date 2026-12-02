'use client';

/**
 * Interactive mind map (UF-01) on @xyflow/react 13 with d3-hierarchy layouts (radial / top-down / left-right).
 * Tree edges are solid; topic relationships are drawn between branches — "stated" solid, "suggested" dashed
 * and labelled as an AI suggestion. Colours come from design tokens only (xyflow CSS variables are pointed
 * at our tokens), so light and dark themes both work.
 */
import '@xyflow/react/dist/style.css';
import * as React from 'react';
import { Background, BackgroundVariant, Controls, MarkerType, ReactFlow, ReactFlowProvider, useReactFlow, type Edge } from '@xyflow/react';
import type { MindLayout, MindNoteContent, MindTheme } from './types';
import { layoutMindNote } from './layout';
import { MindNodeCard, type MindFlowNode } from './MindNodeCard';
import { nodeText } from './useMindNote';

const nodeTypes = { mind: MindNodeCard };

const FLOW_VARS = {
  '--xy-background-color': 'var(--canvas)',
  '--xy-background-pattern-dots-color': 'var(--divider-strong)',
  '--xy-edge-stroke': 'var(--divider-strong)',
  '--xy-edge-stroke-width': '1.5',
  '--xy-edge-label-background-color': 'var(--surface)',
  '--xy-edge-label-color': 'var(--fg-2)',
  '--xy-controls-button-background-color': 'var(--surface)',
  '--xy-controls-button-background-color-hover': 'var(--surface-2)',
  '--xy-controls-button-color': 'var(--fg)',
  '--xy-controls-button-color-hover': 'var(--fg)',
  '--xy-controls-button-border-color': 'var(--divider)',
  '--xy-controls-box-shadow': 'var(--shadow-soft)',
  '--xy-attribution-background-color': 'var(--surface)',
  '--xy-node-background-color': 'transparent',
  '--xy-node-border': '0',
  '--xy-node-boxshadow-selected': 'none',
} as React.CSSProperties;

export interface MindMapCanvasProps {
  content: MindNoteContent;
  layout: MindLayout;
  theme: MindTheme;
  speakers: Record<string, { label: string; color: number }>;
  pinnedIds: Set<string>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  speakerFilter: Set<string>;
  searchMatches: Set<string> | null;
  reducedMotion: boolean;
  /** Changing this number re-fits the view (e.g. after entering full screen). */
  fitSignal?: number;
  className?: string;
}

function Inner(p: MindMapCanvasProps) {
  const flow = useReactFlow();
  const { content, layout, theme, speakers, pinnedIds, selectedId, onSelect, speakerFilter, searchMatches } = p;
  // Selections made on the map itself are already visible: only re-centre for "Show on map" requests.
  const fromMap = React.useRef(false);
  const openFromMap = React.useCallback(
    (id: string) => {
      fromMap.current = true;
      onSelect(id);
    },
    [onSelect],
  );

  const laidOut = React.useMemo(() => layoutMindNote(content, layout), [content, layout]);

  const nodes: MindFlowNode[] = React.useMemo(() => {
    const byId = new Map(content.nodes.map((n) => [n.id, n]));
    return laidOut.nodes
      .map((ln) => {
        const n = byId.get(ln.id);
        if (!n) return null;
        const involved = !speakerFilter.size || n.kind === 'root' || n.speakerIds.some((s) => speakerFilter.has(s)) || n.evidence.some((e) => e.speakerId && speakerFilter.has(e.speakerId));
        const node: MindFlowNode = {
          id: n.id,
          type: 'mind',
          position: { x: ln.x, y: ln.y },
          data: {
            node: n,
            label: nodeText(n.label, speakers),
            theme,
            layout,
            pinned: pinnedIds.has(n.id),
            dimmed: !involved || (!!searchMatches && n.kind !== 'root' && !searchMatches.has(n.id)),
            highlighted: !!searchMatches?.has(n.id),
            selected: selectedId === n.id,
            speakers: n.speakerIds.map((id) => ({ id, label: speakers[id]?.label ?? 'Unknown speaker', color: speakers[id]?.color ?? 0 })),
            onOpen: openFromMap,
          },
          draggable: false,
          selectable: false,
          focusable: false,
        };
        return node;
      })
      .filter((x): x is MindFlowNode => !!x);
  }, [laidOut, content.nodes, speakers, theme, layout, pinnedIds, selectedId, openFromMap, speakerFilter, searchMatches]);

  const edges: Edge[] = React.useMemo(() => {
    const type = layout === 'horizontal' ? 'default' : layout === 'tree' ? 'smoothstep' : 'straight';
    const tree: Edge[] = laidOut.edges.map((e) => ({ id: e.id, source: e.source, target: e.target, type, focusable: false, selectable: false }));
    const ids = new Set(laidOut.nodes.map((n) => n.id));
    const rel: Edge[] = content.relationships
      .filter((r) => ids.has(r.fromId) && ids.has(r.toId))
      .map((r) => ({
        id: `rel-${r.id}`,
        source: r.fromId,
        target: r.toId,
        type: 'straight',
        focusable: false,
        selectable: false,
        label: r.kind === 'suggested' ? `Suggested${r.label ? `: ${nodeText(r.label, speakers)}` : ''}` : nodeText(r.label ?? 'Stated link', speakers),
        style: { stroke: 'var(--accent)', strokeWidth: 1.5, strokeDasharray: r.kind === 'suggested' ? '6 5' : undefined, opacity: 0.75 },
        labelStyle: { fill: 'var(--fg-2)', fontSize: 11 },
        labelBgStyle: { fill: 'var(--surface)' },
        markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--accent)' },
        ariaLabel: `${r.kind === 'stated' ? 'Stated' : 'Suggested'} relationship`,
      }));
    return [...tree, ...rel];
  }, [laidOut, layout, content.relationships, speakers]);

  // Re-fit when the layout changes or the container size mode changes.
  React.useEffect(() => {
    const t = setTimeout(() => void flow.fitView({ padding: 0.15, duration: p.reducedMotion ? 0 : 300 }), 30);
    return () => clearTimeout(t);
  }, [flow, layout, p.fitSignal, p.reducedMotion, laidOut.nodes.length]);

  // Keep the selected node in view (e.g. "Show on map" from Timeline or My Pins).
  React.useEffect(() => {
    if (!selectedId) return;
    if (fromMap.current) {
      fromMap.current = false;
      return;
    }
    const ln = laidOut.nodes.find((n) => n.id === selectedId);
    if (ln) void flow.setCenter(ln.x, ln.y, { zoom: Math.max(flow.getZoom(), 0.9), duration: p.reducedMotion ? 0 : 300 });
  }, [selectedId, laidOut, flow, p.reducedMotion]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      nodeOrigin={[0.5, 0.5]}
      nodesDraggable={false}
      nodesConnectable={false}
      nodesFocusable={false}
      edgesFocusable={false}
      elementsSelectable={false}
      onPaneClick={() => onSelect(null)}
      minZoom={0.1}
      maxZoom={2}
      fitView
      fitViewOptions={{ padding: 0.15 }}
      style={FLOW_VARS}
      aria-label="MindNote mind map"
      className={p.className}
    >
      <Background variant={BackgroundVariant.Dots} gap={22} size={1} />
      <Controls showInteractive={false} position="bottom-left" aria-label="Map zoom controls" />
    </ReactFlow>
  );
}

export function MindMapCanvas(props: MindMapCanvasProps) {
  return (
    <ReactFlowProvider>
      <Inner {...props} />
    </ReactFlowProvider>
  );
}
