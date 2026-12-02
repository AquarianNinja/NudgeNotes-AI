/**
 * MindNote themes (UF-01 "themes"). Token-only colour sets — no hex anywhere. Tailwind class strings are
 * written out literally so they are generated; SVG exports use the same token names as CSS variables.
 */
import type { MindNodeKind, MindTheme } from './types';

export type TokenName = 'canvas' | 'surface' | 'surface-2' | 'surface-3' | 'fg' | 'fg-2' | 'fg-3' | 'divider' | 'divider-strong' | 'lavender' | 'mint' | 'sky' | 'sand' | 'rose' | 'action' | 'on-action' | 'accent' | 'accent-fg';

export const ALL_TOKENS: TokenName[] = ['canvas', 'surface', 'surface-2', 'surface-3', 'fg', 'fg-2', 'fg-3', 'divider', 'divider-strong', 'lavender', 'mint', 'sky', 'sand', 'rose', 'action', 'on-action', 'accent', 'accent-fg'];

export const BG_CLASS: Record<TokenName, string> = {
  canvas: 'bg-canvas',
  surface: 'bg-surface',
  'surface-2': 'bg-surface-2',
  'surface-3': 'bg-surface-3',
  fg: 'bg-fg',
  'fg-2': 'bg-fg-2',
  'fg-3': 'bg-fg-3',
  divider: 'bg-divider',
  'divider-strong': 'bg-divider-strong',
  lavender: 'bg-lavender',
  mint: 'bg-mint',
  sky: 'bg-sky',
  sand: 'bg-sand',
  rose: 'bg-rose',
  action: 'bg-action',
  'on-action': 'bg-on-action',
  accent: 'bg-accent',
  'accent-fg': 'bg-accent-fg',
};

export const KIND_LABEL: Record<MindNodeKind, string> = {
  root: 'Central topic',
  topic: 'Topic',
  subtopic: 'Sub-topic',
  point: 'Point',
  decision: 'Decision',
  action: 'Action',
  question: 'Question',
  risk: 'Risk',
};

export const THEME_LABEL: Record<MindTheme, string> = { calm: 'Calm', mono: 'Monochrome', warm: 'Warm' };
export const LAYOUT_LABEL = { horizontal: 'Left to right', tree: 'Top-down tree', radial: 'Radial' } as const;

/** Fill token per node kind per theme (kinds stay distinguishable by badge text too, never colour alone). */
export const THEME_FILL: Record<MindTheme, Record<MindNodeKind, TokenName>> = {
  calm: { root: 'action', topic: 'lavender', subtopic: 'surface-2', point: 'surface', decision: 'mint', action: 'sky', question: 'sand', risk: 'rose' },
  mono: { root: 'action', topic: 'surface-3', subtopic: 'surface-2', point: 'surface', decision: 'surface-2', action: 'surface-2', question: 'surface', risk: 'surface' },
  warm: { root: 'action', topic: 'sand', subtopic: 'surface-2', point: 'surface', decision: 'mint', action: 'rose', question: 'lavender', risk: 'sky' },
};

export function cardClasses(theme: MindTheme, kind: MindNodeKind) {
  const fill = THEME_FILL[theme][kind];
  return kind === 'root' ? `${BG_CLASS[fill]} text-on-action border-transparent` : `${BG_CLASS[fill]} text-fg border-divider`;
}

/** Decorative speaker dots (the speaker name is always given as text too). */
export const SPEAKER_DOT = ['bg-accent', 'bg-recording', 'bg-purple', 'bg-warning', 'bg-danger', 'bg-success', 'bg-fg-2', 'bg-accent-fg'];
export const speakerDot = (color: number | undefined) => SPEAKER_DOT[Math.abs(color ?? 0) % SPEAKER_DOT.length];
