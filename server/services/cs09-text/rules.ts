import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, notFound } from '@/server/lib/http';
import { audit } from '@/server/services/cs08-speakers/audit';
import { REPLACEMENT_LIMITS, validateRule, type ReplacementRule, type RuleInput, type RuleStage } from '@/lib/text/replace-engine';

/**
 * Personal word-replacement rules (APP01-F028 personal rules only, F029 variants, F030 modes and
 * options, per-rule on/off). Deletes are soft so they can be undone.
 */
interface RuleRow {
  id: string;
  owner_id: string;
  name: string;
  mode: 'simple' | 'regex';
  variants_json: string;
  replacement: string;
  case_sensitive: number;
  whole_word: number;
  preserve_case: number;
  priority: number;
  enabled: number;
  stage: RuleStage;
  factual_ack: number;
  disabled_reason: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface RuleDto extends ReplacementRule {
  disabledReason: string | null;
  updatedAt: number;
}

function toRule(r: RuleRow): RuleDto {
  return {
    id: r.id,
    name: r.name,
    mode: r.mode,
    variants: JSON.parse(r.variants_json) as string[],
    replacement: r.replacement,
    caseSensitive: !!r.case_sensitive,
    wholeWord: !!r.whole_word,
    preserveCase: !!r.preserve_case,
    priority: r.priority,
    enabled: !!r.enabled,
    stage: r.stage,
    factualAck: !!r.factual_ack,
    createdAt: r.created_at,
    disabledReason: r.disabled_reason,
    updatedAt: r.updated_at,
  };
}

export function listRules(ownerId: string, opts: { includeDeleted?: boolean } = {}): RuleDto[] {
  return db()
    .all<RuleRow>(`SELECT * FROM replacement_rules WHERE owner_id = ? ${opts.includeDeleted ? '' : 'AND deleted_at IS NULL'} ORDER BY priority DESC, created_at`, [ownerId])
    .map(toRule);
}

export function getRule(ownerId: string, ruleId: string): RuleDto {
  const r = db().get<RuleRow>('SELECT * FROM replacement_rules WHERE id = ? AND owner_id = ?', [ruleId, ownerId]);
  if (!r) throw notFound('Rule not found');
  return toRule(r);
}

function assertValid(input: RuleInput) {
  const v = validateRule(input);
  if (!v.ok) throw badRequest(v.errors[0] ?? 'Invalid rule', { errors: v.errors });
  return v;
}

export function createRule(ownerId: string, input: RuleInput & { enabled?: boolean }): RuleDto {
  const count = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM replacement_rules WHERE owner_id = ? AND deleted_at IS NULL', [ownerId])?.n ?? 0;
  if (count >= REPLACEMENT_LIMITS.maxRules) throw badRequest(`You can have up to ${REPLACEMENT_LIMITS.maxRules} rules.`);
  assertValid(input);
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO replacement_rules (id, owner_id, name, mode, variants_json, replacement, case_sensitive, whole_word, preserve_case, priority, enabled, stage, factual_ack, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      input.name.trim(),
      input.mode,
      JSON.stringify(input.variants.map((v) => v.trim()).filter(Boolean)),
      input.replacement,
      input.caseSensitive ? 1 : 0,
      input.wholeWord === false ? 0 : 1,
      input.preserveCase ? 1 : 0,
      Math.round(input.priority ?? 0),
      input.enabled === false ? 0 : 1,
      input.stage ?? 'before_ai',
      input.factualAck ? 1 : 0,
      now,
      now,
    ],
  );
  audit({ userId: ownerId, action: 'text.rule_create', targetKind: 'replacement_rule', targetId: id, data: { mode: input.mode } });
  return getRule(ownerId, id);
}

export type RulePatch = Partial<RuleInput> & { enabled?: boolean };

export function updateRule(ownerId: string, ruleId: string, patch: RulePatch): RuleDto {
  const cur = getRule(ownerId, ruleId);
  const next: RuleInput & { enabled: boolean } = {
    name: patch.name ?? cur.name,
    mode: patch.mode ?? cur.mode,
    variants: patch.variants ?? cur.variants,
    replacement: patch.replacement ?? cur.replacement,
    caseSensitive: patch.caseSensitive ?? cur.caseSensitive,
    wholeWord: patch.wholeWord ?? cur.wholeWord,
    preserveCase: patch.preserveCase ?? cur.preserveCase,
    priority: patch.priority ?? cur.priority,
    stage: patch.stage ?? cur.stage,
    factualAck: patch.factualAck ?? cur.factualAck,
    enabled: patch.enabled ?? cur.enabled,
  };
  assertValid(next);
  const contentChanged = ['mode', 'variants', 'replacement', 'caseSensitive', 'wholeWord'].some((k) => k in patch);
  db().run(
    `UPDATE replacement_rules SET name = ?, mode = ?, variants_json = ?, replacement = ?, case_sensitive = ?, whole_word = ?, preserve_case = ?, priority = ?,
       enabled = ?, stage = ?, factual_ack = ?, disabled_reason = ?, updated_at = ? WHERE id = ? AND owner_id = ?`,
    [
      next.name.trim(),
      next.mode,
      JSON.stringify(next.variants.map((v) => v.trim()).filter(Boolean)),
      next.replacement,
      next.caseSensitive ? 1 : 0,
      next.wholeWord ? 1 : 0,
      next.preserveCase ? 1 : 0,
      Math.round(next.priority ?? 0),
      next.enabled ? 1 : 0,
      next.stage ?? 'before_ai',
      next.factualAck ? 1 : 0,
      // Re-enabling or editing the pattern clears an automatic "timed out" disable.
      patch.enabled === true || contentChanged ? null : cur.disabledReason,
      Date.now(),
      ruleId,
      ownerId,
    ],
  );
  audit({ userId: ownerId, action: 'text.rule_update', targetKind: 'replacement_rule', targetId: ruleId, data: { fields: Object.keys(patch).join(',') } });
  return getRule(ownerId, ruleId);
}

export function deleteRule(ownerId: string, ruleId: string) {
  getRule(ownerId, ruleId);
  db().run('UPDATE replacement_rules SET deleted_at = ?, updated_at = ? WHERE id = ? AND owner_id = ?', [Date.now(), Date.now(), ruleId, ownerId]);
  audit({ userId: ownerId, action: 'text.rule_delete', targetKind: 'replacement_rule', targetId: ruleId });
}

/** Undo a delete (APP01-F030 undo). */
export function restoreRule(ownerId: string, ruleId: string): RuleDto {
  getRule(ownerId, ruleId);
  db().run('UPDATE replacement_rules SET deleted_at = NULL, updated_at = ? WHERE id = ? AND owner_id = ?', [Date.now(), ruleId, ownerId]);
  audit({ userId: ownerId, action: 'text.rule_restore', targetKind: 'replacement_rule', targetId: ruleId });
  return getRule(ownerId, ruleId);
}

/** Safe-execution outcome: a pattern that exceeded the time limit is switched off with a visible reason. */
export function disableRuleForTimeout(ownerId: string, ruleId: string) {
  db().run("UPDATE replacement_rules SET enabled = 0, disabled_reason = 'timeout', updated_at = ? WHERE id = ? AND owner_id = ?", [Date.now(), ruleId, ownerId]);
  audit({ userId: ownerId, action: 'text.rule_timeout', targetKind: 'replacement_rule', targetId: ruleId });
}
