/**
 * Template and Prompt Library item configs (X-08; APP01-F039 incl. merged F040/F041/F046/F047/F049/F050).
 * Pure zod — shared by the server (validation on every save) and the template editor (client).
 * One typed library: note, mindnote, report, scorecard_section. Every save creates an immutable version.
 */
import { z } from 'zod';

export const LIBRARY_TYPES = ['note', 'mindnote', 'report', 'scorecard_section'] as const;
export type LibraryType = (typeof LIBRARY_TYPES)[number];

export const LIBRARY_TYPE_LABEL: Record<LibraryType, string> = {
  note: 'Note templates',
  mindnote: 'MindNote templates',
  report: 'Report templates',
  scorecard_section: 'Checklist scorecards',
};

/** Must match NoteSection['kind'] in lib/contracts.ts. */
export const SECTION_KINDS = ['summary', 'paragraphs', 'list', 'decisions', 'actions', 'questions', 'risks', 'scorecard', 'custom'] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export const SECTION_KIND_LABEL: Record<SectionKind, string> = {
  summary: 'Summary paragraph',
  paragraphs: 'Narrative paragraphs',
  list: 'Bulleted points',
  decisions: 'Decisions',
  actions: 'Actions, owners and deadlines',
  questions: 'Open / unanswered questions',
  risks: 'Risks, dependencies and assumptions',
  scorecard: 'Checklist scorecard (coverage, no person scoring)',
  custom: 'Custom section',
};

const keyRe = /^[a-z0-9_]{1,40}$/;

export const ChecklistItemSpec = z.object({
  key: z.string().regex(keyRe, 'Use lower-case letters, digits or _'),
  label: z.string().trim().min(1).max(160),
  guidance: z.string().max(400).default(''),
});
export type ChecklistItemSpec = z.infer<typeof ChecklistItemSpec>;

export const SectionSpec = z.object({
  key: z.string().regex(keyRe, 'Use lower-case letters, digits or _'),
  title: z.string().trim().min(1).max(80),
  kind: z.enum(SECTION_KINDS),
  /** Custom prompt for this section (trusted: written by the owner). */
  prompt: z.string().max(2000).default(''),
  /** Only for kind 'scorecard' (APP01-F039.2): what the meeting should cover. */
  checklist: z.array(ChecklistItemSpec).max(30).default([]),
});
export type SectionSpec = z.infer<typeof SectionSpec>;

export const ExtractionSpec = z.object({
  decisions: z.boolean().default(true),
  actions: z.boolean().default(true),
  owners: z.boolean().default(true),
  deadlines: z.boolean().default(true),
  risks: z.boolean().default(true),
  dependencies: z.boolean().default(true),
  assumptions: z.boolean().default(true),
  questions: z.boolean().default(true),
});
export type ExtractionSpec = z.infer<typeof ExtractionSpec>;

export const NoteTemplateConfig = z.object({
  kind: z.literal('note'),
  instructions: z.string().max(4000).default(''),
  sections: z.array(SectionSpec).min(1).max(20),
  detail: z.enum(['brief', 'standard', 'detailed']).default('standard'),
  style: z.enum(['bullets', 'narrative', 'mixed']).default('mixed'),
  outputFormat: z.enum(['markdown', 'plain_text']).default('markdown'),
  extraction: ExtractionSpec.default(ExtractionSpec.parse({})),
  cleanupMode: z.enum(['verbatim', 'standard', 'professional']).default('standard'),
  tone: z.enum(['neutral', 'formal', 'friendly', 'concise']).default('neutral'),
  /** Local Only default for meetings recorded with this template (read by capture; F039). */
  localOnlyDefault: z.boolean().default(false),
});
export type NoteTemplateConfig = z.infer<typeof NoteTemplateConfig>;

export const MindNoteTemplateConfig = z.object({
  kind: z.literal('mindnote'),
  instructions: z.string().max(4000).default(''),
  focus: z.enum(['topics', 'decisions', 'chronology']).default('topics'),
  depth: z.number().int().min(2).max(4).default(3),
  includeActions: z.boolean().default(true),
  includeQuestions: z.boolean().default(true),
  includeEvolution: z.boolean().default(true),
  defaultLayout: z.enum(['radial', 'tree', 'horizontal']).default('horizontal'),
  theme: z.enum(['calm', 'mono', 'warm']).default('calm'),
});
export type MindNoteTemplateConfig = z.infer<typeof MindNoteTemplateConfig>;

export const ReportTemplateConfig = z.object({
  kind: z.literal('report'),
  instructions: z.string().max(4000).default(''),
  sections: z.array(SectionSpec).min(1).max(12),
  detail: z.enum(['brief', 'standard', 'detailed']).default('standard'),
  tone: z.enum(['neutral', 'formal', 'friendly', 'concise']).default('neutral'),
});
export type ReportTemplateConfig = z.infer<typeof ReportTemplateConfig>;

export const ScorecardTemplateConfig = z.object({
  kind: z.literal('scorecard_section'),
  description: z.string().max(600).default(''),
  items: z.array(ChecklistItemSpec).min(1).max(30),
});
export type ScorecardTemplateConfig = z.infer<typeof ScorecardTemplateConfig>;

export const TemplateConfig = z.discriminatedUnion('kind', [NoteTemplateConfig, MindNoteTemplateConfig, ReportTemplateConfig, ScorecardTemplateConfig]);
export type TemplateConfig = z.infer<typeof TemplateConfig>;

export function configKindFor(type: LibraryType): TemplateConfig['kind'] {
  return type;
}

/** Blank config for "New template" (Custom). */
export function blankConfig(type: LibraryType): TemplateConfig {
  switch (type) {
    case 'note':
      return NoteTemplateConfig.parse({
        kind: 'note',
        sections: [
          { key: 'summary', title: 'Summary', kind: 'summary' },
          { key: 'key_points', title: 'Key points', kind: 'list' },
          { key: 'actions', title: 'Actions', kind: 'actions' },
        ],
      });
    case 'mindnote':
      return MindNoteTemplateConfig.parse({ kind: 'mindnote' });
    case 'report':
      return ReportTemplateConfig.parse({
        kind: 'report',
        sections: [
          { key: 'overview', title: 'Overview', kind: 'summary' },
          { key: 'decisions', title: 'Decisions', kind: 'decisions' },
          { key: 'actions', title: 'Open actions', kind: 'actions' },
        ],
      });
    case 'scorecard_section':
      return ScorecardTemplateConfig.parse({ kind: 'scorecard_section', items: [{ key: 'item_1', label: 'First topic to cover' }] });
  }
}

export const DETAIL_LABEL = { brief: 'Brief', standard: 'Standard', detailed: 'Detailed' } as const;
export const STYLE_LABEL = { bullets: 'Bullet points', narrative: 'Narrative', mixed: 'Mixed' } as const;
export const TONE_LABEL = { neutral: 'Neutral', formal: 'Formal', friendly: 'Friendly', concise: 'Concise' } as const;
export const CLEANUP_LABEL = { verbatim: 'Verbatim', standard: 'Standard', professional: 'Professional' } as const;
