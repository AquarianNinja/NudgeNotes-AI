/**
 * Smart paragraphs (APP01-F036) — shared rule with clean-up (APP01-F034). Pure (client + server).
 * A new paragraph starts at every speaker change; within a monologue a paragraph closes before it
 * would exceed about 45 words or 4 sentences. Sentences are never split.
 */
export const PARAGRAPH_RULE = { maxWords: 45, maxSentences: 4 } as const;

export interface ParagraphInput {
  segKey: string;
  speakerId: string | null;
  startMs: number;
  endMs: number;
  text: string;
}

export interface Paragraph {
  speakerId: string | null;
  startMs: number;
  endMs: number;
  segKeys: string[];
  text: string;
  words: number;
  sentences: number;
}

const ABBREVIATIONS = new Set(['mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'jr', 'st', 'vs', 'etc', 'inc', 'ltd', 'co', 'corp', 'e.g', 'i.e', 'approx', 'no', 'fig', 'u.s', 'u.k', 'a.m', 'p.m']);

export const countWords = (s: string) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-.]*/gu) ?? []).length;

/** Split text into sentences, keeping terminal punctuation; abbreviations and decimals do not end a sentence. */
export function splitSentences(text: string): string[] {
  const out: string[] = [];
  const re = /[.!?…]+["'”’)\]]*(?=\s+|$)/g;
  let start = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const end = m.index + m[0].length;
    const before = text.slice(start, m.index);
    const lastWord = (before.match(/([\p{L}.]+)$/u)?.[1] ?? '').toLowerCase();
    const next = text.slice(end).trimStart();
    const isAbbrev = m[0] === '.' && (ABBREVIATIONS.has(lastWord) || /^\p{L}$/u.test(lastWord));
    const nextStartsLower = /^\p{Ll}/u.test(next);
    if (isAbbrev || (m[0] === '.' && nextStartsLower)) continue;
    const s = text.slice(start, end).trim();
    if (s) out.push(s);
    start = end;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out;
}

export function smartParagraphs(segments: ParagraphInput[], rule: { maxWords: number; maxSentences: number } = PARAGRAPH_RULE): Paragraph[] {
  const out: Paragraph[] = [];
  let cur: Paragraph | null = null;
  const close = () => {
    if (cur && cur.text) out.push(cur);
    cur = null;
  };
  for (const seg of segments) {
    if (cur && (cur as Paragraph).speakerId !== seg.speakerId) close();
    for (const sentence of splitSentences(seg.text)) {
      const w = countWords(sentence);
      if (cur) {
        const p: Paragraph = cur;
        if (p.sentences > 0 && (p.words + w > rule.maxWords || p.sentences + 1 > rule.maxSentences)) close();
      }
      if (!cur) cur = { speakerId: seg.speakerId, startMs: seg.startMs, endMs: seg.endMs, segKeys: [], text: '', words: 0, sentences: 0 };
      const p: Paragraph = cur;
      p.text = p.text ? `${p.text} ${sentence}` : sentence;
      p.words += w;
      p.sentences += 1;
      p.endMs = Math.max(p.endMs, seg.endMs);
      if (!p.segKeys.includes(seg.segKey)) p.segKeys.push(seg.segKey);
    }
  }
  close();
  return out;
}
