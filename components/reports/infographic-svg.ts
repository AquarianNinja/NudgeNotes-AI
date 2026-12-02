/**
 * One-page static infographic (APP13-F002): decisions, timeline and owners as an SVG string.
 * Pure — safe on server and client. All text is XML-escaped; speaker tokens resolve for the audience.
 * Colours default to design-token CSS variables (`var(--surface)` …) so the inline view follows the
 * light/dark theme; exports pass concrete values resolved from the live theme (no hex in source).
 */
import type { InfographicContent } from './types';
import { resolveSpeakerTokens } from '@/components/notes/tokens';
import { formatClock, formatDuration } from '@/lib/format';

export interface InfographicColors {
  canvas: string;
  surface: string;
  surface2: string;
  fg: string;
  fg2: string;
  fg3: string;
  accent: string;
  onAccent: string;
  divider: string;
  mint: string;
  sky: string;
  lavender: string;
  sand: string;
  rose: string;
}

/** CSS custom property behind each colour role (used to resolve concrete colours for export). */
export const COLOR_TOKENS: Record<keyof InfographicColors, string> = {
  canvas: '--canvas',
  surface: '--surface',
  surface2: '--surface-2',
  fg: '--fg',
  fg2: '--fg-2',
  fg3: '--fg-3',
  accent: '--accent',
  onAccent: '--on-accent',
  divider: '--divider',
  mint: '--mint',
  sky: '--sky',
  lavender: '--lavender',
  sand: '--sand',
  rose: '--rose',
};

export const DEFAULT_COLORS: InfographicColors = Object.fromEntries(
  Object.entries(COLOR_TOKENS).map(([k, token]) => [k, `var(${token})`]),
) as unknown as InfographicColors;

export interface InfographicOptions {
  speakers?: Record<string, { label: string }>;
  colors?: Partial<InfographicColors>;
}

export function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]!);
}

/** Greedy word wrap by character budget; long words are hard-split; overflow ends with an ellipsis. */
export function wrapText(text: string, maxChars: number, maxLines = Infinity): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (let w of words) {
    while (w.length > maxChars) {
      if (cur) {
        lines.push(cur);
        cur = '';
      }
      lines.push(w.slice(0, maxChars - 1) + '-');
      w = w.slice(maxChars - 1);
    }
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
    const last = kept[maxLines - 1];
    kept[maxLines - 1] = (last.length >= maxChars ? last.slice(0, maxChars - 1) : last) + '…';
    return kept;
  }
  return lines;
}

const W = 1200;
const P = 60;
const CW = W - P * 2;
const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif`;

export function renderInfographic(content: InfographicContent, opts: InfographicOptions = {}): { svg: string; width: number; height: number } {
  const c: InfographicColors = { ...DEFAULT_COLORS, ...(opts.colors ?? {}) };
  const label = (id: string) => opts.speakers?.[id]?.label;
  const txt = (s: string) => resolveSpeakerTokens(s ?? '', label, 'a speaker');
  const out: string[] = [];
  const text = (x: number, y: number, s: string, size: number, fill: string, extra = '') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${extra}>${escapeXml(s)}</text>`;
  const lines = (x: number, y: number, ls: string[], size: number, lh: number, fill: string, extra = '') => ls.map((l, i) => text(x, y + i * lh, l, size, fill, extra)).join('');

  let y = P;

  // ── Header ──
  const headline = wrapText(txt(content.headline || content.meetingTitle), 36, 3);
  const subtitle = content.subtitle ? wrapText(txt(content.subtitle), 78, 4) : [];
  const metaParts = [content.meetingTitle, content.meetingStartedAt ? new Date(content.meetingStartedAt).toLocaleDateString(undefined, { dateStyle: 'medium' }) : null].filter(Boolean) as string[];
  const meta = wrapText(metaParts.join(' · '), 90, 2);
  const headerStart = out.length;
  let hy = y + 56;
  out.push(text(P + 40, hy, 'MEETING SUMMARY', 18, c.fg3, ' font-weight="600" letter-spacing="3"'));
  hy += 30 + 46;
  out.push(lines(P + 40, hy, headline, 50, 60, c.fg, ' font-weight="700"'));
  hy += (headline.length - 1) * 60;
  if (subtitle.length) {
    hy += 46;
    out.push(lines(P + 40, hy, subtitle, 24, 34, c.fg2));
    hy += (subtitle.length - 1) * 34;
  }
  hy += 40;
  out.push(lines(P + 40, hy, meta, 20, 28, c.fg3));
  hy += (meta.length - 1) * 28;
  const headerH = hy - y + 40;
  out.splice(headerStart, 0, `<rect x="${P}" y="${y}" width="${CW}" height="${headerH}" rx="28" fill="${c.surface}" stroke="${c.divider}"/>`);
  y += headerH + 32;

  // ── Stats row ──
  const stats: [string, string, string][] = [
    [content.stats.durationMs > 0 ? formatDuration(content.stats.durationMs) : '—', 'Duration', c.sky],
    [String(content.stats.speakerCount), content.stats.speakerCount === 1 ? 'Speaker' : 'Speakers', c.lavender],
    [String(content.stats.decisionCount), content.stats.decisionCount === 1 ? 'Decision' : 'Decisions', c.mint],
    [String(content.stats.actionCount), content.stats.actionCount === 1 ? 'Action' : 'Actions', c.sand],
  ];
  const sw = (CW - 3 * 20) / 4;
  stats.forEach(([value, name, fill], i) => {
    const x = P + i * (sw + 20);
    out.push(`<rect x="${x}" y="${y}" width="${sw}" height="130" rx="22" fill="${fill}"/>`);
    out.push(text(x + 28, y + 66, value, 42, c.fg, ' font-weight="700"'));
    out.push(text(x + 28, y + 102, name, 18, c.fg2));
  });
  y += 130 + 48;

  const heading = (s: string) => {
    out.push(text(P, y, s, 30, c.fg, ' font-weight="700"'));
    y += 26;
  };

  // ── Decisions ──
  heading('Decisions');
  if (!content.decisions.length) {
    y += 30;
    out.push(text(P, y, 'No decisions were recorded in the transcript.', 20, c.fg3));
    y += 40;
  } else {
    y += 14;
    content.decisions.forEach((d, i) => {
      const ls = wrapText(txt(d.text), 70, 4);
      const h = ls.length * 32 + 34;
      out.push(`<rect x="${P}" y="${y}" width="${CW}" height="${h}" rx="18" fill="${c.surface}" stroke="${c.divider}"/>`);
      out.push(`<circle cx="${P + 36}" cy="${y + 36}" r="18" fill="${c.accent}"/>`);
      out.push(text(P + 36, y + 43, String(i + 1), 18, c.onAccent, ' font-weight="700" text-anchor="middle"'));
      out.push(lines(P + 72, y + 43, ls, 22, 32, c.fg));
      y += h + 14;
    });
    y += 20;
  }

  // ── Timeline ──
  heading('Timeline');
  if (!content.timeline.length) {
    y += 30;
    out.push(text(P, y, 'No discussion timeline could be established.', 20, c.fg3));
    y += 40;
  } else {
    const items = content.timeline.slice(0, 8);
    const step = CW / items.length;
    const lineY = y + 60;
    out.push(`<line x1="${P}" y1="${lineY}" x2="${P + CW}" y2="${lineY}" stroke="${c.divider}" stroke-width="4" stroke-linecap="round"/>`);
    const charBudget = Math.max(8, Math.floor(step / 10.5));
    let maxLines = 1;
    items.forEach((t, i) => {
      const cx = P + step * (i + 0.5);
      out.push(text(cx, lineY - 22, formatClock(Math.max(0, t.tMs)), 18, c.fg2, ' text-anchor="middle" font-variant-numeric="tabular-nums"'));
      out.push(`<circle cx="${cx}" cy="${lineY}" r="11" fill="${c.accent}" stroke="${c.surface}" stroke-width="4"/>`);
      const ls = wrapText(txt(t.label), charBudget, 3);
      maxLines = Math.max(maxLines, ls.length);
      out.push(lines(cx, lineY + 40, ls, 18, 24, c.fg, ' text-anchor="middle"'));
    });
    y = lineY + 40 + maxLines * 24 + 36;
  }

  // ── Owners & actions ──
  heading('Owners & actions');
  if (!content.owners.length) {
    y += 30;
    out.push(text(P, y, 'No actions with a stated owner were recorded.', 20, c.fg3));
    y += 40;
  } else {
    y += 14;
    const colW = (CW - 20) / 2;
    const colY = [y, y];
    for (const o of content.owners) {
      const name = o.ownerSpeakerId ? (label(o.ownerSpeakerId) ?? 'Unknown speaker') : (o.ownerText ?? 'Unassigned');
      const itemLines = o.items.map((it) => wrapText(`${txt(it.text)}${it.due ? ` (due ${it.due})` : ''}`, 40, 3));
      const h = 28 + 30 + itemLines.reduce((n, ls) => n + ls.length * 27 + 10, 0) + 18;
      const col = colY[0] <= colY[1] ? 0 : 1;
      const x = P + col * (colW + 20);
      const cy = colY[col];
      out.push(`<rect x="${x}" y="${cy}" width="${colW}" height="${h}" rx="18" fill="${c.surface}" stroke="${c.divider}"/>`);
      out.push(text(x + 24, cy + 40, wrapText(name, 34, 1)[0] ?? name, 22, c.fg, ' font-weight="700"'));
      let iy = cy + 40 + 36;
      for (const ls of itemLines) {
        out.push(`<circle cx="${x + 30}" cy="${iy - 7}" r="4" fill="${c.fg2}"/>`);
        out.push(lines(x + 44, iy, ls, 19, 27, c.fg2));
        iy += ls.length * 27 + 10;
      }
      colY[col] = cy + h + 16;
    }
    y = Math.max(colY[0], colY[1]) + 10;
  }

  // ── Footer ──
  y += 20;
  out.push(`<line x1="${P}" y1="${y}" x2="${P + CW}" y2="${y}" stroke="${c.divider}" stroke-width="2"/>`);
  y += 36;
  out.push(text(P, y, 'Built from the meeting transcript. Every item links to its evidence in Nudge Notes. Nothing was invented.', 17, c.fg3));
  const height = Math.max(1600, Math.ceil(y + P));

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}" width="${W}" height="${height}" role="img" aria-label="${escapeXml(`Infographic: ${txt(content.headline || content.meetingTitle)}`)}" font-family="${FONT}">` +
    `<rect x="0" y="0" width="${W}" height="${height}" fill="${c.canvas}"/>` +
    out.join('') +
    `</svg>`;
  return { svg, width: W, height };
}

export function renderInfographicSvg(content: InfographicContent, opts: InfographicOptions = {}): string {
  return renderInfographic(content, opts).svg;
}
