import { describe, expect, it } from 'vitest';
import type { MindNoteContent, MindNode } from '@/components/mindnote/types';
import { buildChildren, layoutMindNote } from '@/components/mindnote/layout';
import { escapeXml, toFreeMind, toMarkdown, toOpml, toSvg, wrapText } from '@/components/mindnote/exporters';

const ev = (segKey: string, startMs: number) => ({ segKey, startMs, endMs: startMs + 4000, speakerId: 'spk-1' });
const node = (id: string, parentId: string | null, kind: MindNode['kind'], label: string, evidence = [ev(`s-${id}`, 1000 * id.length)]): MindNode => ({
  id,
  parentId,
  kind,
  label,
  detail: null,
  evidence,
  speakerIds: ['spk-1'],
  actionItemId: null,
});

function sample(): MindNoteContent {
  return {
    templateId: 't1',
    templateVersionId: 'tv1',
    templateName: 'Topic map',
    sourceTranscriptVersionId: 'v1',
    engine: 'test',
    generatedAt: 0,
    centralTopic: 'Q3 planning',
    rootId: 'root',
    nodes: [
      node('root', null, 'root', 'Q3 planning', []),
      node('a', 'root', 'topic', 'Budget <&"> review'),
      node('a1', 'a', 'decision', 'Approve vendor {{speaker:spk-1}} proposed'),
      node('a2', 'a', 'action', 'Send figures by Friday'),
      node('b', 'root', 'topic', 'Hiring'),
      node('b1', 'b', 'question', "Who owns the 'interview' loop?"),
      node('c', 'root', 'risk', 'Timeline slip'),
      { ...node('orphan', 'missing-parent', 'point', 'Orphaned point'), detail: 'Detail with <tag>' },
    ],
    relationships: [{ id: 'r1', fromId: 'a2', toId: 'b1', kind: 'suggested', label: 'depends on', evidence: [] }],
    evolutions: [
      {
        id: 'e1',
        topic: 'Vendor choice',
        nodeId: 'a1',
        steps: [
          { stage: 'proposal', text: 'Use vendor A', evidence: [ev('s1', 1000)], speakerId: 'spk-1' },
          { stage: 'decision', text: 'Vendor A approved', evidence: [ev('s2', 9000)], speakerId: 'spk-1' },
        ],
        outcome: 'decided',
        outcomeEvidence: [],
      },
    ],
    layout: 'horizontal',
    theme: 'calm',
  };
}

const labelFor = (id: string) => (id === 'spk-1' ? 'Speaker 1' : undefined);

/** Minimal well-formedness check: every element opened is closed in order (no DOMParser in node). */
function assertBalancedXml(xml: string) {
  const body = xml.replace(/<\?xml[^>]*\?>/, '').replace(/<!--[\s\S]*?-->/g, '');
  const stack: string[] = [];
  const re = /<(\/?)([A-Za-z_][\w.:-]*)((?:\s+[\w.:-]+="[^"<]*")*)\s*(\/?)>/g;
  let m: RegExpExecArray | null;
  let consumed = '';
  let last = 0;
  while ((m = re.exec(body))) {
    consumed += body.slice(last, m.index);
    last = m.index + m[0].length;
    const [, closing, name, , selfClosing] = m;
    if (closing) expect(stack.pop()).toBe(name);
    else if (!selfClosing) stack.push(name);
  }
  consumed += body.slice(last);
  expect(stack).toEqual([]);
  // Text between tags must not contain raw markup characters.
  expect(consumed).not.toMatch(/[<>]/);
  expect(consumed.replace(/&(lt|gt|amp|quot|apos|#\d+);/g, '')).not.toContain('&');
}

describe('[UF-01] MindNote exporters', () => {
  it('builds a cycle-safe tree and keeps orphans under the central topic', () => {
    const c = sample();
    c.nodes.push({ ...node('x', 'y', 'point', 'Cycle X') }, { ...node('y', 'x', 'point', 'Cycle Y') });
    const kids = buildChildren(c);
    const all = [...kids.values()].flat().map((n) => n.id);
    expect(new Set(all).size).toBe(all.length);
    for (const id of ['a', 'b', 'c', 'orphan', 'x', 'y']) expect(all).toContain(id);
    expect(kids.get('root')!.map((n) => n.id)).toContain('orphan');
  });

  it('exports a Markdown outline with evidence times, speaker labels and evolution', () => {
    const md = toMarkdown(sample(), { labelFor });
    expect(md).toMatch(/^# Q3 planning/);
    expect(md).toContain('- Budget <&"> review');
    expect(md).toContain('  - **Decision:** Approve vendor Speaker 1 proposed');
    expect(md).not.toContain('{{speaker:');
    expect(md).toMatch(/\(▶ \d+:\d{2}\)/);
    expect(md).toContain('suggested by AI');
    expect(md).toContain('### Vendor choice — Decided');
  });

  it('exports well-formed, escaped OPML 2.0', () => {
    const xml = toOpml(sample(), { labelFor }, new Date(0));
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<opml version="2.0">');
    expect(xml).toContain('text="Budget &lt;&amp;&quot;&gt; review"');
    expect(xml).toContain('Who owns the &apos;interview&apos; loop?');
    expect(xml).not.toContain('Budget <&');
    assertBalancedXml(xml);
  });

  it('exports a well-formed, escaped FreeMind .mm map', () => {
    const xml = toFreeMind(sample(), { labelFor });
    expect(xml.startsWith('<map version="1.0.1">')).toBe(true);
    expect(xml).toContain('TEXT="Budget &lt;&amp;&quot;&gt; review"');
    expect(xml).toContain('TEXT="Decision: Approve vendor Speaker 1 proposed"');
    expect(xml).toContain('Detail with &lt;tag&gt;');
    assertBalancedXml(xml);
  });

  it('exports a static SVG containing every node label (escaped) and no hard-coded colours', () => {
    const c = sample();
    const svg = toSvg(c, { labelFor });
    for (const n of c.nodes) {
      const first = wrapText(n.label.replace('{{speaker:spk-1}}', 'Speaker 1'), 26, 3)[0];
      expect(svg).toContain(escapeXml(first));
    }
    expect(svg).toContain('Budget &lt;&amp;&quot;&gt;');
    expect(svg).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(svg).toContain('var(--canvas)');
    expect(svg).toContain('stroke-dasharray'); // suggested relationship is dashed
    assertBalancedXml(svg.replace(/^<svg[^>]*>/, '<svg>'));
  });

  it('uses resolved colours when the client passes them', () => {
    const svg = toSvg(sample(), { labelFor, colors: { canvas: 'rgb(1, 2, 3)' } });
    expect(svg).toContain('fill="rgb(1, 2, 3)"');
  });

  it.each(['horizontal', 'tree', 'radial'] as const)('lays out every node at a unique position (%s)', (layout) => {
    const c = sample();
    const r = layoutMindNote(c, layout);
    expect(r.nodes).toHaveLength(c.nodes.length);
    const keys = new Set(r.nodes.map((n) => `${n.x}|${n.y}`));
    expect(keys.size).toBe(r.nodes.length);
    expect(r.edges).toHaveLength(c.nodes.length - 1);
    expect(r.bounds.width).toBeGreaterThan(0);
    const root = r.nodes.find((n) => n.id === 'root')!;
    expect(root.depth).toBe(0);
  });
});
