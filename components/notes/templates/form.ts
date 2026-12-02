/**
 * Template editor helpers (APP01-F039): key slugs and client-side validation that mirrors the server
 * (server/services/cs10-ai/library.ts#validateConfig) so errors show next to the field before saving.
 */
import { TemplateConfig } from '@/components/notes/template-config';

export type FieldErrors = Record<string, string>;

/** lower_snake key, max 40 chars, matching the template-config key regex. */
export function slugify(text: string, fallback = 'section') {
  const s = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40)
    .replace(/_+$/g, '');
  return s || fallback;
}

/** Normalise a key while typing (keeps trailing "_" so "my_key" can be typed). */
export function keyInput(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9_]/g, '_').slice(0, 40);
}

export function uniqueKey(base: string, taken: Iterable<string>) {
  const set = new Set(taken);
  if (!set.has(base)) return base;
  for (let i = 2; i < 1000; i++) {
    const k = `${base.slice(0, 36)}_${i}`;
    if (!set.has(k)) return k;
  }
  return `${base.slice(0, 30)}_${Date.now() % 100000}`;
}

/** Keep the key in sync with the title while the user has not edited the key themselves. */
export function nextKeyForTitle(oldTitle: string, oldKey: string, newTitle: string, fallback: string) {
  const auto = !oldKey || oldKey === slugify(oldTitle, fallback);
  return auto ? slugify(newTitle, fallback) : oldKey;
}

function issuesToErrors(issues: readonly { path: readonly PropertyKey[]; message: string }[], prefix = ''): FieldErrors {
  const out: FieldErrors = {};
  for (const i of issues) {
    const path = [prefix, ...i.path.map(String)].filter(Boolean).join('.');
    if (!out[path]) out[path] = i.message;
  }
  return out;
}

function duplicates(keys: string[]) {
  const seen = new Map<string, number>();
  const dup: number[] = [];
  keys.forEach((k, i) => {
    if (seen.has(k)) dup.push(i);
    else seen.set(k, i);
  });
  return dup;
}

/** Validate a draft config; returns errors keyed by dotted path ("sections.0.title"). */
export function validateDraft(config: TemplateConfig, meta: { name: string }): FieldErrors {
  const errors: FieldErrors = {};
  if (!meta.name.trim()) errors.name = 'Name is required';
  const parsed = TemplateConfig.safeParse(config);
  if (!parsed.success) Object.assign(errors, issuesToErrors(parsed.error.issues, 'config'));
  if (config.kind === 'note' || config.kind === 'report') {
    for (const i of duplicates(config.sections.map((s) => s.key))) errors[`config.sections.${i}.key`] ??= 'Each section needs a unique key';
    config.sections.forEach((s, si) => {
      if (s.kind === 'scorecard') {
        if (!s.checklist.length) errors[`config.sections.${si}.checklist`] ??= 'A scorecard section needs at least one checklist item';
        for (const i of duplicates(s.checklist.map((c) => c.key))) errors[`config.sections.${si}.checklist.${i}.key`] ??= 'Each checklist item needs a unique key';
      }
    });
  }
  if (config.kind === 'scorecard_section') {
    for (const i of duplicates(config.items.map((c) => c.key))) errors[`config.items.${i}.key`] ??= 'Each checklist item needs a unique key';
  }
  return errors;
}

/** Errors under a path prefix, re-keyed relative to it. */
export function scoped(errors: FieldErrors, prefix: string): FieldErrors {
  const out: FieldErrors = {};
  const p = `${prefix}.`;
  for (const [k, v] of Object.entries(errors)) {
    if (k === prefix) out[''] = v;
    else if (k.startsWith(p)) out[k.slice(p.length)] = v;
  }
  return out;
}

export function move<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr;
  const next = arr.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
