import 'server-only';
import type { z } from 'zod';
import type { LibraryType, TemplateConfig } from '@/components/notes/template-config';
import { MindNoteTemplateConfig, NoteTemplateConfig, ReportTemplateConfig, ScorecardTemplateConfig } from '@/components/notes/template-config';

/**
 * Built-in Template and Prompt Library items (X-08). APP01-F039 built-in note templates:
 * Executive Summary, Detailed Meeting Minutes, Action Items, Business Requirements, Technical Discussions,
 * Client Meeting Notes, Decision Logs, Custom. Plus R1 MindNote (UF-01), report (APP12-F001) and
 * checklist-scorecard (APP01-F039.2) items. Each user gets an editable copy; built-ins are the source.
 */
export interface BuiltinDef {
  key: string;
  type: LibraryType;
  name: string;
  description: string;
  config: TemplateConfig;
}

const note = (c: Omit<z.input<typeof NoteTemplateConfig>, 'kind'>) => NoteTemplateConfig.parse({ kind: 'note', ...c });

export const BUILTINS: BuiltinDef[] = [
  {
    key: 'executive_summary',
    type: 'note',
    name: 'Executive Summary',
    description: 'A short, decision-focused summary for busy readers.',
    config: note({
      instructions: 'Write for a senior reader who did not attend. Lead with outcomes. Keep it short.',
      detail: 'brief',
      style: 'mixed',
      sections: [
        { key: 'summary', title: 'Summary', kind: 'summary', prompt: 'Three to five sentences on purpose and outcomes.', checklist: [] },
        { key: 'decisions', title: 'Decisions', kind: 'decisions', prompt: '', checklist: [] },
        { key: 'actions', title: 'Next steps', kind: 'actions', prompt: 'Only actions explicitly agreed in the meeting.', checklist: [] },
        { key: 'risks', title: 'Risks and open questions', kind: 'risks', prompt: '', checklist: [] },
      ],
    }),
  },
  {
    key: 'detailed_minutes',
    type: 'note',
    name: 'Detailed Meeting Minutes',
    description: 'Topic-by-topic minutes with who said what, decisions and actions.',
    config: note({
      instructions: 'Produce formal minutes. Follow the order of discussion. Attribute statements to speakers.',
      detail: 'detailed',
      style: 'narrative',
      tone: 'formal',
      sections: [
        { key: 'summary', title: 'Summary', kind: 'summary', prompt: '', checklist: [] },
        { key: 'discussion', title: 'Discussion', kind: 'paragraphs', prompt: 'One sub-heading per topic, in the order discussed.', checklist: [] },
        { key: 'decisions', title: 'Decisions', kind: 'decisions', prompt: '', checklist: [] },
        { key: 'actions', title: 'Actions', kind: 'actions', prompt: '', checklist: [] },
        { key: 'questions', title: 'Unanswered questions', kind: 'questions', prompt: '', checklist: [] },
      ],
    }),
  },
  {
    key: 'action_items',
    type: 'note',
    name: 'Action Items',
    description: 'Just the actions, owners and deadlines — nothing else.',
    config: note({
      instructions: 'List only actions that were stated or agreed. Never infer an owner or a deadline.',
      detail: 'brief',
      style: 'bullets',
      sections: [
        { key: 'actions', title: 'Actions', kind: 'actions', prompt: '', checklist: [] },
        { key: 'questions', title: 'Follow-up questions', kind: 'questions', prompt: '', checklist: [] },
      ],
    }),
  },
  {
    key: 'business_requirements',
    type: 'note',
    name: 'Business Requirements',
    description: 'Requirements, constraints, assumptions and dependencies from a discovery session.',
    config: note({
      instructions: 'Capture requirements as stated. Separate must-haves from nice-to-haves only when the speakers did.',
      detail: 'detailed',
      style: 'bullets',
      sections: [
        { key: 'summary', title: 'Context', kind: 'summary', prompt: '', checklist: [] },
        { key: 'requirements', title: 'Requirements', kind: 'list', prompt: 'Each requirement as one item of kind "requirement".', checklist: [] },
        { key: 'risks', title: 'Constraints, assumptions and dependencies', kind: 'risks', prompt: '', checklist: [] },
        { key: 'questions', title: 'Open questions', kind: 'questions', prompt: '', checklist: [] },
        { key: 'actions', title: 'Next steps', kind: 'actions', prompt: '', checklist: [] },
      ],
    }),
  },
  {
    key: 'technical_discussion',
    type: 'note',
    name: 'Technical Discussions',
    description: 'Architecture, options considered, trade-offs and technical decisions.',
    config: note({
      instructions: 'Keep technical terms exactly as spoken. Record options considered and why they were accepted or rejected.',
      detail: 'detailed',
      style: 'mixed',
      sections: [
        { key: 'summary', title: 'Summary', kind: 'summary', prompt: '', checklist: [] },
        { key: 'options', title: 'Options and trade-offs', kind: 'paragraphs', prompt: '', checklist: [] },
        { key: 'decisions', title: 'Technical decisions', kind: 'decisions', prompt: '', checklist: [] },
        { key: 'risks', title: 'Risks and dependencies', kind: 'risks', prompt: '', checklist: [] },
        { key: 'actions', title: 'Actions', kind: 'actions', prompt: '', checklist: [] },
      ],
    }),
  },
  {
    key: 'client_meeting',
    type: 'note',
    name: 'Client Meeting Notes',
    description: 'Client needs, commitments made on both sides and follow-ups.',
    config: note({
      instructions: 'Distinguish what the client asked for from what we committed to. Keep a professional tone.',
      detail: 'standard',
      style: 'mixed',
      tone: 'formal',
      sections: [
        { key: 'summary', title: 'Summary', kind: 'summary', prompt: '', checklist: [] },
        { key: 'client_needs', title: 'Client needs and feedback', kind: 'list', prompt: '', checklist: [] },
        { key: 'decisions', title: 'Agreements', kind: 'decisions', prompt: '', checklist: [] },
        { key: 'actions', title: 'Commitments and follow-ups', kind: 'actions', prompt: '', checklist: [] },
        { key: 'questions', title: 'Open questions', kind: 'questions', prompt: '', checklist: [] },
      ],
    }),
  },
  {
    key: 'decision_log',
    type: 'note',
    name: 'Decision Logs',
    description: 'A register of decisions with rationale, owner and evidence.',
    config: note({
      instructions: 'Only record decisions that were explicitly made. Proposals without agreement go to Pending decisions.',
      detail: 'standard',
      style: 'bullets',
      sections: [
        { key: 'decisions', title: 'Decisions made', kind: 'decisions', prompt: 'Include the stated rationale for each decision.', checklist: [] },
        { key: 'pending', title: 'Pending decisions', kind: 'questions', prompt: 'Decisions discussed but not made.', checklist: [] },
        { key: 'actions', title: 'Actions arising', kind: 'actions', prompt: '', checklist: [] },
      ],
    }),
  },
  {
    key: 'custom',
    type: 'note',
    name: 'Custom',
    description: 'Start from a blank structure and write your own instructions.',
    config: note({
      instructions: '',
      sections: [
        { key: 'summary', title: 'Summary', kind: 'summary', prompt: '', checklist: [] },
        { key: 'key_points', title: 'Key points', kind: 'list', prompt: '', checklist: [] },
        { key: 'actions', title: 'Actions', kind: 'actions', prompt: '', checklist: [] },
      ],
    }),
  },

  // ── MindNote templates (UF-01) ──
  {
    key: 'topic_map',
    type: 'mindnote',
    name: 'Topic map',
    description: 'Main topics with their sub-points, decisions, actions and questions.',
    config: MindNoteTemplateConfig.parse({ kind: 'mindnote', focus: 'topics', depth: 3, defaultLayout: 'horizontal', theme: 'calm' }),
  },
  {
    key: 'decision_map',
    type: 'mindnote',
    name: 'Decision map',
    description: 'Organised around decisions and how each one evolved.',
    config: MindNoteTemplateConfig.parse({ kind: 'mindnote', focus: 'decisions', depth: 3, defaultLayout: 'tree', theme: 'warm' }),
  },
  {
    key: 'chronological_flow',
    type: 'mindnote',
    name: 'Chronological flow',
    description: 'Topics in the order they were discussed.',
    config: MindNoteTemplateConfig.parse({ kind: 'mindnote', focus: 'chronology', depth: 2, defaultLayout: 'horizontal', theme: 'mono' }),
  },

  // ── Report templates (APP12-F001) ──
  {
    key: 'multi_meeting_summary',
    type: 'report',
    name: 'Multi-meeting summary',
    description: 'What happened across the selected meetings, with citations.',
    config: ReportTemplateConfig.parse({
      kind: 'report',
      sections: [
        { key: 'overview', title: 'Overview', kind: 'summary' },
        { key: 'themes', title: 'Recurring themes', kind: 'list' },
        { key: 'decisions', title: 'Decisions', kind: 'decisions' },
        { key: 'actions', title: 'Open actions', kind: 'actions' },
        { key: 'risks', title: 'Risks and open questions', kind: 'risks' },
      ],
    }),
  },
  {
    key: 'project_status',
    type: 'report',
    name: 'Project status report',
    description: 'Progress, blockers and next steps for one project or client.',
    config: ReportTemplateConfig.parse({
      kind: 'report',
      tone: 'formal',
      sections: [
        { key: 'overview', title: 'Status overview', kind: 'summary' },
        { key: 'progress', title: 'Progress since last report', kind: 'list' },
        { key: 'blockers', title: 'Blockers and risks', kind: 'risks' },
        { key: 'next_steps', title: 'Next steps', kind: 'actions' },
      ],
    }),
  },
  {
    key: 'decision_register',
    type: 'report',
    name: 'Decision register',
    description: 'Every decision across the meetings, in date order, with citations.',
    config: ReportTemplateConfig.parse({
      kind: 'report',
      detail: 'brief',
      sections: [
        { key: 'decisions', title: 'Decisions', kind: 'decisions' },
        { key: 'pending', title: 'Still pending', kind: 'questions' },
      ],
    }),
  },

  // ── Checklist scorecards (APP01-F039.2) — meeting coverage only, never people ──
  {
    key: 'discovery_checklist',
    type: 'scorecard_section',
    name: 'Discovery call checklist',
    description: 'Did the discovery conversation cover the essentials?',
    config: ScorecardTemplateConfig.parse({
      kind: 'scorecard_section',
      description: 'Coverage of the topics a discovery call should cover.',
      items: [
        { key: 'goals', label: 'Goals and desired outcomes discussed' },
        { key: 'current_process', label: 'Current process or situation described' },
        { key: 'pain_points', label: 'Problems or pain points identified' },
        { key: 'stakeholders', label: 'Stakeholders and decision makers identified' },
        { key: 'timeline', label: 'Timeline discussed' },
        { key: 'budget', label: 'Budget or constraints discussed' },
        { key: 'success_criteria', label: 'Success criteria agreed' },
        { key: 'next_steps', label: 'Next steps agreed' },
      ],
    }),
  },
  {
    key: 'workshop_checklist',
    type: 'scorecard_section',
    name: 'Workshop checklist',
    description: 'Coverage of a planned workshop agenda.',
    config: ScorecardTemplateConfig.parse({
      kind: 'scorecard_section',
      description: 'Were the workshop items covered?',
      items: [
        { key: 'objectives', label: 'Workshop objectives stated' },
        { key: 'scope', label: 'Scope confirmed' },
        { key: 'current_state', label: 'Current state reviewed' },
        { key: 'future_state', label: 'Future state discussed' },
        { key: 'risks', label: 'Risks reviewed' },
        { key: 'decisions', label: 'Decisions recorded' },
        { key: 'owners', label: 'Owners assigned to actions' },
        { key: 'follow_up', label: 'Follow-up session agreed' },
      ],
    }),
  },
];

export function builtinByKey(key: string) {
  return BUILTINS.find((b) => b.key === key);
}

/** Built-in fallbacks when nothing else applies. */
export const FALLBACK_BUILTIN: Record<LibraryType, string> = {
  note: 'executive_summary',
  mindnote: 'topic_map',
  report: 'multi_meeting_summary',
  scorecard_section: 'discovery_checklist',
};
