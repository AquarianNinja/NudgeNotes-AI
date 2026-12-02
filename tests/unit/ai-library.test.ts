import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import {
  createItem,
  deleteItem,
  duplicateItem,
  ensureUserLibrary,
  getItemDetail,
  getItemVersionConfig,
  listLibrary,
  previewOutline,
  resolveTemplate,
  seedBuiltinLibrary,
  setDefaultTemplate,
  setMeetingTemplate,
  updateItem,
} from '@/server/services/cs10-ai/library';
import { BUILTINS } from '@/server/services/cs10-ai/builtins';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { makeMeeting, makeUser } from '../helpers/factories';

const NOTE_BUILTINS = ['Executive Summary', 'Detailed Meeting Minutes', 'Action Items', 'Business Requirements', 'Technical Discussions', 'Client Meeting Notes', 'Decision Logs', 'Custom'];

describe('[X-08][APP01-F039] Template and Prompt Library', () => {
  it('seeds typed built-ins idempotently and gives each user an editable copy', () => {
    seedBuiltinLibrary();
    seedBuiltinLibrary();
    const globals = db().all<{ builtin_key: string }>('SELECT builtin_key FROM library_items WHERE owner_id IS NULL');
    expect(globals.length).toBe(BUILTINS.length);
    const u = makeUser();
    ensureUserLibrary(u.id);
    ensureUserLibrary(u.id);
    const notes = listLibrary(u.id, { type: 'note' });
    expect(notes.map((t) => t.name).sort()).toEqual([...NOTE_BUILTINS].sort());
    for (const type of ['mindnote', 'report', 'scorecard_section'] as const) expect(listLibrary(u.id, { type }).length).toBeGreaterThan(0);
    const exec = notes.find((t) => t.builtinKey === 'executive_summary')!;
    const detail = getItemDetail(u.id, exec.id);
    expect(detail.config.kind).toBe('note');
    if (detail.config.kind === 'note') {
      // Each template bundles instructions, sections, detail, style, format, extraction, clean-up and tone.
      expect(detail.config.sections.length).toBeGreaterThan(0);
      expect(detail.config).toHaveProperty('detail');
      expect(detail.config).toHaveProperty('style');
      expect(detail.config).toHaveProperty('outputFormat');
      expect(detail.config).toHaveProperty('extraction.risks', true);
      expect(detail.config).toHaveProperty('cleanupMode');
      expect(detail.config).toHaveProperty('tone');
    }
    // Another user's copy is separate.
    const other = makeUser();
    expect(() => getItemDetail(other.id, exec.id)).toThrow(/not found/i);
  });

  it('create, edit (new version), duplicate, rename, organise, enable/disable and delete', () => {
    const u = makeUser();
    const t = createItem(u.id, { type: 'note', name: 'Standup', folder: 'Team', config: { kind: 'note', sections: [{ key: 'summary', title: 'Summary', kind: 'summary' }] } });
    expect(t.versionNo).toBe(1);
    const v1 = t.currentVersionId!;
    const edited = updateItem(u.id, t.id, { config: { kind: 'note', detail: 'brief', sections: [{ key: 'summary', title: 'Summary', kind: 'summary' }, { key: 'blockers', title: 'Blockers', kind: 'risks' }] }, expectedVersionId: v1 });
    expect(edited.versionNo).toBe(2);
    expect(edited.versions.map((v) => v.versionNo)).toEqual([2, 1]);
    // Unchanged config → no new version.
    expect(updateItem(u.id, t.id, { config: edited.config }).versionNo).toBe(2);
    // Stale edit → conflict.
    expect(() => updateItem(u.id, t.id, { config: edited.config, expectedVersionId: v1 })).toThrow(/changed elsewhere/);
    // Old version still readable (template versioning).
    const old = getItemVersionConfig(u.id, t.id, v1);
    expect(old.config.kind === 'note' && old.config.sections.length).toBe(1);
    expect(updateItem(u.id, t.id, { name: 'Daily standup', folder: 'Rituals' })).toMatchObject({ name: 'Daily standup', folder: 'Rituals' });
    expect(updateItem(u.id, t.id, { enabled: false }).enabled).toBe(false);
    expect(listLibrary(u.id, { type: 'note', enabledOnly: true }).some((x) => x.id === t.id)).toBe(false);
    const copy = duplicateItem(u.id, t.id);
    expect(copy.name).toBe('Daily standup (copy)');
    expect(copy.builtinKey).toBeNull();
    deleteItem(u.id, t.id);
    expect(listLibrary(u.id).some((x) => x.id === t.id)).toBe(false);
    // Versions are kept so past notes keep their reference (F039.1).
    expect(db().get<{ n: number }>('SELECT COUNT(*) AS n FROM library_item_versions WHERE item_id = ?', [t.id])!.n).toBe(2);
    // Deleted built-ins are not re-added.
    const exec = listLibrary(u.id, { type: 'note' }).find((x) => x.builtinKey === 'executive_summary')!;
    deleteItem(u.id, exec.id);
    ensureUserLibrary(u.id);
    expect(listLibrary(u.id, { type: 'note' }).some((x) => x.builtinKey === 'executive_summary')).toBe(false);
  });

  it('validates configs: unique section keys, scorecard needs checklist items', () => {
    const u = makeUser();
    expect(() => createItem(u.id, { type: 'note', name: 'Bad', config: { kind: 'note', sections: [] } })).toThrow(/not valid/);
    expect(() =>
      createItem(u.id, { type: 'note', name: 'Dup', config: { kind: 'note', sections: [{ key: 'a', title: 'A', kind: 'list' }, { key: 'a', title: 'B', kind: 'list' }] } }),
    ).toThrow(/unique/);
    expect(() => createItem(u.id, { type: 'note', name: 'Sc', config: { kind: 'note', sections: [{ key: 'c', title: 'Coverage', kind: 'scorecard' }] } })).toThrow(/checklist/);
    expect(() => createItem(u.id, { type: 'note', name: 'Key', config: { kind: 'note', sections: [{ key: 'Bad Key!', title: 'A', kind: 'list' }] } })).toThrow(/not valid/);
  });

  it('[APP01-F022] global default with per-meeting override', () => {
    const u = makeUser();
    const notes = listLibrary(u.id, { type: 'note' });
    const decision = notes.find((t) => t.builtinKey === 'decision_log')!;
    const tech = notes.find((t) => t.builtinKey === 'technical_discussion')!;
    setDefaultTemplate(u.id, 'note', decision.id);
    expect(getSettings(u.id).defaultTemplateId).toBe(decision.id);
    expect(listLibrary(u.id, { type: 'note' }).find((t) => t.id === decision.id)!.isDefault).toBe(true);
    expect(() => updateItem(u.id, decision.id, { enabled: false })).toThrow(/another default/);
    const m = makeMeeting(u.id);
    setMeetingTemplate(u.id, m, tech.id);
    const pinned = getMeeting(m.id)!;
    expect(pinned.template_id).toBe(tech.id);
    expect(resolveTemplate(u.id, 'note', { meeting: pinned })).toMatchObject({ source: 'meeting_version' });
    expect(resolveTemplate(u.id, 'note', { meeting: pinned })!.item.id).toBe(tech.id);
    // Explicit choice wins (template switch / several formats from one transcript).
    expect(resolveTemplate(u.id, 'note', { meeting: pinned, explicitItemId: decision.id })!.item.id).toBe(decision.id);
    // Deleting the default clears it and falls back to the built-in.
    deleteItem(u.id, decision.id);
    expect(getSettings(u.id).defaultTemplateId).toBeNull();
  });

  it('preview before generation shows the structure without any AI call', () => {
    const u = makeUser();
    const exec = listLibrary(u.id, { type: 'note' }).find((t) => t.builtinKey === 'executive_summary')!;
    const p = previewOutline('note', getItemDetail(u.id, exec.id).config);
    expect(p.outline.map((o) => o.title)).toEqual(['Summary', 'Decisions', 'Next steps', 'Risks and open questions']);
    expect(p.skeletonMarkdown).toContain('## Decisions');
    expect(p.settings.find((s) => s.label === 'Level of detail')!.value).toBe('Brief');
    const sc = listLibrary(u.id, { type: 'scorecard_section' })[0];
    const sp = previewOutline('scorecard_section', getItemDetail(u.id, sc.id).config);
    expect(sp.skeletonMarkdown).toMatch(/never people/);
  });
});
