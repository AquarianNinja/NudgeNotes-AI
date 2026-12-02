/**
 * Action Center vocabulary shared by the server (CS-12) and the UI. Pure data — no React, no server code.
 * APP01-F052: categories, open/closed statuses, urgency vs AI priority (labelled separately).
 */

export const ACTION_CATEGORIES = [
  { key: 'question_for_me', label: 'Questions for Me', short: 'Question for me', attention: true },
  { key: 'clarification_required', label: 'Clarifications Required', short: 'Clarification', attention: true },
  { key: 'pending_decision', label: 'Pending Decisions', short: 'Pending decision', attention: true },
  { key: 'approval_request', label: 'Approval Requests', short: 'Approval request', attention: true },
  { key: 'assigned_action', label: 'Assigned Actions', short: 'Action', attention: false },
  { key: 'suggested_follow_up', label: 'Suggested Follow-Ups', short: 'Suggested follow-up', attention: false },
  { key: 'draft_response', label: 'Draft Responses', short: 'Draft response', attention: true },
] as const;

export type ActionCategory = (typeof ACTION_CATEGORIES)[number]['key'];
export const CATEGORY_KEYS = ACTION_CATEGORIES.map((c) => c.key) as ActionCategory[];

/** Categories that are directed at the user by definition ("My Attention Required"). */
export const ATTENTION_CATEGORIES = ACTION_CATEGORIES.filter((c) => c.attention).map((c) => c.key) as ActionCategory[];

const ALIASES: Record<string, ActionCategory> = {
  action: 'assigned_action',
  actions: 'assigned_action',
  task: 'assigned_action',
  todo: 'assigned_action',
  assigned_action: 'assigned_action',
  question: 'question_for_me',
  questions: 'question_for_me',
  question_for_me: 'question_for_me',
  questions_for_me: 'question_for_me',
  clarification: 'clarification_required',
  clarifications: 'clarification_required',
  clarification_required: 'clarification_required',
  decision: 'pending_decision',
  decisions: 'pending_decision',
  pending_decision: 'pending_decision',
  approval: 'approval_request',
  approvals: 'approval_request',
  approval_request: 'approval_request',
  follow_up: 'suggested_follow_up',
  followup: 'suggested_follow_up',
  suggested_follow_up: 'suggested_follow_up',
  draft: 'draft_response',
  draft_response: 'draft_response',
};

/** Notes generation may insert loose category words; map them to the canonical set (unknown → assigned action). */
export function normaliseCategory(raw: string | null | undefined): ActionCategory {
  const k = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
  return ALIASES[k] ?? 'assigned_action';
}

export function categoryLabel(key: string, short = false) {
  const c = ACTION_CATEGORIES.find((x) => x.key === key);
  return c ? (short ? c.short : c.label) : key;
}

export const OPEN_STATUSES = ['needs_review', 'pending_response', 'draft_prepared', 'awaiting_clarification'] as const;
export const CLOSED_STATUSES = ['answered', 'completed', 'dismissed'] as const;

/** Stated urgency = what was said in the meeting. Never inferred. */
export type StatedUrgency = 'urgent' | 'high' | 'normal' | 'low';
export function normaliseUrgency(raw: string | null | undefined): StatedUrgency | null {
  const v = String(raw ?? '').trim().toLowerCase();
  if (!v) return null;
  if (/(urgent|asap|immediately|critical|today)/.test(v)) return 'urgent';
  if (/(high|important|soon|priority)/.test(v)) return 'high';
  if (/(low|whenever|no rush|later)/.test(v)) return 'low';
  if (/(normal|medium|regular)/.test(v)) return 'normal';
  return null;
}

/** AI prioritisation (a suggestion, labelled as AI). */
export type AiPriority = 'high' | 'medium' | 'low';
export function normaliseAiPriority(raw: string | null | undefined): AiPriority | null {
  const v = String(raw ?? '').trim().toLowerCase();
  return v === 'high' || v === 'medium' || v === 'low' ? v : null;
}

export const URGENCY_LABEL: Record<StatedUrgency, string> = { urgent: 'Urgent', high: 'High', normal: 'Normal', low: 'Low' };
export const AI_PRIORITY_LABEL: Record<AiPriority, string> = { high: 'High', medium: 'Medium', low: 'Low' };

export type DueFilter = 'any' | 'overdue' | 'today' | 'week' | 'none';

export const DRAFT_PURPOSES = [
  { value: 'reply', label: 'Reply' },
  { value: 'follow_up_email', label: 'Follow-up email' },
  { value: 'clarification', label: 'Ask for clarification' },
  { value: 'summary_note', label: 'Short summary note' },
  { value: 'custom', label: 'Something else' },
] as const;
export type DraftPurpose = (typeof DRAFT_PURPOSES)[number]['value'];

export interface ActionEvidenceView {
  segKey: string | null;
  startMs: number | null;
  endMs: number | null;
  speaker: string | null;
  excerpt: string | null;
  /** Transcript changed since the item was extracted and the excerpt could not be found. */
  missing: boolean;
  href: string | null;
}

export interface ActionView {
  id: string;
  title: string;
  detail: string | null;
  category: ActionCategory;
  status: string;
  origin: 'ai' | 'manual';
  accepted: boolean;
  acceptedAt: number | null;
  owner: { label: string | null; speakerId: string | null; isMe: boolean };
  dueText: string | null;
  dueAt: number | null;
  overdue: boolean;
  statedUrgency: StatedUrgency | null;
  aiPriority: AiPriority | null;
  attention: boolean;
  meeting: { id: string; title: string; source: string; client: string | null; project: string | null; at: number | null } | null;
  evidence: ActionEvidenceView[];
  hasDraft: boolean;
  hasNote: boolean;
  pendingReassignment: boolean;
  createdAt: number;
  updatedAt: number;
}
