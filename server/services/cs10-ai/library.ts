import 'server-only';
import crypto from 'node:crypto';
import { z } from 'zod';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, conflict, notFound } from '@/server/lib/http';
import { getSettings, updateSettings, type UserSettings } from '@/server/services/cs01-identity/settings';
import { updateMeeting, type MeetingRow } from '@/server/services/cs02-core/meetings';
import { BUILTINS, FALLBACK_BUILTIN } from './builtins';
import {
  TemplateConfig,
  DETAIL_LABEL,
  STYLE_LABEL,
  TONE_LABEL,
  CLEANUP_LABEL,
  SECTION_KIND_LABEL,
  type LibraryType,
  type MindNoteTemplateConfig,
  type NoteTemplateConfig,
  type ReportTemplateConfig,
  type ScorecardTemplateConfig,
} from '@/components/notes/template-config';
import type { TemplateDetailDTO, TemplatePreviewDTO, TemplateSummaryDTO } from '@/components/notes/types';

/**
 * One Template and Prompt Library with typed items (X-08; APP01-F039, F039.1).
 * - Built-ins are seeded once (owner_id NULL) and copied into each user's library on first use, so
 *   users can edit, rename, organise, enable/disable or delete them like their own (OQ-23: personal in R1).
 * - Every config save is a new immutable library_item_versions row. Notes record the version they
 *   were generated with, so editing or deleting a template never affects past notes (F039.1).
 * - A new default applies to NEW meetings only: defaults are recorded in template_default_history and a
 *   meeting without its own template uses the default that was in effect when it was created.
 */
export interface LibraryItemRow {
  id: string;
  owner_id: string | null;
  type: LibraryType;
  builtin_key: string | null;
  name: string;
  description: string | null;
  folder: string | null;
  enabled: number;
  current_version_id: string | null;
  created_at: number;
  updated_at: number;
  deleted_at: number | null;
}

export interface LibraryVersionRow {
  id: string;
  item_id: string;
  version_no: number;
  config_json: string;
  created_at: number;
}

export interface ResolvedTemplate<C extends TemplateConfig = TemplateConfig> {
  item: LibraryItemRow;
  version: LibraryVersionRow;
  config: C;
  source: 'explicit' | 'meeting_version' | 'meeting_item' | 'default_at_creation' | 'default' | 'builtin';
}

type ConfigFor<T extends LibraryType> = T extends 'note'
  ? NoteTemplateConfig
  : T extends 'mindnote'
    ? MindNoteTemplateConfig
    : T extends 'report'
      ? ReportTemplateConfig
      : ScorecardTemplateConfig;

const DEFAULT_SETTING: Partial<Record<LibraryType, keyof UserSettings>> = {
  note: 'defaultTemplateId',
  mindnote: 'defaultMindNoteTemplateId',
  report: 'defaultReportTemplateId',
};

const hashOf = (v: unknown) => crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');

// ───────────── Seeding ─────────────
type G = { __nudgeAiLibrarySeeded?: boolean };
const g = globalThis as unknown as G;

/** Idempotent: upsert global built-ins; a changed built-in gets a new version (users' copies untouched). */
export function seedBuiltinLibrary() {
  const now = Date.now();
  db().tx(() => {
    for (const b of BUILTINS) {
      const row = db().get<LibraryItemRow>('SELECT * FROM library_items WHERE owner_id IS NULL AND builtin_key = ?', [b.key]);
      if (!row) {
        const id = newId();
        const vid = newId();
        db().run(
          `INSERT INTO library_items (id, owner_id, type, builtin_key, name, description, folder, enabled, current_version_id, created_at, updated_at)
           VALUES (?, NULL, ?, ?, ?, ?, 'Built-in', 1, ?, ?, ?)`,
          [id, b.type, b.key, b.name, b.description, vid, now, now],
        );
        db().run('INSERT INTO library_item_versions (id, item_id, version_no, config_json, created_at) VALUES (?, ?, 1, ?, ?)', [vid, id, JSON.stringify(b.config), now]);
        continue;
      }
      const cur = row.current_version_id ? db().get<LibraryVersionRow>('SELECT * FROM library_item_versions WHERE id = ?', [row.current_version_id]) : undefined;
      if (!cur || hashOf(JSON.parse(cur.config_json)) !== hashOf(b.config)) {
        const vid = newId();
        const next = (db().get<{ n: number }>('SELECT COALESCE(MAX(version_no), 0) + 1 AS n FROM library_item_versions WHERE item_id = ?', [row.id])?.n ?? 1) as number;
        db().run('INSERT INTO library_item_versions (id, item_id, version_no, config_json, created_at) VALUES (?, ?, ?, ?, ?)', [vid, row.id, next, JSON.stringify(b.config), now]);
        db().run('UPDATE library_items SET current_version_id = ?, name = ?, description = ?, updated_at = ? WHERE id = ?', [vid, b.name, b.description, now, row.id]);
      }
    }
  });
  g.__nudgeAiLibrarySeeded = true;
}

/** Copy any built-in the user has never had (deleted copies stay deleted). */
export function ensureUserLibrary(userId: string) {
  if (!g.__nudgeAiLibrarySeeded) seedBuiltinLibrary();
  const have = new Set(
    db()
      .all<{ builtin_key: string }>('SELECT builtin_key FROM library_items WHERE owner_id = ? AND builtin_key IS NOT NULL', [userId])
      .map((r) => r.builtin_key),
  );
  const missing = BUILTINS.filter((b) => !have.has(b.key));
  if (!missing.length) return;
  const now = Date.now();
  db().tx(() => {
    for (const b of missing) {
      const src = db().get<LibraryItemRow & { config_json: string }>(
        `SELECT i.*, v.config_json FROM library_items i JOIN library_item_versions v ON v.id = i.current_version_id
          WHERE i.owner_id IS NULL AND i.builtin_key = ?`,
        [b.key],
      );
      const id = newId();
      const vid = newId();
      db().run(
        `INSERT INTO library_items (id, owner_id, type, builtin_key, name, description, folder, enabled, current_version_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, NULL, 1, ?, ?, ?)`,
        [id, userId, b.type, b.key, b.name, b.description, vid, now, now],
      );
      db().run('INSERT INTO library_item_versions (id, item_id, version_no, config_json, created_at) VALUES (?, ?, 1, ?, ?)', [
        vid,
        id,
        src?.config_json ?? JSON.stringify(b.config),
        now,
      ]);
    }
  });
}

// ───────────── Reads ─────────────
export function getVersionRow(versionId: string) {
  return db().get<LibraryVersionRow>('SELECT * FROM library_item_versions WHERE id = ?', [versionId]);
}

export function getItemRow(itemId: string) {
  return db().get<LibraryItemRow>('SELECT * FROM library_items WHERE id = ?', [itemId]);
}

export function parseStoredConfig<T extends LibraryType>(type: T, json: string): ConfigFor<T> {
  const parsed = TemplateConfig.safeParse({ ...JSON.parse(json), kind: type });
  if (!parsed.success) throw new Error('library_config_invalid');
  return parsed.data as ConfigFor<T>;
}

export function getOwnedItem(userId: string, itemId: string): LibraryItemRow {
  const row = getItemRow(itemId);
  if (!row || row.owner_id !== userId || row.deleted_at) throw notFound('Template not found');
  return row;
}

export function defaultItemId(userId: string, type: LibraryType): string | null {
  const key = DEFAULT_SETTING[type];
  if (!key) return null;
  return (getSettings(userId)[key] as string | null) ?? null;
}

function versionNo(versionId: string | null) {
  if (!versionId) return 0;
  return getVersionRow(versionId)?.version_no ?? 0;
}

export function toSummary(row: LibraryItemRow, defaultId: string | null): TemplateSummaryDTO {
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    description: row.description,
    folder: row.folder,
    enabled: !!row.enabled,
    isDefault: defaultId === row.id,
    builtinKey: row.builtin_key,
    currentVersionId: row.current_version_id,
    versionNo: versionNo(row.current_version_id),
    updatedAt: row.updated_at,
  };
}

export function listLibrary(userId: string, opts: { type?: LibraryType; enabledOnly?: boolean } = {}): TemplateSummaryDTO[] {
  ensureUserLibrary(userId);
  const where = ['owner_id = ?', 'deleted_at IS NULL'];
  const params: string[] = [userId];
  if (opts.type) {
    where.push('type = ?');
    params.push(opts.type);
  }
  if (opts.enabledOnly) where.push('enabled = 1');
  const rows = db().all<LibraryItemRow>(`SELECT * FROM library_items WHERE ${where.join(' AND ')} ORDER BY type, COALESCE(folder, ''), name COLLATE NOCASE`, params);
  const defaults = new Map<LibraryType, string | null>();
  return rows.map((r) => {
    if (!defaults.has(r.type)) defaults.set(r.type, defaultItemId(userId, r.type));
    return toSummary(r, defaults.get(r.type) ?? null);
  });
}

export function getItemDetail(userId: string, itemId: string): TemplateDetailDTO {
  const row = getOwnedItem(userId, itemId);
  const version = row.current_version_id ? getVersionRow(row.current_version_id) : undefined;
  if (!version) throw notFound('Template version not found');
  const versions = db().all<LibraryVersionRow>('SELECT id, item_id, version_no, created_at, \'\' AS config_json FROM library_item_versions WHERE item_id = ? ORDER BY version_no DESC', [row.id]);
  return {
    ...toSummary(row, defaultItemId(userId, row.type)),
    config: parseStoredConfig(row.type, version.config_json),
    versions: versions.map((v) => ({ id: v.id, versionNo: v.version_no, createdAt: v.created_at })),
  };
}

export function getItemVersionConfig(userId: string, itemId: string, versionId: string) {
  const row = getOwnedItem(userId, itemId);
  const v = getVersionRow(versionId);
  if (!v || v.item_id !== row.id) throw notFound('Template version not found');
  return { versionId: v.id, versionNo: v.version_no, createdAt: v.created_at, config: parseStoredConfig(row.type, v.config_json) };
}

// ───────────── Writes (APP01-F039: create, edit, duplicate, rename, organise, enable, disable, delete) ─────────────
export function validateConfig(type: LibraryType, raw: unknown): TemplateConfig {
  const parsed = TemplateConfig.safeParse({ ...(raw && typeof raw === 'object' ? raw : {}), kind: type });
  if (!parsed.success) throw badRequest('Template settings are not valid', { issues: z.treeifyError(parsed.error) });
  const cfg = parsed.data;
  if (cfg.kind === 'note' || cfg.kind === 'report') {
    const keys = cfg.sections.map((s) => s.key);
    if (new Set(keys).size !== keys.length) throw badRequest('Each section needs a unique key');
    for (const s of cfg.sections) {
      if (s.kind === 'scorecard' && !s.checklist.length) throw badRequest(`Scorecard section "${s.title}" needs at least one checklist item`);
    }
  }
  if (cfg.kind === 'scorecard_section') {
    const keys = cfg.items.map((s) => s.key);
    if (new Set(keys).size !== keys.length) throw badRequest('Each checklist item needs a unique key');
  }
  return cfg;
}

const cleanText = (s: string | null | undefined, max: number) => (s == null ? null : s.trim().slice(0, max) || null);

export function createItem(userId: string, input: { type: LibraryType; name: string; description?: string | null; folder?: string | null; config: unknown }) {
  ensureUserLibrary(userId);
  const cfg = validateConfig(input.type, input.config);
  const id = newId();
  const vid = newId();
  const now = Date.now();
  db().tx(() => {
    db().run(
      `INSERT INTO library_items (id, owner_id, type, builtin_key, name, description, folder, enabled, current_version_id, created_at, updated_at)
       VALUES (?, ?, ?, NULL, ?, ?, ?, 1, ?, ?, ?)`,
      [id, userId, input.type, input.name.trim().slice(0, 120), cleanText(input.description, 400), cleanText(input.folder, 60), vid, now, now],
    );
    db().run('INSERT INTO library_item_versions (id, item_id, version_no, config_json, created_at) VALUES (?, ?, 1, ?, ?)', [vid, id, JSON.stringify(cfg), now]);
  });
  return getItemDetail(userId, id);
}

export function updateItem(
  userId: string,
  itemId: string,
  patch: { name?: string; description?: string | null; folder?: string | null; enabled?: boolean; config?: unknown; expectedVersionId?: string | null },
) {
  const row = getOwnedItem(userId, itemId);
  const now = Date.now();
  db().tx(() => {
    if (patch.config !== undefined) {
      if (patch.expectedVersionId !== undefined && patch.expectedVersionId !== row.current_version_id) {
        throw conflict('This template changed elsewhere. Reload to see the latest version.', { currentVersionId: row.current_version_id });
      }
      const cfg = validateConfig(row.type, patch.config);
      const cur = row.current_version_id ? getVersionRow(row.current_version_id) : undefined;
      if (!cur || hashOf(JSON.parse(cur.config_json)) !== hashOf(cfg)) {
        const vid = newId();
        const next = (db().get<{ n: number }>('SELECT COALESCE(MAX(version_no), 0) + 1 AS n FROM library_item_versions WHERE item_id = ?', [row.id])?.n ?? 1) as number;
        db().run('INSERT INTO library_item_versions (id, item_id, version_no, config_json, created_at) VALUES (?, ?, ?, ?, ?)', [vid, row.id, next, JSON.stringify(cfg), now]);
        db().run('UPDATE library_items SET current_version_id = ?, updated_at = ? WHERE id = ?', [vid, now, row.id]);
      }
    }
    const fields: Record<string, string | number | null> = {};
    if (patch.name !== undefined) {
      const name = patch.name.trim().slice(0, 120);
      if (!name) throw badRequest('Name is required');
      fields.name = name;
    }
    if (patch.description !== undefined) fields.description = cleanText(patch.description, 400);
    if (patch.folder !== undefined) fields.folder = cleanText(patch.folder, 60);
    if (patch.enabled !== undefined) {
      if (!patch.enabled && defaultItemId(userId, row.type) === row.id) throw badRequest('Choose another default before disabling this template');
      fields.enabled = patch.enabled ? 1 : 0;
    }
    const keys = Object.keys(fields);
    if (keys.length) {
      db().run(`UPDATE library_items SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, [...keys.map((k) => fields[k]), now, row.id]);
    }
  });
  return getItemDetail(userId, itemId);
}

export function duplicateItem(userId: string, itemId: string, name?: string) {
  const row = getOwnedItem(userId, itemId);
  const v = row.current_version_id ? getVersionRow(row.current_version_id) : undefined;
  if (!v) throw notFound('Template version not found');
  return createItem(userId, {
    type: row.type,
    name: name?.trim() || `${row.name} (copy)`,
    description: row.description,
    folder: row.folder,
    config: JSON.parse(v.config_json),
  });
}

/** Soft delete: versions are kept so past notes keep their template reference (F039.1). */
export function deleteItem(userId: string, itemId: string) {
  const row = getOwnedItem(userId, itemId);
  db().run('UPDATE library_items SET deleted_at = ?, enabled = 0, updated_at = ? WHERE id = ?', [Date.now(), Date.now(), row.id]);
  const key = DEFAULT_SETTING[row.type];
  if (key && defaultItemId(userId, row.type) === row.id) {
    updateSettings(userId, { [key]: null } as Partial<UserSettings>);
    db().run('INSERT INTO template_default_history (id, user_id, type, item_id, set_at) VALUES (?, ?, ?, ?, ?)', [newId(), userId, row.type, '', Date.now()]);
  }
}

/** Global default (APP01-F022/F039). Applies to meetings created from now on (F039.1). */
export function setDefaultTemplate(userId: string, type: LibraryType, itemId: string) {
  const key = DEFAULT_SETTING[type];
  if (!key) throw badRequest('This library type has no default');
  const row = getOwnedItem(userId, itemId);
  if (row.type !== type) throw badRequest('Template type does not match');
  if (!row.enabled) throw badRequest('Enable the template before making it the default');
  updateSettings(userId, { [key]: row.id } as Partial<UserSettings>);
  db().run('INSERT INTO template_default_history (id, user_id, type, item_id, set_at) VALUES (?, ?, ?, ?, ?)', [newId(), userId, type, row.id, Date.now()]);
}

// ───────────── Resolution ─────────────
function usable(userId: string, itemId: string | null | undefined, type: LibraryType): LibraryItemRow | null {
  if (!itemId) return null;
  const row = getItemRow(itemId);
  if (!row || row.owner_id !== userId || row.deleted_at || row.type !== type || !row.current_version_id) return null;
  return row;
}

function resolved<T extends LibraryType>(row: LibraryItemRow, versionId: string, source: ResolvedTemplate['source']): ResolvedTemplate<ConfigFor<T>> | null {
  const v = getVersionRow(versionId);
  if (!v) return null;
  return { item: row, version: v, config: parseStoredConfig(row.type, v.config_json) as ConfigFor<T>, source };
}

/** The default that was in effect when `at` happened ('' entries mean "no default"). */
function defaultInEffectAt(userId: string, type: LibraryType, at: number): { known: boolean; itemId: string | null } {
  const anyRow = db().get('SELECT 1 FROM template_default_history WHERE user_id = ? AND type = ? LIMIT 1', [userId, type]);
  if (!anyRow) return { known: false, itemId: null };
  const r = db().get<{ item_id: string }>('SELECT item_id FROM template_default_history WHERE user_id = ? AND type = ? AND set_at <= ? ORDER BY set_at DESC LIMIT 1', [
    userId,
    type,
    at,
  ]);
  return { known: true, itemId: r?.item_id || null };
}

function builtinCopy(userId: string, type: LibraryType): LibraryItemRow | null {
  ensureUserLibrary(userId);
  const key = FALLBACK_BUILTIN[type];
  return (
    db().get<LibraryItemRow>('SELECT * FROM library_items WHERE owner_id = ? AND builtin_key = ? AND deleted_at IS NULL', [userId, key]) ??
    db().get<LibraryItemRow>('SELECT * FROM library_items WHERE owner_id = ? AND type = ? AND deleted_at IS NULL AND enabled = 1 ORDER BY created_at LIMIT 1', [userId, type]) ??
    null
  );
}

/**
 * Which template a generation uses. Priority: explicit choice > meeting's pinned version > meeting's template >
 * default in effect when the meeting was created > current default > built-in. In-progress jobs pin the
 * version they started with in ai_runs (F039.1), so later edits never change a running generation.
 */
export function resolveTemplate<T extends LibraryType>(
  userId: string,
  type: T,
  opts: { explicitItemId?: string | null; explicitVersionId?: string | null; meeting?: Pick<MeetingRow, 'template_id' | 'template_version_id' | 'created_at'> | null } = {},
): ResolvedTemplate<ConfigFor<T>> | null {
  ensureUserLibrary(userId);
  if (opts.explicitVersionId) {
    const v = getVersionRow(opts.explicitVersionId);
    const row = v ? getItemRow(v.item_id) : undefined;
    if (v && row && row.owner_id === userId && row.type === type) return resolved<T>(row, v.id, 'explicit');
  }
  const explicit = usable(userId, opts.explicitItemId, type);
  if (explicit) return resolved<T>(explicit, explicit.current_version_id!, 'explicit');
  const m = opts.meeting;
  if (m && type === 'note') {
    if (m.template_version_id) {
      const v = getVersionRow(m.template_version_id);
      const row = v ? getItemRow(v.item_id) : undefined;
      if (v && row && row.owner_id === userId && row.type === 'note') return resolved<T>(row, v.id, 'meeting_version');
    }
    const mi = usable(userId, m.template_id, type);
    if (mi) return resolved<T>(mi, mi.current_version_id!, 'meeting_item');
    const atCreation = defaultInEffectAt(userId, type, m.created_at);
    if (atCreation.known) {
      const d = usable(userId, atCreation.itemId, type);
      if (d) return resolved<T>(d, d.current_version_id!, 'default_at_creation');
      if (!atCreation.itemId) {
        const b = builtinCopy(userId, type);
        if (b?.current_version_id) return resolved<T>(b, b.current_version_id, 'builtin');
      }
    }
  }
  const d = usable(userId, defaultItemId(userId, type), type);
  if (d && d.enabled) return resolved<T>(d, d.current_version_id!, 'default');
  const b = builtinCopy(userId, type);
  if (b?.current_version_id) return resolved<T>(b, b.current_version_id, 'builtin');
  return null;
}

/** Per-meeting override (APP01-F022): pins the template's current version for this meeting. */
export function setMeetingTemplate(userId: string, meeting: MeetingRow, itemId: string | null) {
  if (!itemId) {
    updateMeeting(meeting.id, { template_id: null, template_version_id: null });
    return null;
  }
  const row = getOwnedItem(userId, itemId);
  if (row.type !== 'note') throw badRequest('Choose a note template');
  updateMeeting(meeting.id, { template_id: row.id, template_version_id: row.current_version_id });
  return row;
}

export function templateNameForVersion(versionId: string | null | undefined): string | null {
  if (!versionId) return null;
  const r = db().get<{ name: string; version_no: number }>(
    'SELECT i.name, v.version_no FROM library_item_versions v JOIN library_items i ON i.id = v.item_id WHERE v.id = ?',
    [versionId],
  );
  return r ? `${r.name} · v${r.version_no}` : null;
}

// ───────────── Preview before generation (APP01-F039) ─────────────
const ITEM_HINT: Record<string, string> = {
  summary: '_A short paragraph summarising the meeting._',
  paragraphs: '_Paragraphs following the discussion._',
  list: '- _Point established in the transcript_ · ⟶ evidence',
  decisions: '- **Decision** — _what was decided_ · ⟶ evidence',
  actions: '- [ ] _Action_ — owner _(Speaker)_ · due _(if stated)_ · ⟶ evidence',
  questions: '- _Question left unanswered_ · ⟶ evidence',
  risks: '- _Risk / dependency / assumption_ · ⟶ evidence',
  custom: '_Content following your section prompt._',
};

export function previewOutline(type: LibraryType, cfg: TemplateConfig): Omit<TemplatePreviewDTO, 'templateId' | 'versionId' | 'name' | 'estimate'> {
  if (cfg.kind === 'note' || cfg.kind === 'report') {
    const outline = cfg.sections.map((s) => ({ key: s.key, title: s.title, kind: SECTION_KIND_LABEL[s.kind], prompt: s.prompt, checklist: s.checklist.map((c) => c.label) }));
    const md = cfg.sections
      .map((s) => {
        const body = s.kind === 'scorecard' ? s.checklist.map((c) => `- ☐ ${c.label} — covered / not covered · ⟶ evidence`).join('\n') + `\n\n_Score: n of ${s.checklist.length} covered_` : ITEM_HINT[s.kind];
        return `## ${s.title}\n\n${body}`;
      })
      .join('\n\n');
    const settings =
      cfg.kind === 'note'
        ? [
            { label: 'Level of detail', value: DETAIL_LABEL[cfg.detail] },
            { label: 'Writing style', value: STYLE_LABEL[cfg.style] },
            { label: 'Tone', value: TONE_LABEL[cfg.tone] },
            { label: 'Clean-up mode', value: CLEANUP_LABEL[cfg.cleanupMode] },
            { label: 'Output format', value: cfg.outputFormat === 'markdown' ? 'Formatted (Markdown)' : 'Plain text' },
            {
              label: 'Structured extraction',
              value:
                Object.entries(cfg.extraction)
                  .filter(([, on]) => on)
                  .map(([k]) => k)
                  .join(', ') || 'None',
            },
          ]
        : [
            { label: 'Level of detail', value: DETAIL_LABEL[cfg.detail] },
            { label: 'Tone', value: TONE_LABEL[cfg.tone] },
          ];
    return { outline, skeletonMarkdown: md, settings };
  }
  if (cfg.kind === 'mindnote') {
    return {
      outline: [{ key: 'map', title: 'Mind map', kind: `Focus: ${cfg.focus}`, prompt: cfg.instructions, checklist: [] }],
      skeletonMarkdown: `# Central topic\n\n- Topic\n  - Sub-point ⟶ evidence\n  - Decision ⟶ evidence\n${cfg.includeActions ? '  - Action ⟶ Action Center\n' : ''}${cfg.includeQuestions ? '  - Question ⟶ evidence\n' : ''}`,
      settings: [
        { label: 'Focus', value: cfg.focus },
        { label: 'Depth', value: String(cfg.depth) },
        { label: 'Layout', value: cfg.defaultLayout },
        { label: 'Theme', value: cfg.theme },
        { label: 'Discussion evolution', value: cfg.includeEvolution ? 'On' : 'Off' },
      ],
    };
  }
  return {
    outline: cfg.items.map((i) => ({ key: i.key, title: i.label, kind: 'Checklist item', prompt: i.guidance, checklist: [] })),
    skeletonMarkdown: cfg.items.map((i) => `- ☐ ${i.label} — covered / not covered · ⟶ evidence`).join('\n') + `\n\n_Score: n of ${cfg.items.length} covered — meeting coverage only, never people._`,
    settings: [{ label: 'Items', value: String(cfg.items.length) }],
  };
}
