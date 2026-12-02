/**
 * MindNote layouts (UF-01 "interactive map — layouts"). Pure: d3-hierarchy tidy trees for three layouts
 * (horizontal left→right, top-down tree, radial). Used by the interactive map (@xyflow/react) and by the
 * static SVG/PNG/PDF exporters, so what you export is what you see. Coordinates are node CENTRES.
 */
import { hierarchy, tree, type HierarchyNode } from 'd3-hierarchy';
import type { MindLayout, MindNode, MindNoteContent } from './types';

export const NODE_W = 208;
export const NODE_H = 72;

export interface LayoutNode {
  id: string;
  parentId: string | null;
  x: number;
  y: number;
  depth: number;
}

export interface LayoutEdge {
  id: string;
  source: string;
  target: string;
}

export interface LayoutResult {
  layout: MindLayout;
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  bounds: { minX: number; minY: number; maxX: number; maxY: number; width: number; height: number };
}

const firstMs = (n: MindNode) => (n.evidence.length ? Math.min(...n.evidence.map((e) => e.startMs)) : Number.MAX_SAFE_INTEGER);

export function rootOf(content: MindNoteContent): MindNode | undefined {
  return content.nodes.find((n) => n.id === content.rootId) ?? content.nodes.find((n) => n.kind === 'root') ?? content.nodes[0];
}

/**
 * Parent → ordered children, reachable from the root only (cycle-safe). Orphans (unknown parent) hang off
 * the root so nothing the server kept is silently lost. Children are ordered by first evidence time.
 */
export function buildChildren(content: MindNoteContent): Map<string, MindNode[]> {
  const root = rootOf(content);
  const out = new Map<string, MindNode[]>();
  if (!root) return out;
  const ids = new Set(content.nodes.map((n) => n.id));
  const byParent = new Map<string, MindNode[]>();
  for (const n of content.nodes) {
    if (n.id === root.id) continue;
    const p = n.parentId && ids.has(n.parentId) && n.parentId !== n.id ? n.parentId : root.id;
    byParent.set(p, [...(byParent.get(p) ?? []), n]);
  }
  for (const list of byParent.values()) list.sort((a, b) => firstMs(a) - firstMs(b) || a.label.localeCompare(b.label));
  const visited = new Set<string>([root.id]);
  const queue = [root.id];
  while (queue.length) {
    const id = queue.shift()!;
    const kids = (byParent.get(id) ?? []).filter((c) => !visited.has(c.id));
    for (const k of kids) {
      visited.add(k.id);
      queue.push(k.id);
    }
    out.set(id, kids);
  }
  // Nodes not reachable (e.g. inside a broken cycle) attach to the root.
  const stray = content.nodes.filter((n) => !visited.has(n.id));
  if (stray.length) out.set(root.id, [...(out.get(root.id) ?? []), ...stray]);
  for (const s of stray) if (!out.has(s.id)) out.set(s.id, []);
  return out;
}

export function layoutMindNote(content: MindNoteContent, layout: MindLayout, opts: { nodeW?: number; nodeH?: number } = {}): LayoutResult {
  const w = opts.nodeW ?? NODE_W;
  const h = opts.nodeH ?? NODE_H;
  const root = rootOf(content);
  const empty: LayoutResult = { layout, nodes: [], edges: [], bounds: { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 } };
  if (!root) return empty;
  const kids = buildChildren(content);
  const hRoot: HierarchyNode<MindNode> = hierarchy(root, (n) => kids.get(n.id) ?? []);
  const positions = new Map<string, { x: number; y: number }>();

  if (layout === 'horizontal') {
    tree<MindNode>().nodeSize([h + 28, w + 96])(hRoot);
    hRoot.each((d) => positions.set(d.data.id, { x: (d as unknown as { y: number }).y, y: (d as unknown as { x: number }).x }));
  } else if (layout === 'tree') {
    tree<MindNode>()
      .nodeSize([w + 32, h + 84])
      .separation((a, b) => (a.parent === b.parent ? 1 : 1.25))(hRoot);
    hRoot.each((d) => positions.set(d.data.id, { x: (d as unknown as { x: number }).x, y: (d as unknown as { y: number }).y }));
  } else {
    const depth = Math.max(1, hRoot.height);
    const radius = depth * (w * 0.8 + 70);
    tree<MindNode>()
      .size([2 * Math.PI, radius])
      .separation((a, b) => (a.parent === b.parent ? 1 : 2) / Math.max(1, a.depth))(hRoot);
    hRoot.each((d) => {
      const angle = (d as unknown as { x: number }).x - Math.PI / 2;
      const r = (d as unknown as { y: number }).y;
      positions.set(d.data.id, { x: r * Math.cos(angle), y: r * Math.sin(angle) });
    });
  }

  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];
  hRoot.each((d) => {
    const p = positions.get(d.data.id)!;
    nodes.push({ id: d.data.id, parentId: d.parent?.data.id ?? null, x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10, depth: d.depth });
    if (d.parent) edges.push({ id: `t-${d.parent.data.id}-${d.data.id}`, source: d.parent.data.id, target: d.data.id });
  });
  const xs = nodes.map((n) => n.x);
  const ys = nodes.map((n) => n.y);
  const minX = Math.min(...xs) - w / 2;
  const maxX = Math.max(...xs) + w / 2;
  const minY = Math.min(...ys) - h / 2;
  const maxY = Math.max(...ys) + h / 2;
  return { layout, nodes, edges, bounds: { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY } };
}
