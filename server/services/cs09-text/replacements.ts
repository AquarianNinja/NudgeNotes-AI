import 'server-only';
import {
  REPLACEMENT_LIMITS,
  applyMatches,
  compileRule,
  detectConflicts,
  literalReplacement,
  localMatches,
  orderRules,
  rulesForStage,
  simpleMatcher,
  validateRule,
  type Change,
  type Conflict,
  type Match,
  type ReplacementRule,
  type RuleInput,
  type Skip,
} from '@/lib/text/replace-engine';
import { RegexTimeoutError, sandboxMatch, sandboxTest } from './regex-sandbox';
import { disableRuleForTimeout, listRules } from './rules';
import { log } from '@/server/lib/log';

/**
 * Replacement execution (APP01-F028..F031). Rules run in priority order; Simple rules match
 * in-process (escaped literals), Advanced Regex rules match only inside the sandbox worker with a
 * hard timeout. A rule that times out is skipped for the whole run (its partial changes are rolled
 * back) and switched off with a visible reason. Factual changes are skipped unless acknowledged.
 */
export interface ApplyOutcome {
  texts: string[];
  changes: (Change & { textIndex: number })[];
  skipped: (Skip & { textIndex?: number })[];
  timedOut: string[];
  appliedRuleIds: string[];
}

export async function applyRules(rules: ReplacementRule[], input: string[]): Promise<ApplyOutcome> {
  let texts = [...input];
  const changes: ApplyOutcome['changes'] = [];
  const skipped: ApplyOutcome['skipped'] = [];
  const timedOut: string[] = [];
  const applied = new Set<string>();
  for (const rule of orderRules(rules.filter((r) => r.enabled))) {
    const compiled = compileRule(rule);
    if (!compiled.ok) {
      skipped.push({ ruleId: rule.id, reason: 'invalid' });
      continue;
    }
    const snapshot = texts;
    const ruleChanges: ApplyOutcome['changes'] = [];
    const ruleSkips: ApplyOutcome['skipped'] = [];
    let failed = false;
    for (const pattern of compiled.patterns) {
      let perText: Match[][];
      if (rule.mode === 'simple') {
        perText = texts.map((t) => (t.length > REPLACEMENT_LIMITS.maxTextLength ? [] : localMatches(pattern, t)));
      } else {
        try {
          const res = await sandboxMatch(pattern, texts);
          perText = res.matches;
          for (const i of res.oversized) ruleSkips.push({ ruleId: rule.id, reason: 'input_too_large', textIndex: i });
        } catch (err) {
          failed = true;
          if (err instanceof RegexTimeoutError) {
            timedOut.push(rule.id);
            skipped.push({ ruleId: rule.id, reason: 'timeout' });
          } else {
            log.errorOf('text.regex_failed', err, { ruleId: rule.id });
            skipped.push({ ruleId: rule.id, reason: 'invalid' });
          }
          break;
        }
      }
      const next = texts.map((t, i) => {
        const ms = perText[i] ?? [];
        if (!ms.length) return t;
        if (ms.length >= REPLACEMENT_LIMITS.maxMatchesPerText) ruleSkips.push({ ruleId: rule.id, reason: 'too_many_matches', textIndex: i });
        const r = applyMatches(t, ms, rule);
        for (const c of r.changes) ruleChanges.push({ ...c, textIndex: i });
        for (const s of r.skipped) ruleSkips.push({ ...s, textIndex: i });
        return r.text;
      });
      texts = next;
    }
    if (failed) {
      texts = snapshot; // roll back this rule's partial work
      continue;
    }
    changes.push(...ruleChanges);
    skipped.push(...ruleSkips);
    if (ruleChanges.length) applied.add(rule.id);
  }
  return { texts, changes, skipped, timedOut, appliedRuleIds: [...applied] };
}

/** Apply the owner's rules for a stage; disables rules that hit the time limit. */
export async function applyOwnerRules(ownerId: string, stage: 'before_ai' | 'after_ai', texts: string[]) {
  const rules = rulesForStage(listRules(ownerId), stage);
  if (!rules.length) return { texts, changes: [], skipped: [], timedOut: [], appliedRuleIds: [], ruleCount: 0 };
  const out = await applyRules(rules, texts);
  for (const id of out.timedOut) disableRuleForTimeout(ownerId, id);
  return { ...out, ruleCount: rules.length };
}

/** Conflict detection with regex rules tested in the sandbox (APP01-F030). */
export async function conflictsFor(rules: ReplacementRule[]): Promise<Conflict[]> {
  const enabled = rules.filter((r) => r.enabled);
  const regexResults = new Map<string, Map<string, boolean>>();
  for (const r of enabled.filter((x) => x.mode === 'regex')) {
    const compiled = compileRule(r);
    if (!compiled.ok) continue;
    const probe = [
      ...new Set(
        enabled
          .filter((o) => o.id !== r.id)
          .flatMap((o) => [literalReplacement(o), ...(o.mode === 'simple' ? o.variants : [])])
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ];
    const hits = new Map<string, boolean>();
    for (const p of compiled.patterns) {
      const res = await sandboxTest(p, probe);
      probe.forEach((t, i) => hits.set(t, (hits.get(t) ?? false) || res[i]));
    }
    regexResults.set(r.id, hits);
  }
  return detectConflicts(enabled, (rule, text) => (rule.mode === 'simple' ? simpleMatcher(rule, text) : regexResults.get(rule.id)?.get(text.trim()) ?? false));
}

export interface PreviewResult {
  validation: ReturnType<typeof validateRule>;
  output: string;
  changes: Change[];
  skipped: Skip[];
  timedOut: boolean;
  /** Output when all your other enabled rules for the same stage also run (priority order). */
  combinedOutput: string | null;
  conflicts: Conflict[];
}

const stripIndex = <T extends { textIndex?: number }>(x: T): Omit<T, "textIndex"> => {
  const copy: Partial<T> = { ...x };
  delete copy.textIndex;
  return copy as Omit<T, "textIndex">;
};

/** Live preview for a draft rule against sample text (APP01-F030). Nothing is saved. */
export async function previewRule(ownerId: string, draft: RuleInput & { id?: string; enabled?: boolean }, sample: string): Promise<PreviewResult> {
  const text = sample.slice(0, REPLACEMENT_LIMITS.maxPreviewChars);
  const validation = validateRule(draft);
  const empty: PreviewResult = { validation, output: text, changes: [], skipped: [], timedOut: false, combinedOutput: null, conflicts: [] };
  if (!validation.ok) return empty;
  const rule: ReplacementRule = {
    id: draft.id ?? 'draft',
    name: draft.name.trim() || 'This rule',
    mode: draft.mode,
    variants: draft.variants,
    replacement: draft.replacement,
    caseSensitive: !!draft.caseSensitive,
    wholeWord: draft.wholeWord ?? true,
    preserveCase: !!draft.preserveCase,
    priority: draft.priority ?? 0,
    enabled: true,
    stage: draft.stage ?? 'before_ai',
    factualAck: !!draft.factualAck,
    createdAt: Date.now(),
  };
  const alone = await applyRules([rule], [text]);
  const others = listRules(ownerId).filter((r) => r.id !== rule.id && r.enabled);
  const stage = rule.stage === 'after_ai' ? 'after_ai' : 'before_ai';
  const sameStage = rulesForStage(others, stage);
  const combined = sameStage.length ? await applyRules([...sameStage, rule], [text]) : null;
  return {
    validation,
    output: alone.texts[0],
    changes: alone.changes.map(stripIndex),
    skipped: alone.skipped.map(stripIndex),
    timedOut: alone.timedOut.length > 0,
    combinedOutput: combined ? combined.texts[0] : null,
    conflicts: (await conflictsFor([...others, rule])).filter((c) => c.ruleIds.includes(rule.id)),
  };
}
