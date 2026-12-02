/**
 * Smart spacing (APP01-F038) — pure utility used by Office Diary dictation into My Thoughts
 * (APP07-F024, which fulfils dependency CF-02). Inserts dictated text at the cursor with correct
 * spacing and sentence capitals: no space before closing punctuation, one space between words,
 * no doubled spaces, capital letter at the start of a sentence.
 */

const CLOSING = /^[.,;:!?)\]}”’…%]/;
const OPENING_END = /[(\[{“‘]$/;
const SENTENCE_END = /(^|[.!?…]["'”’)\]]*)\s*$/;
const MID_SENTENCE_STARTERS = new Set(['the', 'and', 'but', 'so', 'then', 'it', 'we', 'they', 'this', 'that', 'a', 'an', 'or', 'to', 'in', 'on', 'of', 'for', 'with', 'also', 'because']);

function startsSentence(before: string): boolean {
  const trimmed = before.replace(/[ \t]+$/, '');
  if (!trimmed || /\n\s*$/.test(before)) return true;
  return SENTENCE_END.test(trimmed) && /[.!?…]["'”’)\]]*$/.test(trimmed);
}

function isOpenQuote(before: string): boolean {
  // A straight quote directly after whitespace/start opens a quotation.
  return /(^|\s)["']$/.test(before);
}

/** Adjust `insertion` for the text around the cursor. Returns the exact string to insert. */
export function adjustInsertion(before: string, insertion: string, after = ''): string {
  let ins = insertion.replace(/[ \t]+/g, ' ').trim();
  if (!ins) return '';
  // Capitals: start of text / after a sentence end → capitalise; mid-sentence → lower-case a common starter word.
  if (startsSentence(before)) {
    ins = ins.replace(/^(["'“‘(]*)(\p{Ll})/u, (_m, q: string, c: string) => q + c.toUpperCase());
  } else {
    const first = ins.match(/^(\p{Lu}\p{Ll}*)\b/u)?.[1];
    if (first && MID_SENTENCE_STARTERS.has(first.toLowerCase())) ins = first.toLowerCase() + ins.slice(first.length);
  }
  const needsLead = before.length > 0 && !/\s$/.test(before) && !OPENING_END.test(before) && !isOpenQuote(before) && !CLOSING.test(ins);
  const needsTrail = after.length > 0 && !/^\s/.test(after) && !CLOSING.test(after) && !OPENING_END.test(ins);
  return `${needsLead ? ' ' : ''}${ins}${needsTrail ? ' ' : ''}`;
}

/** Insert dictated text into `text` at `cursor`; returns the new text and the cursor after the insertion. */
export function smartInsert(text: string, insertion: string, cursor: number = text.length): { text: string; cursor: number } {
  const at = Math.max(0, Math.min(cursor, text.length));
  let before = text.slice(0, at);
  const after = text.slice(at);
  const trimmedIns = insertion.trim();
  if (!trimmedIns) return { text, cursor: at };
  // "Hello |" + ", world" → "Hello, world": drop stray spaces before closing punctuation.
  if (CLOSING.test(trimmedIns)) before = before.replace(/[ \t]+$/, '');
  const ins = adjustInsertion(before, trimmedIns, after);
  // adjustInsertion never adds a space next to existing whitespace, so no doubled spaces are introduced.
  return { text: before + ins + after, cursor: before.length + ins.length };
}
