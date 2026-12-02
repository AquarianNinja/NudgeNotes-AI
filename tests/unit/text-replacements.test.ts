import { afterAll, describe, expect, it } from 'vitest';
import { makeUser } from '../helpers/factories';
import { db } from '@/server/db';
import {
  applySimpleRules,
  compileRule,
  detectConflicts,
  expandReplacement,
  validateRule,
  type ReplacementRule,
} from '@/lib/text/replace-engine';
import { changesFacts } from '@/lib/text/facts';
import { applyOwnerRules, applyRules, conflictsFor, previewRule } from '@/server/services/cs09-text/replacements';
import { createRule, deleteRule, getRule, listRules, restoreRule, updateRule } from '@/server/services/cs09-text/rules';
import { __stopSandboxForTests, sandboxMatch } from '@/server/services/cs09-text/regex-sandbox';

afterAll(() => __stopSandboxForTests());

let n = 0;
const rule = (p: Partial<ReplacementRule>): ReplacementRule => ({
  id: `r${++n}`,
  name: p.name ?? `Rule ${n}`,
  mode: 'simple',
  variants: [],
  replacement: '',
  caseSensitive: false,
  wholeWord: true,
  preserveCase: false,
  priority: 0,
  enabled: true,
  stage: 'before_ai',
  factualAck: false,
  createdAt: n,
  ...p,
});

describe('[APP01-F028][APP01-F029] simple word replacements — golden cases', () => {
  const golden: { name: string; rules: Partial<ReplacementRule>[]; input: string; expected: string }[] = [
    { name: 'several variants per rule', rules: [{ variants: ['cooper netties', 'cube ernetes'], replacement: 'Kubernetes' }], input: 'We run cooper netties and Cube Ernetes.', expected: 'We run Kubernetes and Kubernetes.' },
    { name: 'whole word only by default', rules: [{ variants: ['art'], replacement: 'ART' }], input: 'art, party, smart art', expected: 'ART, party, smart ART' },
    { name: 'substring when whole word is off', rules: [{ variants: ['colour'], replacement: 'color', wholeWord: false }], input: 'colours and colour', expected: 'colors and color' },
    { name: 'case-insensitive by default', rules: [{ variants: ['nudge notes'], replacement: 'Nudge Notes' }], input: 'NUDGE NOTES rocks; nudge notes too', expected: 'Nudge Notes rocks; Nudge Notes too' },
    { name: 'case-sensitive rule', rules: [{ variants: ['Apple'], replacement: 'Apple Inc.', caseSensitive: true }], input: 'Apple sells apple juice', expected: 'Apple Inc. sells apple juice' },
    { name: 'keep original capitals', rules: [{ variants: ['colour'], replacement: 'color', preserveCase: true }], input: 'Colour, COLOUR and colour', expected: 'Color, COLOR and color' },
    { name: 'flexible spaces in phrases', rules: [{ variants: ['new york'], replacement: 'New York' }], input: 'in new   york today', expected: 'in New York today' },
    { name: 'longest variant wins', rules: [{ variants: ['New York', 'New York City'], replacement: 'NYC' }], input: 'New York City and New York', expected: 'NYC and NYC' },
    { name: 'punctuation in variants', rules: [{ variants: ['c plus plus'], replacement: 'C++' }], input: 'I write c plus plus.', expected: 'I write C++.' },
    { name: 'unicode whole word', rules: [{ variants: ['café'], replacement: 'Café Nero' }], input: 'meet at café, not cafés', expected: 'meet at Café Nero, not cafés' },
    { name: 'deletion with empty replacement', rules: [{ variants: ['basically'], replacement: '' }], input: 'it is basically done', expected: 'it is  done' },
  ];
  for (const g of golden) {
    it(g.name, () => {
      expect(applySimpleRules(g.rules.map(rule), g.input).text).toBe(g.expected);
    });
  }
});

describe('[APP01-F030] advanced regex mode — dynamic replacements and sandboxed execution', () => {
  it('supports groups, named groups and case transforms', async () => {
    const r = rule({ mode: 'regex', variants: ['ticket (\\d+)'], replacement: 'TICKET-$1' });
    const named = rule({ mode: 'regex', variants: ['(?<first>\\p{L}+) (?<last>\\p{L}+) said'], replacement: '{{upper:$<last>}}, {{title:$<first>}} said', wholeWord: false });
    const out = await applyRules([r, named], ['see ticket 42 now', 'ada lovelace said hi']);
    expect(out.texts).toEqual(['see TICKET-42 now', 'LOVELACE, Ada said hi']);
    expect(expandReplacement('$$ $& $9', { index: 0, text: 'x', groups: [], named: null })).toBe('$ x ');
  });

  it('enforces the hard timeout on catastrophic patterns and keeps other rules working', async () => {
    const evil = rule({ name: 'Evil', mode: 'regex', variants: ['(a+)+$'], replacement: 'b', wholeWord: false, priority: 10 });
    const ok = rule({ name: 'Fine', variants: ['hello'], replacement: 'hi' });
    const input = `${'a'.repeat(40)}! hello`;
    const started = Date.now();
    const out = await applyRules([evil, ok], [input]);
    expect(Date.now() - started).toBeLessThan(5000);
    expect(out.timedOut).toEqual([evil.id]);
    expect(out.skipped.some((s) => s.ruleId === evil.id && s.reason === 'timeout')).toBe(true);
    expect(out.texts[0]).toBe(`${'a'.repeat(40)}! hi`);
    // The sandbox recovers with a fresh worker.
    const again = await sandboxMatch({ source: 'b+', flags: 'gu' }, ['abbbc']);
    expect(again.matches[0][0].text).toBe('bbb');
  });

  it('skips oversized input and limits pattern size', async () => {
    const big = 'x'.repeat(70_000);
    const res = await sandboxMatch({ source: 'x', flags: 'gu' }, ['xx', big]);
    expect(res.oversized).toEqual([1]);
    expect(validateRule({ name: 'Big', mode: 'regex', variants: ['a'.repeat(400)], replacement: 'b' }).ok).toBe(false);
  });

  it('times out rules owned by a user are switched off with a visible reason', async () => {
    const u = makeUser();
    const evil = createRule(u.id, { name: 'Slow', mode: 'regex', variants: ['(x+x+)+y'], replacement: 'z', wholeWord: false });
    const out = await applyOwnerRules(u.id, 'before_ai', [`${'x'.repeat(40)}`]);
    expect(out.timedOut).toEqual([evil.id]);
    expect(getRule(u.id, evil.id)).toMatchObject({ enabled: false, disabledReason: 'timeout' });
    // Editing the pattern clears the automatic disable reason.
    expect(updateRule(u.id, evil.id, { variants: ['x+y'], enabled: true })).toMatchObject({ enabled: true, disabledReason: null });
  });
});

describe('[APP01-F030] validation', () => {
  it('reports invalid patterns, empty matches, slow patterns and factual risk', () => {
    expect(validateRule({ name: 'Bad', mode: 'regex', variants: ['(unclosed'], replacement: 'x' }).errors[0]).toMatch(/Invalid pattern/);
    expect(validateRule({ name: 'Empty', mode: 'regex', variants: ['a*'], replacement: 'x', wholeWord: false }).errors[0]).toMatch(/empty text/);
    expect(validateRule({ name: 'Slow', mode: 'regex', variants: ['(a+)+b'], replacement: 'x', wholeWord: false }).warnings.map((w) => w.code)).toContain('slow_pattern');
    expect(validateRule({ name: 'Num', mode: 'simple', variants: ['five'], replacement: '5' }).warnings.map((w) => w.code)).toContain('factual');
    expect(validateRule({ name: '', mode: 'simple', variants: [], replacement: '' }).ok).toBe(false);
    expect(validateRule({ name: 'Loop', mode: 'simple', variants: ['kube'], replacement: 'kube ctl' }).warnings.map((w) => w.code)).toContain('reapplies');
    expect(compileRule({ mode: 'simple', variants: ['  '], caseSensitive: false, wholeWord: true }).ok).toBe(false);
  });
});

describe('[APP01-F031][OQ-19] replacements must not change factual meaning (conservative guard)', () => {
  it('skips changes to numbers, dates, amounts and negations unless the rule is confirmed', () => {
    const r = rule({ variants: ['fifteen'], replacement: '50' });
    const res = applySimpleRules([r], 'We need fifteen people');
    expect(res.text).toBe('We need fifteen people');
    expect(res.skipped[0]).toMatchObject({ reason: 'factual', before: 'fifteen', after: '50' });
    expect(applySimpleRules([{ ...r, factualAck: true }], 'We need fifteen people').text).toBe('We need 50 people');
    expect(changesFacts('k8s', 'Kubernetes')).toBe(false); // embedded digits are not figures
    expect(changesFacts('will not', "won't")).toBe(false); // polarity kept
    expect(changesFacts('on Monday', 'on Tuesday')).toBe(true);
    expect(changesFacts('$5', '£5')).toBe(true);
  });
});

describe('[APP01-F030] priorities and conflict detection', () => {
  it('runs higher priority first', () => {
    const a = rule({ name: 'A', variants: ['js'], replacement: 'JavaScript', priority: 1 });
    const b = rule({ name: 'B', variants: ['javascript'], replacement: 'JS', priority: 5 });
    // B runs first (no match), then A → "JavaScript".
    expect(applySimpleRules([a, b], 'I like js').text).toBe('I like JavaScript');
    // Swap priorities: A first → "JavaScript", then B rewrites it → "JS".
    expect(applySimpleRules([{ ...a, priority: 5 }, { ...b, priority: 1 }], 'I like js').text).toBe('I like JS');
  });

  it('detects duplicate variants, chains, cycles and overlaps', () => {
    const dupA = rule({ name: 'DupA', variants: ['acme'], replacement: 'ACME Ltd', priority: 9 });
    const dupB = rule({ name: 'DupB', variants: ['Acme'], replacement: 'Acme Corp', priority: 8 });
    const chainA = rule({ name: 'ChainA', variants: ['js'], replacement: 'javascript', priority: 7 });
    const chainB = rule({ name: 'ChainB', variants: ['javascript'], replacement: 'JavaScript (ECMAScript)', priority: 6 });
    const cycA = rule({ name: 'CycA', variants: ['colour'], replacement: 'color', priority: 5 });
    const cycB = rule({ name: 'CycB', variants: ['color'], replacement: 'colour', priority: 4 });
    const ovA = rule({ name: 'OvA', variants: ['new york city'], replacement: 'NYC', priority: 3 });
    const ovB = rule({ name: 'OvB', variants: ['york'], replacement: 'York', priority: 2 });
    const kinds = detectConflicts([dupA, dupB, chainA, chainB, cycA, cycB, ovA, ovB]).map((c) => `${c.kind}:${c.ruleIds.join('>')}`);
    expect(kinds).toContain(`duplicate_variant:${dupA.id}>${dupB.id}`);
    expect(kinds).toContain(`chain:${chainA.id}>${chainB.id}`);
    expect(kinds).toContain(`cycle:${cycA.id}>${cycB.id}`);
    expect(kinds).toContain(`overlap:${ovA.id}>${ovB.id}`);
    expect(detectConflicts([dupA, { ...dupB, enabled: false }])).toEqual([]); // disabled rules never conflict
  });

  it('checks regex rules for conflicts inside the sandbox', async () => {
    const a = rule({ name: 'Simple', variants: ['ticket'], replacement: 'issue 7', priority: 2, factualAck: true });
    const b = rule({ name: 'Regex', mode: 'regex', variants: ['issue \\d+'], replacement: 'ISSUE', priority: 1, factualAck: true });
    const c = await conflictsFor([a, b]);
    expect(c.map((x) => x.kind)).toEqual(['chain']);
  });
});

describe('[APP01-F028][APP01-F030] personal rules: per-rule on/off, undo delete, live preview', () => {
  it('stores rules per owner, soft-deletes and restores, and previews without saving', async () => {
    const u = makeUser();
    const other = makeUser();
    const r = createRule(u.id, { name: 'K8s', mode: 'simple', variants: ['cooper netties'], replacement: 'Kubernetes' });
    createRule(u.id, { name: 'K8s too', mode: 'simple', variants: ['Kubernetes'], replacement: 'K8s', priority: -1 });
    expect(listRules(other.id)).toEqual([]); // personal rules only
    expect(() => createRule(u.id, { name: 'Bad', mode: 'regex', variants: ['('], replacement: 'x' })).toThrow(/Invalid pattern/);
    updateRule(u.id, r.id, { enabled: false });
    expect((await applyOwnerRules(u.id, 'before_ai', ['cooper netties'])).texts[0]).toBe('cooper netties');
    updateRule(u.id, r.id, { enabled: true });
    deleteRule(u.id, r.id);
    expect(listRules(u.id).map((x) => x.id)).not.toContain(r.id);
    restoreRule(u.id, r.id);
    expect(listRules(u.id).map((x) => x.id)).toContain(r.id);
    const before = db().get<{ n: number }>('SELECT COUNT(*) AS n FROM replacement_rules')?.n;
    const p = await previewRule(u.id, { name: 'Draft', mode: 'simple', variants: ['acme'], replacement: 'ACME' }, 'acme and Acme');
    expect(p.output).toBe('ACME and ACME');
    expect(p.changes.map((c) => c.outIndex)).toEqual([0, 9]);
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM replacement_rules')?.n).toBe(before);
    const chainPreview = await previewRule(u.id, { id: r.id, name: 'K8s', mode: 'simple', variants: ['cooper netties'], replacement: 'Kubernetes' }, 'cooper netties');
    expect(chainPreview.combinedOutput).toBe('K8s');
    expect(chainPreview.conflicts.map((c) => c.kind)).toContain('chain');
  });
});
