import 'server-only';
import type { MatchMode, SnippetPart } from '@/components/search/model';

/**
 * FTS5 query building (APP07-F047). User text never reaches MATCH unescaped: it is split into
 * letter/number tokens and each token is quoted, so FTS operators (AND/OR/NEAR/column filters,
 * parentheses, quotes) typed by a user are treated as plain words.
 *
 *   approximate → `search_index` (porter stemming) + prefix on each token, all tokens required
 *   exact       → `search_exact` (no stemming) as a phrase, word for word
 */
export const SNIPPET_OPEN = '\u0001';
export const SNIPPET_CLOSE = '\u0002';
const MAX_TOKENS = 12;
const MAX_QUERY_CHARS = 200;

export function tokenize(q: string): string[] {
  const text = q.normalize('NFKC').slice(0, MAX_QUERY_CHARS);
  return (text.match(/[\p{L}\p{N}]+/gu) ?? []).slice(0, MAX_TOKENS);
}

export function buildMatch(q: string, mode: MatchMode): string | null {
  const tokens = tokenize(q);
  if (!tokens.length) return null;
  if (mode === 'exact') return `"${tokens.join(' ')}"`;
  // Prefix expansion only for tokens of 2+ characters (single letters would expand to most of the index).
  return tokens.map((t) => (t.length >= 2 ? `"${t}"*` : `"${t}"`)).join(' AND ');
}

export function tableFor(mode: MatchMode) {
  return mode === 'exact' ? 'search_exact' : 'search_index';
}

/** Split an FTS5 snippet with control-char markers into safe parts (rendered as text, never HTML). */
export function parseSnippet(raw: string | null | undefined): SnippetPart[] {
  if (!raw) return [];
  const parts: SnippetPart[] = [];
  let hit = false;
  let buf = '';
  for (const ch of raw) {
    if (ch === SNIPPET_OPEN || ch === SNIPPET_CLOSE) {
      if (buf) parts.push({ text: buf, hit });
      buf = '';
      hit = ch === SNIPPET_OPEN;
      continue;
    }
    buf += ch;
  }
  if (buf) parts.push({ text: buf, hit });
  return parts;
}

/** Plain-text exact phrase check (used where only a stemmed index exists, e.g. My Thoughts). */
export function containsExactPhrase(text: string, q: string): boolean {
  const tokens = tokenize(q).map((t) => t.toLocaleLowerCase());
  if (!tokens.length) return false;
  const words = (text.normalize('NFKC').match(/[\p{L}\p{N}]+/gu) ?? []).map((t) => t.toLocaleLowerCase());
  outer: for (let i = 0; i + tokens.length <= words.length; i++) {
    for (let j = 0; j < tokens.length; j++) if (words[i + j] !== tokens[j]) continue outer;
    return true;
  }
  return false;
}

/** Plain snippet around the first occurrence of any token (fallback when FTS snippet() is unavailable). */
export function makeSnippet(text: string, q: string, radius = 80): SnippetPart[] {
  const tokens = tokenize(q).map((t) => t.toLocaleLowerCase());
  const lower = text.toLocaleLowerCase();
  let at = -1;
  for (const t of tokens) {
    const i = lower.indexOf(t);
    if (i >= 0 && (at < 0 || i < at)) at = i;
  }
  const start = Math.max(0, at - radius);
  const end = Math.min(text.length, (at < 0 ? 0 : at) + radius * 2);
  const slice = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  if (!tokens.length) return [{ text: slice, hit: false }];
  const re = new RegExp(`(${tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'giu');
  return slice
    .split(re)
    .filter(Boolean)
    .map((s) => ({ text: s, hit: tokens.includes(s.toLocaleLowerCase()) }));
}
