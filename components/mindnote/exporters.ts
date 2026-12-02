/**
 * MindNote exporters (UF-01 export: PDF, PNG, SVG, Markdown, editable mind-map formats). Pure functions —
 * safe on server and client, unit-tested. Speaker tokens are resolved with the labels passed in, so an
 * export never leaks owner-only contact names unless the owner's labels are used deliberately.
 * - Markdown outline with evidence times
 * - OPML 2.0 and FreeMind (.mm) — editable in common mind-map tools
 * - Static SVG (colours are CSS-variable references by default; the client resolves them to the current
 *   theme's computed values at export time, so the source never contains hard-coded colours)
 */
import type { MindNode, MindNoteContent } from './types';
import { buildChildren, layoutMindNote, rootOf, NODE_H, NODE_W, type LayoutResult } from './layout';
import { KIND_LABEL, THEME_FILL, ALL_TOKENS, type TokenName } from './theme';
import { resolveSpeakerTokens } from '@/components/notes/tokens';
import { formatClock } from '@/lib/format';

export interface ExportOptions {
  labelFor: (speakerId: string) => string | undefined;
  title?: string;
}

export function escapeXml(s: string): string {
  return s.replace(/[<>&"']/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!);
}

/** Attribute-safe: also encodes newlines/tabs and strips XML-illegal control characters. */
function attr(s: string): string {
  return escapeXml(s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')).replace(/\n/g, '&#10;').replace(/\r/g, '').replace(/\t/g, '&#9;');
}

const text = (s: string | null | undefined, o: ExportOptions) => resolveSpeakerTokens(s ?? '', o.labelFor, 'a speaker').replace(/\s+/g, ' ').trim();

function times(n: MindNode) {
  return n.evidence.slice(0, 3).map((e) => formatClock(e.startMs));
}

// ───────────── Markdown ─────────────
export function toMarkdown(content: MindNoteContent, o: ExportOptions): string {
  const kids = buildChildren(content);
  const root = rootOf(content);
  if (!root) return '';
  const lines: string[] = [`# ${text(o.title ?? root.label, o)}`, '', `_MindNote · ${content.templateName} · every point links to the transcript_`, ''];
  const walk = (id: string, depth: number) => {
    for (const n of kids.get(id) ?? []) {
      const t = times(n);
      const kind = n.kind === 'topic' || n.kind === 'subtopic' || n.kind === 'point' ? '' : `**${KIND_LABEL[n.kind]}:** `;
      const detail = n.detail ? ` — ${text(n.detail, o)}` : '';
      const ev = t.length ? ` _(▶ ${t.join(', ')})_` : '';
      lines.push(`${'  '.repeat(depth)}- ${kind}${text(n.label, o)}${detail}${ev}`);
      walk(n.id, depth + 1);
    }
  };
  walk(root.id, 0);
  const byId = new Map(content.nodes.map((n) => [n.id, n]));
  if (content.relationships.length) {
    lines.push('', '## Relationships', '');
    for (const r of content.relationships) {
      const a = byId.get(r.fromId);
      const b = byId.get(r.toId);
      if (!a || !b) continue;
      lines.push(`- ${text(a.label, o)} ↔ ${text(b.label, o)}${r.label ? ` (${text(r.label, o)})` : ''} — ${r.kind === 'stated' ? 'stated in the meeting' : 'suggested by AI'}`);
    }
  }
  if (content.evolutions.length) {
    lines.push('', '## Discussion evolution', '');
    for (const e of content.evolutions) {
      const outcome = e.outcome === 'decided' ? 'Decided' : e.outcome === 'unresolved' ? 'Unresolved (stated in the meeting)' : 'No decision recorded in transcript';
      lines.push(`### ${text(e.topic, o)} — ${outcome}`, '');
      e.steps.forEach((s, i) => {
        const at = s.evidence[0] ? ` _(▶ ${formatClock(s.evidence[0].startMs)})_` : '';
        lines.push(`${i + 1}. **${s.stage[0].toUpperCase()}${s.stage.slice(1)}:** ${text(s.text, o)}${at}`);
      });
      lines.push('');
    }
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

// ───────────── OPML 2.0 ─────────────
export function toOpml(content: MindNoteContent, o: ExportOptions, now = new Date()): string {
  const kids = buildChildren(content);
  const root = rootOf(content);
  if (!root) return '';
  const out: string[] = ['<?xml version="1.0" encoding="UTF-8"?>', '<opml version="2.0">', '  <head>', `    <title>${escapeXml(text(o.title ?? root.label, o))}</title>`, `    <dateCreated>${now.toUTCString()}</dateCreated>`, '  </head>', '  <body>'];
  const walk = (n: MindNode, depth: number) => {
    const pad = '  '.repeat(depth + 2);
    const note = [n.kind !== 'root' ? KIND_LABEL[n.kind] : '', n.detail ? text(n.detail, o) : '', times(n).length ? `Transcript: ${times(n).join(', ')}` : ''].filter(Boolean).join(' · ');
    const children = kids.get(n.id) ?? [];
    const open = `${pad}<outline text="${attr(text(n.label, o))}"${note ? ` _note="${attr(note)}"` : ''}`;
    if (!children.length) {
      out.push(`${open}/>`);
      return;
    }
    out.push(`${open}>`);
    for (const c of children) walk(c, depth + 1);
    out.push(`${pad}</outline>`);
  };
  walk(root, 0);
  out.push('  </body>', '</opml>');
  return out.join('\n') + '\n';
}

// ───────────── FreeMind (.mm) ─────────────
export function toFreeMind(content: MindNoteContent, o: ExportOptions): string {
  const kids = buildChildren(content);
  const root = rootOf(content);
  if (!root) return '';
  const out: string[] = ['<map version="1.0.1">', `<!-- MindNote export: ${escapeXml(content.templateName).replace(/--/g, '- -')} -->`];
  const walk = (n: MindNode, depth: number) => {
    const pad = '  '.repeat(depth);
    const children = kids.get(n.id) ?? [];
    const label = n.kind === 'root' || n.kind === 'topic' || n.kind === 'subtopic' || n.kind === 'point' ? text(n.label, o) : `${KIND_LABEL[n.kind]}: ${text(n.label, o)}`;
    const id = `ID_${n.id.replace(/[^A-Za-z0-9_]/g, '_')}`;
    const pos = depth === 1 ? ` POSITION="${(kids.get(root.id) ?? []).indexOf(n) % 2 === 0 ? 'right' : 'left'}"` : '';
    out.push(`${pad}<node ID="${attr(id)}" TEXT="${attr(label)}"${pos}>`);
    const note = [n.detail ? text(n.detail, o) : '', times(n).length ? `Transcript: ${times(n).join(', ')}` : ''].filter(Boolean).join(' — ');
    if (note) out.push(`${pad}  <richcontent TYPE="NOTE"><html><head/><body><p>${escapeXml(note)}</p></body></html></richcontent>`);
    for (const c of children) walk(c, depth + 1);
    out.push(`${pad}</node>`);
  };
  walk(root, 0);
  out.push('</map>');
  return out.join('\n') + '\n';
}

// ───────────── Static SVG ─────────────
export type ColorMap = Partial<Record<TokenName, string>>;

export function defaultColors(): Record<TokenName, string> {
  return Object.fromEntries(ALL_TOKENS.map((t) => [t, `var(--${t})`])) as Record<TokenName, string>;
}

/** Greedy word wrap for SVG text (no layout engine available in a static file). */
export function wrapText(s: string, maxChars = 26, maxLines = 3): string[] {
  const words = s.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (!cur) cur = w;
    else if ((cur + ' ' + w).length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = kept[maxLines - 1].replace(/.{0,1}$/, '…');
    return kept;
  }
  return lines.map((l) => (l.length > maxChars + 6 ? l.slice(0, maxChars + 5) + '…' : l));
}

export function toSvg(content: MindNoteContent, o: ExportOptions & { layout?: LayoutResult; colors?: ColorMap; theme?: MindNoteContent['theme'] }): string {
  const layout = o.layout ?? layoutMindNote(content, content.layout);
  const c = { ...defaultColors(), ...(o.colors ?? {}) };
  const theme = o.theme ?? content.theme;
  const pad = 40;
  const vb = { x: layout.bounds.minX - pad, y: layout.bounds.minY - pad - 24, w: Math.max(1, layout.bounds.width + pad * 2), h: Math.max(1, layout.bounds.height + pad * 2 + 24) };
  const pos = new Map(layout.nodes.map((n) => [n.id, n]));
  const byId = new Map(content.nodes.map((n) => [n.id, n]));
  const title = text(o.title ?? rootOf(content)?.label ?? 'MindNote', o);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.x} ${vb.y} ${vb.w} ${vb.h}" width="${Math.round(vb.w)}" height="${Math.round(vb.h)}" role="img" aria-label="${attr(`MindNote: ${title}`)}" font-family="system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif">`,
    `<title>${escapeXml(`MindNote: ${title}`)}</title>`,
    `<rect x="${vb.x}" y="${vb.y}" width="${vb.w}" height="${vb.h}" fill="${c.canvas}"/>`,
    '<g fill="none" stroke-width="1.5">',
  ];
  for (const e of layout.edges) {
    const a = pos.get(e.source);
    const b = pos.get(e.target);
    if (!a || !b) continue;
    if (layout.layout === 'horizontal') {
      const mx = (a.x + b.x) / 2;
      parts.push(`<path d="M${a.x + NODE_W / 2} ${a.y} C${mx} ${a.y} ${mx} ${b.y} ${b.x - NODE_W / 2} ${b.y}" stroke="${c['divider-strong']}"/>`);
    } else if (layout.layout === 'tree') {
      const my = (a.y + b.y) / 2;
      parts.push(`<path d="M${a.x} ${a.y + NODE_H / 2} C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y - NODE_H / 2}" stroke="${c['divider-strong']}"/>`);
    } else {
      parts.push(`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c['divider-strong']}"/>`);
    }
  }
  for (const r of content.relationships) {
    const a = pos.get(r.fromId);
    const b = pos.get(r.toId);
    if (!a || !b) continue;
    parts.push(`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${c.accent}" ${r.kind === 'suggested' ? 'stroke-dasharray="6 5" ' : ''}opacity="0.7"><title>${escapeXml(r.kind === 'stated' ? 'Stated relationship' : 'Suggested relationship (AI inference)')}</title></line>`);
  }
  parts.push('</g>');
  for (const ln of layout.nodes) {
    const n = byId.get(ln.id);
    if (!n) continue;
    const fill = c[THEME_FILL[theme][n.kind]];
    const fg = n.kind === 'root' ? c['on-action'] : c.fg;
    const x = ln.x - NODE_W / 2;
    const y = ln.y - NODE_H / 2;
    const label = wrapText(text(n.label, o), 26, n.kind === 'root' ? 3 : 2);
    parts.push(`<g>`);
    parts.push(`<rect x="${x}" y="${y}" width="${NODE_W}" height="${NODE_H}" rx="14" fill="${fill}" stroke="${n.kind === 'root' ? fill : c.divider}"/>`);
    if (n.kind !== 'root') parts.push(`<text x="${x + 12}" y="${y + 18}" font-size="10" font-weight="600" letter-spacing="0.08em" fill="${c['fg-2']}">${escapeXml(KIND_LABEL[n.kind].toUpperCase())}</text>`);
    const startY = n.kind === 'root' ? ln.y - ((label.length - 1) * 16) / 2 + 5 : y + 38;
    label.forEach((line, i) => {
      parts.push(
        `<text x="${n.kind === 'root' ? ln.x : x + 12}" y="${startY + i * 16}" font-size="${n.kind === 'root' ? 15 : 13}" font-weight="${n.kind === 'root' || n.kind === 'topic' ? 600 : 500}"${n.kind === 'root' ? ' text-anchor="middle"' : ''} fill="${fg}">${escapeXml(line)}</text>`,
      );
    });
    parts.push('</g>');
  }
  parts.push('</svg>');
  return parts.join('\n');
}

export function slug(s: string) {
  return (
    s
      .normalize('NFKD')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 60) || 'mindnote'
  );
}
