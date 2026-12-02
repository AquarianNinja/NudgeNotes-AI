/**
 * On-device text clean-up rules (APP01-F034) and tone (APP01-F035). Deterministic, pure, shared by
 * the server pipeline (server/services/cs09-text/cleanup.ts) and the browser.
 *
 * Never fabricates or alters intent, terms, figures, dates, commitments or decisions: every cleaned
 * segment is checked with the factual guard (./facts) and reverted to the original if any number,
 * amount, date word or negation changed. Capabilities that need a language model (grammar,
 * restructuring, terminology, tone) are reported as unavailable — never silently sent to the cloud.
 */
import { changesFacts } from './facts';

export type CleanupMode = 'verbatim' | 'standard' | 'professional';
export type CleanupTone = 'neutral' | 'formal' | 'friendly' | 'concise';

export const CLEANUP_MODES: { value: CleanupMode; label: string; description: string }[] = [
  { value: 'verbatim', label: 'Verbatim', description: 'Exactly as transcribed. Always available.' },
  { value: 'standard', label: 'Standard', description: 'Removes hesitations (um, uh), stutters and spacing errors; fixes capitals and end punctuation.' },
  { value: 'professional', label: 'Professional', description: 'Standard, plus removes filler phrases (“you know”, “I mean”) and informal words (gonna → going to).' },
];

/** Capabilities in the F034 list that this deterministic engine cannot do without an on-device language model (F004 model, OQ-02). */
export const MODEL_ONLY_CAPABILITIES = ['grammar', 'restructuring', 'terminology'] as const;

/** OQ-22 (how tone and mode combine) is open. Placeholder: mode rules run first, tone is applied after — only by a language model. */
export const TONE_COMBINATION_PLACEHOLDER = 'mode_then_tone' as const;

export function cleanupNotice(mode: CleanupMode, tone: CleanupTone): { needsModel: string[]; message: string | null } {
  const needsModel: string[] = [];
  if (mode === 'professional') needsModel.push(...MODEL_ONLY_CAPABILITIES);
  if (tone !== 'neutral') needsModel.push('tone');
  if (!needsModel.length) return { needsModel, message: null };
  return {
    needsModel,
    message:
      `${needsModel.includes('tone') ? `The “${tone}” tone` : 'Grammar correction, restructuring and terminology fixes'}` +
      ' need an on-device language model, which is not available in this browser yet. We applied the rule-based clean-up only and never send this to the cloud automatically.',
  };
}

// Hesitation fillers only. Assent sounds (mhm, uh-huh, mm-hmm) carry meaning and are kept.
const FILLER_RE = /(^|[\s,;(])(?:u+m+|u+h+|uhm|e+r+m+|er|a+h+|h+m+)(?=$|[\s,.;!?)])(?:\s*,)?/giu;
// Stutter repetitions — only words whose doubling is never grammatical ("that that", "had had", "is is" are kept).
const STUTTER_RE = /\b(i|the|a|an|to|and|we|you|it|of|in|on|my|our|they|he|she|but|for|with|this|at)(?:\s+\1)+\b/giu;
const INFORMAL: [RegExp, string][] = [
  [/\bgonna\b/giu, 'going to'],
  [/\bwanna\b/giu, 'want to'],
  [/\bgotta\b/giu, 'got to'],
  [/\bkinda\b/giu, 'kind of'],
  [/\bsorta\b/giu, 'sort of'],
  [/\b(?:yeah|yep|yup)\b/giu, 'yes'],
  // Only the apostrophe form: "cause" alone is a real word ("the root cause").
  [/(?<!\p{L})['’]cause\b|\bcuz\b/giu, 'because'],
];
// "OK," / "Right," are kept: they can signal agreement (a commitment), which clean-up must not remove.
const DISCOURSE_START_RE = /(^|[.!?]\s+)(?:so|well|you know|i mean|like|basically)\s*,\s*/giu;
const DISCOURSE_MID_RE = /,\s*(?:you know|i mean|like|basically)\s*,\s*/giu;

function matchCase(original: string, replacement: string) {
  if (original[0] && original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()) {
    return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  }
  return replacement;
}

function tidy(s: string): string {
  return s
    .replace(/[ \t]+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;])(?=\p{L})/gu, '$1 ')
    .replace(/,\s*([,.;:!?])/g, '$1')
    .replace(/^\s*[,;]\s*/, '')
    .trim();
}

function capitalise(s: string): string {
  let out = s.replace(/(^|[.!?]["'”’)]?\s+)(\p{Ll})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
  // Standalone "i" → "I" (incl. i'm / i'll / i've / i'd), but not "i.e.".
  out = out.replace(/(^|[^\p{L}'’.])i(?=$|[\s,;:!?)"”]|\.(?!\p{L})|['’](?:m|ll|ve|d)\b)/gu, (_m, a: string) => `${a}I`);
  return out;
}

export interface CleanResult {
  text: string;
  changed: boolean;
  /** True when the cleaned text would have changed a fact, so the original was kept. */
  reverted: boolean;
}

/** Clean one piece of text. Pass `endSentence` to add a full stop when the speaker's turn ends without one. */
export function cleanText(text: string, mode: CleanupMode, opts: { endSentence?: boolean } = {}): CleanResult {
  if (mode === 'verbatim' || !text.trim()) return { text, changed: false, reverted: false };
  let s = text;
  s = s.replace(FILLER_RE, (_m, lead: string) => (lead === '(' ? '(' : lead === ',' || lead === ';' ? lead : ' '));
  s = s.replace(STUTTER_RE, (m, w: string) => (m[0] === m[0].toUpperCase() ? w.charAt(0).toUpperCase() + w.slice(1) : w));
  if (mode === 'professional') {
    // Sentence-start markers can stack ("So, you know, …"): strip them first, a few passes at most.
    for (let i = 0; i < 3; i++) {
      const next = s.replace(DISCOURSE_START_RE, (_m, lead: string) => lead);
      if (next === s) break;
      s = next;
    }
    s = s.replace(DISCOURSE_MID_RE, ' ');
    for (const [re, rep] of INFORMAL) s = s.replace(re, (m) => matchCase(m, rep));
  }
  s = tidy(s);
  if (opts.endSentence && /[\p{L}\p{N}]["'”’)]?$/u.test(s) && s.split(/\s+/).length >= 2) s = `${s}.`;
  s = capitalise(s);
  if (s === text) return { text, changed: false, reverted: false };
  if (changesFacts(text, s)) return { text, changed: false, reverted: true };
  return { text: s, changed: true, reverted: false };
}

export interface CleanSegmentInput {
  segKey: string;
  speakerId: string | null;
  text: string;
}

/** Clean a transcript; a full stop is added only where the speaker's turn ends (or the next line starts a new sentence). */
export function cleanSegments<T extends CleanSegmentInput>(segments: T[], mode: CleanupMode) {
  let changed = 0;
  let reverted = 0;
  const out = segments.map((seg, i) => {
    const next = segments[i + 1];
    const endSentence = !next || next.speakerId !== seg.speakerId || /^\s*\p{Lu}/u.test(next.text);
    const r = cleanText(seg.text, mode, { endSentence });
    if (r.changed) changed++;
    if (r.reverted) reverted++;
    return { ...seg, text: r.text, cleaned: r.changed };
  });
  return { segments: out, changed, reverted };
}
