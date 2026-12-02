/**
 * Conservative "factual meaning" guard shared by word replacements (APP01-F031) and clean-up
 * (APP01-F034). OQ-19 (testable definition of factual meaning) is OPEN — this is a placeholder
 * definition: a change is treated as factual when it adds, removes or alters any number, figure,
 * currency, percentage, date/time word, or negation. Pure (client + server).
 */

const NUMBER_RE = /(?<![\p{L}\p{N}])[-+]?\d[\d,.:/]*(?:st|nd|rd|th|k|m|bn|%)?(?![\p{L}\p{N}])/giu;
const CURRENCY_SYMBOL_RE = /[$€£¥₹₩₽₺₪]/gu;
const WORD_RE = /[\p{L}\p{N}'’]+/gu;

const FACT_WORDS = new Set(
  [
    // number words
    'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen',
    'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'hundred',
    'thousand', 'million', 'billion', 'trillion', 'half', 'quarter', 'dozen', 'first', 'second', 'third', 'fourth', 'fifth', 'once', 'twice',
    'percent', 'per', 'cent', 'k', 'bn',
    // currencies
    'usd', 'eur', 'gbp', 'inr', 'jpy', 'chf', 'aud', 'cad', 'dollar', 'dollars', 'euro', 'euros', 'pound', 'pounds', 'rupee', 'rupees', 'yen', 'pence', 'cents',
    // dates and times
    'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december',
    'jan', 'feb', 'mar', 'apr', 'jun', 'jul', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec',
    'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday',
    'today', 'tomorrow', 'yesterday', 'tonight', 'noon', 'midnight', 'am', 'pm', 'eod', 'eow', 'q1', 'q2', 'q3', 'q4', 'fy',
    'week', 'weeks', 'month', 'months', 'year', 'years', 'day', 'days', 'hour', 'hours', 'minute', 'minutes',
    // negation and commitment polarity
    'no', 'never', 'none', 'nothing', 'nobody', 'neither', 'nor', 'without',
  ].map((w) => w.toLowerCase()),
);

/** Normalise curly apostrophes so "don’t" and "don't" compare equal. */
const norm = (s: string) => s.toLowerCase().replace(/’/g, "'");

/** Multiset of fact tokens in `text` (sorted list for equality comparison). */
export function factTokens(text: string): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(NUMBER_RE)) out.push(`#${m[0].replace(/,/g, '').toLowerCase()}`);
  for (const m of text.matchAll(CURRENCY_SYMBOL_RE)) out.push(`¤${m[0]}`);
  for (const m of text.matchAll(WORD_RE)) {
    const w = norm(m[0]);
    // "not", "cannot" and every n't contraction count as one negation (expanding a contraction keeps polarity).
    if (w === 'not' || w === 'cannot' || w.endsWith("n't")) out.push('neg');
    else if (FACT_WORDS.has(w)) out.push(w);
  }
  return out.sort();
}

/** True when the facts (numbers, currency, dates, negations) differ between before and after. */
export function changesFacts(before: string, after: string): boolean {
  const a = factTokens(before);
  const b = factTokens(after);
  if (a.length !== b.length) return true;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return true;
  return false;
}

/** True when a string contains anything the guard treats as a fact. */
export function containsFacts(text: string): boolean {
  return factTokens(text).length > 0;
}
