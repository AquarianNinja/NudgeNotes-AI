import { marked, type Token, type Tokens } from 'marked';

/**
 * Markdown → a small block model shared by the DOCX and PDF renderers (APP01-F023), so headings,
 * lists and emphasis from the notes template survive in every format. Raw HTML in (untrusted,
 * AI-written) markdown is dropped to plain text — it is never interpreted.
 */
export interface Run {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  strike?: boolean;
}

export type Block =
  | { type: 'heading'; level: 1 | 2 | 3 | 4; runs: Run[] }
  | { type: 'paragraph'; runs: Run[] }
  | { type: 'list_item'; runs: Run[]; depth: number; ordered: boolean; index: number; checked: boolean | null }
  | { type: 'quote'; runs: Run[] }
  | { type: 'code'; text: string }
  | { type: 'table'; header: Run[][]; rows: Run[][][] }
  | { type: 'rule' };

function decode(s: string) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function inline(tokens: Token[] | undefined, style: Omit<Run, 'text'> = {}): Run[] {
  const out: Run[] = [];
  for (const t of tokens ?? []) {
    switch (t.type) {
      case 'strong':
        out.push(...inline((t as Tokens.Strong).tokens, { ...style, bold: true }));
        break;
      case 'em':
        out.push(...inline((t as Tokens.Em).tokens, { ...style, italic: true }));
        break;
      case 'del':
        out.push(...inline((t as Tokens.Del).tokens, { ...style, strike: true }));
        break;
      case 'codespan':
        out.push({ ...style, code: true, text: decode((t as Tokens.Codespan).text) });
        break;
      case 'link': {
        const l = t as Tokens.Link;
        out.push(...inline(l.tokens, style));
        if (/^https?:\/\//i.test(l.href) && l.text !== l.href) out.push({ ...style, text: ` (${l.href})` });
        break;
      }
      case 'br':
        out.push({ ...style, text: '\n' });
        break;
      case 'image':
        out.push({ ...style, text: `[image: ${(t as Tokens.Image).text}]` });
        break;
      case 'text': {
        const tt = t as Tokens.Text;
        if (tt.tokens?.length) out.push(...inline(tt.tokens, style));
        else out.push({ ...style, text: decode(tt.text) });
        break;
      }
      case 'escape':
        out.push({ ...style, text: decode((t as Tokens.Escape).text) });
        break;
      case 'html':
        out.push({ ...style, text: decode((t as Tokens.HTML).text.replace(/<[^>]*>/g, '')) });
        break;
      default:
        if ('text' in t && typeof t.text === 'string') out.push({ ...style, text: decode(t.text) });
    }
  }
  return out.filter((r) => r.text.length);
}

function walk(tokens: Token[], out: Block[], depth = 0) {
  for (const t of tokens) {
    switch (t.type) {
      case 'heading': {
        const h = t as Tokens.Heading;
        out.push({ type: 'heading', level: Math.min(4, Math.max(1, h.depth)) as 1 | 2 | 3 | 4, runs: inline(h.tokens) });
        break;
      }
      case 'paragraph':
        out.push({ type: 'paragraph', runs: inline((t as Tokens.Paragraph).tokens) });
        break;
      case 'text': {
        const tt = t as Tokens.Text;
        out.push({ type: 'paragraph', runs: tt.tokens?.length ? inline(tt.tokens) : [{ text: decode(tt.text) }] });
        break;
      }
      case 'list': {
        const l = t as Tokens.List;
        l.items.forEach((item, i) => {
          const inlineTokens: Token[] = [];
          const nested: Token[] = [];
          for (const c of item.tokens) {
            if (c.type === 'list') nested.push(c);
            else if (c.type === 'text' || c.type === 'paragraph') inlineTokens.push(...((c as Tokens.Text).tokens ?? [c]));
            else if (c.type !== 'checkbox' && c.type !== 'space') nested.push(c);
          }
          out.push({
            type: 'list_item',
            runs: inline(inlineTokens),
            depth,
            ordered: l.ordered,
            index: (typeof l.start === 'number' ? l.start : 1) + i,
            checked: item.task ? !!item.checked : null,
          });
          if (nested.length) walk(nested, out, depth + 1);
        });
        break;
      }
      case 'blockquote': {
        const inner: Block[] = [];
        walk((t as Tokens.Blockquote).tokens, inner, depth);
        for (const b of inner) if ('runs' in b) out.push({ type: 'quote', runs: b.runs });
        break;
      }
      case 'code':
        out.push({ type: 'code', text: (t as Tokens.Code).text });
        break;
      case 'table': {
        const tb = t as Tokens.Table;
        out.push({ type: 'table', header: tb.header.map((c) => inline(c.tokens)), rows: tb.rows.map((r) => r.map((c) => inline(c.tokens))) });
        break;
      }
      case 'hr':
        out.push({ type: 'rule' });
        break;
      case 'html': {
        const text = decode((t as Tokens.HTML).text.replace(/<[^>]*>/g, '')).trim();
        if (text) out.push({ type: 'paragraph', runs: [{ text }] });
        break;
      }
      default:
        break;
    }
  }
}

export function markdownToBlocks(md: string): Block[] {
  const out: Block[] = [];
  walk(marked.lexer(md, { gfm: true }), out);
  return out;
}

export function runsText(runs: Run[]) {
  return runs.map((r) => r.text).join('');
}
