/**
 * Word replacement engine (CS-09) — pure logic shared by the server pipeline and the browser preview.
 * APP01-F028 personal rules · APP01-F029 several variants per rule · APP01-F030 Simple and Advanced
 * Regex modes, dynamic replacements, case sensitivity, whole-word matching, priorities, conflict
 * detection, validation, safe execution limits, per-rule on/off · APP01-F031 timing stages and the
 * factual-meaning guard (OQ-19 placeholder definition in ./facts).
 *
 * Matching for Advanced Regex rules must run in the server sandbox (worker thread + hard timeout);
 * this module only compiles, validates and applies matches. Simple rules are escaped literals and
 * can be matched in-process safely.
 */
import { changesFacts, containsFacts } from './facts';

export type RuleMode = 'simple' | 'regex';
export type RuleStage = 'before_ai' | 'after_ai' | 'both';

export interface ReplacementRule {
  id: string;
  name: string;
  mode: RuleMode;
  /** Words/phrases (simple) or patterns (regex) that are replaced — several variants per rule (APP01-F029). */
  variants: string[];
  replacement: string;
  caseSensitive: boolean;
  wholeWord: boolean;
  /** Simple mode: adapt the replacement to the matched case (ALL CAPS / Capitalised). */
  preserveCase: boolean;
  /** Higher runs first. Ties: older rule first. */
  priority: number;
  enabled: boolean;
  stage: RuleStage;
  /** The owner confirmed this rule may change numbers, dates, amounts or negations (OQ-19 guard). */
  factualAck: boolean;
  createdAt: number;
}

/** Safe execution limits (APP01-F030). */
export const REPLACEMENT_LIMITS = {
  maxRules: 500,
  maxVariants: 20,
  maxVariantLength: 200,
  maxPatternLength: 300,
  maxReplacementLength: 300,
  /** Single text (segment / note section) larger than this is not regex-processed. */
  maxTextLength: 65_536,
  /** Characters sent to the sandbox per call (each call has its own timeout). */
  chunkChars: 65_536,
  maxMatchesPerText: 2_000,
  regexTimeoutMs: 50,
  maxPreviewChars: 20_000,
} as const;

export interface CompiledPattern {
  source: string;
  flags: string;
}

export interface Match {
  index: number;
  text: string;
  groups: (string | undefined)[];
  named: Record<string, string | undefined> | null;
}

export interface Change {
  ruleId: string;
  /** Position of the replacement in the text produced by this rule's step. */
  outIndex: number;
  before: string;
  after: string;
}

export type SkipReason = 'factual' | 'timeout' | 'invalid' | 'input_too_large' | 'too_many_matches';
export interface Skip {
  ruleId: string;
  reason: SkipReason;
  before?: string;
  after?: string;
}

const WORD_CHAR = '[\\p{L}\\p{N}_]';
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const SPACE_RE = /\s+/g;

/** Compile a rule into one or more patterns. Simple variants become one escaped alternation (longest first). */
export function compileRule(rule: Pick<ReplacementRule, 'mode' | 'variants' | 'caseSensitive' | 'wholeWord'>): { ok: true; patterns: CompiledPattern[] } | { ok: false; error: string } {
  const flags = `gu${rule.caseSensitive ? '' : 'i'}`;
  const variants = rule.variants.map((v) => v.trim()).filter(Boolean);
  if (!variants.length) return { ok: false, error: 'Add at least one word or pattern to replace.' };
  const wrap = (body: string) => (rule.wholeWord ? `(?<!${WORD_CHAR})(?:${body})(?!${WORD_CHAR})` : `(?:${body})`);
  if (rule.mode === 'simple') {
    const body = [...new Set(variants)]
      .sort((a, b) => b.length - a.length)
      .map((v) => escapeRe(v).replace(SPACE_RE, '\\s+'))
      .join('|');
    return { ok: true, patterns: [{ source: wrap(body), flags }] };
  }
  const patterns: CompiledPattern[] = [];
  for (const v of variants) {
    if (v.length > REPLACEMENT_LIMITS.maxPatternLength) return { ok: false, error: `Patterns can be at most ${REPLACEMENT_LIMITS.maxPatternLength} characters.` };
    const source = wrap(v);
    try {
      new RegExp(source, flags);
    } catch (e) {
      return { ok: false, error: `Invalid pattern “${v.slice(0, 40)}”: ${(e as Error).message.replace(/^Invalid regular expression: /, '').slice(0, 120)}` };
    }
    patterns.push({ source, flags });
  }
  return { ok: true, patterns };
}

/** Heuristic for patterns prone to catastrophic backtracking (warning only; the sandbox enforces the limit). */
export function looksSlow(pattern: string): boolean {
  const nestedQuantifier = /\([^()]*[+*][^()]*\)[+*{]/.test(pattern); // (a+)+, (\w*)*, (x+){2,}
  const quantifiedAlternation = /\([^()]*\|[^()]*\)[+*{]/.test(pattern); // (a|aa)+
  return nestedQuantifier || quantifiedAlternation;
}

function groupCount(source: string, flags: string): number {
  try {
    // A regex that matches the empty string at position 0 with all groups optional reveals the group count.
    const m = new RegExp(`${source}|`, flags.replace('g', '')).exec('');
    return m ? m.length - 1 : 0;
  } catch {
    return 0;
  }
}

export interface RuleInput {
  name: string;
  mode: RuleMode;
  variants: string[];
  replacement: string;
  caseSensitive?: boolean;
  wholeWord?: boolean;
  preserveCase?: boolean;
  priority?: number;
  stage?: RuleStage;
  factualAck?: boolean;
}

export interface RuleValidation {
  ok: boolean;
  errors: string[];
  warnings: { code: 'slow_pattern' | 'factual' | 'empty_replacement' | 'unknown_group' | 'reapplies' | 'preserve_case_ignored'; message: string }[];
}

/** Pattern validation (APP01-F030) + factual-change warning (APP01-F031 / OQ-19). */
export function validateRule(input: RuleInput): RuleValidation {
  const errors: string[] = [];
  const warnings: RuleValidation['warnings'] = [];
  const name = input.name?.trim() ?? '';
  if (!name) errors.push('Give the rule a name.');
  if (name.length > 80) errors.push('Rule names can be at most 80 characters.');
  const variants = (input.variants ?? []).map((v) => v.trim()).filter(Boolean);
  if (!variants.length) errors.push('Add at least one word or pattern to replace.');
  if (variants.length > REPLACEMENT_LIMITS.maxVariants) errors.push(`A rule can have at most ${REPLACEMENT_LIMITS.maxVariants} variants.`);
  const maxLen = input.mode === 'regex' ? REPLACEMENT_LIMITS.maxPatternLength : REPLACEMENT_LIMITS.maxVariantLength;
  if (variants.some((v) => v.length > maxLen)) errors.push(`Each ${input.mode === 'regex' ? 'pattern' : 'variant'} can be at most ${maxLen} characters.`);
  if ((input.replacement ?? '').length > REPLACEMENT_LIMITS.maxReplacementLength) errors.push(`The replacement can be at most ${REPLACEMENT_LIMITS.maxReplacementLength} characters.`);
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(input.replacement ?? '')) errors.push('The replacement contains control characters.');
  if (errors.length) return { ok: false, errors, warnings };

  const rule = { mode: input.mode, variants, caseSensitive: !!input.caseSensitive, wholeWord: input.wholeWord ?? true };
  const compiled = compileRule(rule);
  if (!compiled.ok) return { ok: false, errors: [compiled.error], warnings };

  if (input.mode === 'regex') {
    for (const p of compiled.patterns) {
      const re = new RegExp(p.source, p.flags.replace('g', ''));
      const m = re.exec('');
      if (m && m[0] === '') errors.push('A pattern can match empty text. Make it match at least one character.');
    }
    if (variants.some(looksSlow)) warnings.push({ code: 'slow_pattern', message: 'This pattern may be slow on long text. It runs with a 50 ms safety limit and is skipped if it takes longer.' });
    const maxGroup = Math.min(...compiled.patterns.map((p) => groupCount(p.source, p.flags)));
    const refs = [...(input.replacement ?? '').matchAll(/\$(\d{1,2})/g)].map((m) => Number(m[1]));
    if (refs.some((r) => r > maxGroup)) warnings.push({ code: 'unknown_group', message: 'The replacement refers to a group that a pattern does not have; it will be left empty.' });
  } else if (input.preserveCase && input.caseSensitive) {
    warnings.push({ code: 'preserve_case_ignored', message: 'Keep original capitals only applies when matching ignores case.' });
  }
  if (!(input.replacement ?? '').trim()) warnings.push({ code: 'empty_replacement', message: 'The replacement is empty, so matching words will be removed.' });
  if (variants.some(containsFacts) || containsFacts(input.replacement ?? '')) {
    warnings.push({
      code: 'factual',
      message: 'This rule touches numbers, dates, amounts or negations. Changes that alter those facts are skipped unless you confirm the rule may change them (open question OQ-19).',
    });
  }
  if (errors.length) return { ok: false, errors, warnings };
  // Re-application check: would running the rule again on its own output change it again?
  if (input.mode === 'simple' && input.replacement) {
    const [p] = compiled.patterns;
    const re = new RegExp(p.source, p.flags);
    if (re.test(input.replacement)) warnings.push({ code: 'reapplies', message: 'The replacement contains a word this rule matches, so reprocessing a meeting would apply it again.' });
  }
  return { ok: true, errors, warnings };
}

/** In-process matching — only for Simple rules (escaped literals) or inside the sandbox worker. */
export function localMatches(p: CompiledPattern, text: string, max: number = REPLACEMENT_LIMITS.maxMatchesPerText): Match[] {
  const re = new RegExp(p.source, p.flags.includes('g') ? p.flags : `${p.flags}g`);
  const out: Match[] = [];
  for (const m of text.matchAll(re)) {
    if (!m[0]) continue;
    out.push({ index: m.index ?? 0, text: m[0], groups: Array.from(m).slice(1), named: m.groups ? { ...m.groups } : null });
    if (out.length >= max) break;
  }
  return out;
}

const TOKEN_RE = /\{\{(upper|lower|title):((?:(?!\}\}).){0,200})\}\}|\$\$|\$&|\$(\d{1,2})|\$<([A-Za-z_][A-Za-z0-9_]{0,40})>/g;
const DOLLAR_RE = /\$\$|\$&|\$(\d{1,2})|\$<([A-Za-z_][A-Za-z0-9_]{0,40})>/g;

const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s\-'’])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());

/** Dynamic replacements (regex mode): $1..$99, $<name>, $&, $$, and {{upper:…}}, {{lower:…}}, {{title:…}}. */
export function expandReplacement(template: string, m: Match): string {
  const dollar = (s: string) =>
    s.replace(DOLLAR_RE, (tok, num?: string, name?: string) => {
      if (tok === '$$') return '$';
      if (tok === '$&') return m.text;
      if (num) return m.groups[Number(num) - 1] ?? '';
      if (name) return m.named?.[name] ?? '';
      return tok;
    });
  return template.replace(TOKEN_RE, (tok, fn?: string, inner?: string, num?: string, name?: string) => {
    if (fn) {
      const v = dollar(inner ?? '');
      return fn === 'upper' ? v.toUpperCase() : fn === 'lower' ? v.toLowerCase() : titleCase(v);
    }
    if (tok === '$$') return '$';
    if (tok === '$&') return m.text;
    if (num) return m.groups[Number(num) - 1] ?? '';
    if (name) return m.named?.[name] ?? '';
    return tok;
  });
}

/** Keep the matched word's capitals: ALL CAPS → ALL CAPS, Capitalised → Capitalised. */
export function preserveCase(matched: string, replacement: string): string {
  const letters = matched.replace(/[^\p{L}]/gu, '');
  if (!letters || !replacement) return replacement;
  if (letters.length > 1 && letters === letters.toUpperCase() && letters !== letters.toLowerCase()) return replacement.toUpperCase();
  const first = letters[0];
  if (first === first.toUpperCase() && first !== first.toLowerCase()) return replacement.charAt(0).toUpperCase() + replacement.slice(1);
  return replacement;
}

/** Compute the replacement for one match, honouring mode, case options. */
export function replacementFor(rule: ReplacementRule, m: Match): string {
  let out = rule.mode === 'regex' ? expandReplacement(rule.replacement, m) : rule.replacement;
  if (rule.mode === 'simple' && rule.preserveCase && !rule.caseSensitive) out = preserveCase(m.text, out);
  return out;
}

/** Apply a rule's matches to a text. Factual changes are skipped unless the rule is acknowledged (OQ-19 guard). */
export function applyMatches(text: string, matches: Match[], rule: ReplacementRule): { text: string; changes: Change[]; skipped: Skip[] } {
  const changes: Change[] = [];
  const skipped: Skip[] = [];
  let out = '';
  let cursor = 0;
  for (const m of matches) {
    if (!m.text || m.index < cursor) continue;
    const after = replacementFor(rule, m);
    if (after === m.text) continue;
    if (!rule.factualAck && changesFacts(m.text, after)) {
      skipped.push({ ruleId: rule.id, reason: 'factual', before: m.text, after });
      continue;
    }
    out += text.slice(cursor, m.index);
    changes.push({ ruleId: rule.id, outIndex: out.length, before: m.text, after });
    out += after;
    cursor = m.index + m.text.length;
  }
  if (!changes.length) return { text, changes, skipped };
  out += text.slice(cursor);
  return { text: out, changes, skipped };
}

/** Execution order: priority (high first), then older rules first (stable). */
export function orderRules<T extends Pick<ReplacementRule, 'priority' | 'createdAt' | 'id'>>(rules: T[]): T[] {
  return [...rules].sort((a, b) => b.priority - a.priority || a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

export function rulesForStage<T extends Pick<ReplacementRule, 'stage' | 'enabled'>>(rules: T[], stage: 'before_ai' | 'after_ai'): T[] {
  return rules.filter((r) => r.enabled && (r.stage === stage || r.stage === 'both'));
}

/** Synchronous apply for Simple rules only (browser preview; tests). Regex rules are skipped as 'invalid' here. */
export function applySimpleRules(rules: ReplacementRule[], text: string) {
  let cur = text;
  const changes: Change[] = [];
  const skipped: Skip[] = [];
  for (const rule of orderRules(rules.filter((r) => r.enabled))) {
    if (rule.mode !== 'simple') {
      skipped.push({ ruleId: rule.id, reason: 'invalid' });
      continue;
    }
    const c = compileRule(rule);
    if (!c.ok) {
      skipped.push({ ruleId: rule.id, reason: 'invalid' });
      continue;
    }
    const res = applyMatches(cur, localMatches(c.patterns[0], cur), rule);
    cur = res.text;
    changes.push(...res.changes);
    skipped.push(...res.skipped);
  }
  return { text: cur, changes, skipped };
}

// ───────────── Conflict detection (APP01-F030) ─────────────
export type ConflictKind = 'duplicate_variant' | 'overlap' | 'chain' | 'cycle';
export interface Conflict {
  kind: ConflictKind;
  /** [runs first, runs later] */
  ruleIds: [string, string];
  detail: string;
}

/** `matches(rule, text)` answers "would this rule change something in this text?" (sandboxed for regex rules on the server). */
export type RuleMatcher = (rule: ReplacementRule, text: string) => boolean;

export const simpleMatcher: RuleMatcher = (rule, text) => {
  if (rule.mode !== 'simple') return false;
  const c = compileRule(rule);
  return c.ok && localMatches(c.patterns[0], text, 1).length > 0;
};

/** Literal text of a replacement (dynamic tokens removed) — used to test chains safely. */
export function literalReplacement(rule: ReplacementRule): string {
  return rule.mode === 'regex' ? rule.replacement.replace(TOKEN_RE, ' ') : rule.replacement;
}

export function detectConflicts(rules: ReplacementRule[], matches: RuleMatcher = simpleMatcher): Conflict[] {
  const ordered = orderRules(rules.filter((r) => r.enabled));
  const out: Conflict[] = [];
  const key = (v: string, cs: boolean) => (cs ? v.trim() : v.trim().toLowerCase()).replace(SPACE_RE, ' ');
  for (let i = 0; i < ordered.length; i++) {
    for (let j = i + 1; j < ordered.length; j++) {
      const a = ordered[i];
      const b = ordered[j];
      if (a.stage !== b.stage && a.stage !== 'both' && b.stage !== 'both') continue;
      const cs = a.caseSensitive && b.caseSensitive;
      if (a.mode === 'simple' && b.mode === 'simple') {
        const bKeys = new Set(b.variants.map((v) => key(v, cs)));
        const dup = a.variants.find((v) => bKeys.has(key(v, cs)));
        if (dup !== undefined) {
          if (a.replacement !== b.replacement) {
            out.push({ kind: 'duplicate_variant', ruleIds: [a.id, b.id], detail: `“${dup.trim()}” is in both rules. “${a.name}” runs first, so “${b.name}” never changes it.` });
          }
          continue;
        }
      }
      const aRepl = literalReplacement(a);
      const bRepl = literalReplacement(b);
      const bRewritesA = !!aRepl.trim() && matches(b, aRepl);
      const aRewritesB = !!bRepl.trim() && matches(a, bRepl);
      if (bRewritesA && aRewritesB) {
        out.push({ kind: 'cycle', ruleIds: [a.id, b.id], detail: `“${a.name}” and “${b.name}” undo each other’s replacements.` });
        continue;
      }
      if (bRewritesA) {
        out.push({ kind: 'chain', ruleIds: [a.id, b.id], detail: `“${b.name}” changes the text that “${a.name}” inserts.` });
        continue;
      }
      const overlap =
        (a.mode === 'simple' && a.variants.some((v) => matches(b, v))) || (b.mode === 'simple' && b.variants.some((v) => matches(a, v)));
      if (overlap) out.push({ kind: 'overlap', ruleIds: [a.id, b.id], detail: `“${a.name}” and “${b.name}” match some of the same words. “${a.name}” runs first.` });
    }
  }
  return out;
}
