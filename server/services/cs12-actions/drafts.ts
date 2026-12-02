import 'server-only';
import { db } from '@/server/db';
import { ApiError, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { draftText } from '@/server/services/cs10-ai/drafting';
import { AiError, type UntrustedPart } from '@/server/services/cs10-ai/gateway';
import { createVersion, ensureArtifact, getArtifact, getVersion, versionContent } from '@/server/services/cs02-core/versioning';
import { link } from '@/server/services/cs02-core/lineage';
import { canTransition } from '@/server/services/cs02-core/state-registry';
import { categoryLabel, normaliseCategory, type DraftPurpose } from '@/components/actions/model';
import { getAction, getOwnedActionRow, recordActionEvent, transitionAction } from './actions';
import { evidenceResolver } from './evidence';

/**
 * Draft responses (APP01-F052) through the shared drafting service (CS-10 `draftText`).
 * Drafts are always editable and versioned (X-09 artifact kind `draft`), and are NEVER sent:
 * there is no send path here. The user copies a draft or opens it in their own mail app (mailto:),
 * both only on an explicit click; those uses are audited. Meeting content is passed as untrusted
 * context (RG-01) and can never trigger sending.
 */
export interface DraftContent {
  text: string;
  purpose: DraftPurpose;
  actionId: string;
  author: 'ai' | 'user';
}

export interface DraftView {
  artifactId: string;
  versionId: string;
  versionNo: number;
  text: string;
  purpose: DraftPurpose;
  author: 'ai' | 'user';
  updatedAt: number;
  /** Always false — drafts are never sent by the app. */
  sent: false;
}

const MAX_DRAFT = 20_000;

function toView(artifactId: string, versionId: string): DraftView | null {
  const v = getVersion(versionId);
  const c = versionContent<DraftContent>(v);
  if (!v || !c) return null;
  return { artifactId, versionId: v.id, versionNo: v.version_no, text: c.text, purpose: c.purpose, author: c.author, updatedAt: v.created_at, sent: false };
}

export function getDraft(userId: string, actionId: string): DraftView | null {
  const row = getOwnedActionRow(userId, actionId);
  if (!row.draft_artifact_id) return null;
  const art = getArtifact(row.draft_artifact_id);
  if (!art || art.owner_id !== userId || !art.current_version_id) return null;
  return toView(art.id, art.current_version_id);
}

function draftArtifactFor(userId: string, actionId: string) {
  const row = getOwnedActionRow(userId, actionId);
  if (row.draft_artifact_id) {
    const existing = getArtifact(row.draft_artifact_id);
    if (existing && existing.owner_id === userId) return { row, art: existing };
  }
  const art = ensureArtifact({ meetingId: row.meeting_id, ownerId: userId, kind: 'draft', title: `Draft for action ${row.id}`, forceNew: true });
  db().run('UPDATE action_items SET draft_artifact_id = ?, updated_at = ? WHERE id = ? AND owner_id = ?', [art.id, Date.now(), actionId, userId]);
  link({ kind: 'action_item', id: actionId }, { kind: 'artifact', id: art.id }, 'contains');
  return { row: { ...row, draft_artifact_id: art.id }, art };
}

function markDraftPrepared(userId: string, actionId: string, status: string) {
  if (status !== 'draft_prepared' && canTransition('action', status, 'draft_prepared')) transitionAction(userId, actionId, 'draft_prepared', 'draft_saved');
}

const PURPOSE_TASK: Record<DraftPurpose, string> = {
  reply: 'Write a short, polite reply that addresses the item below.',
  follow_up_email: 'Write a concise follow-up email about the item below, with a clear subject line on the first line as "Subject: …".',
  clarification: 'Write a short message asking for the clarification needed to move the item below forward.',
  summary_note: 'Write a short summary note about the item below.',
  custom: 'Write a draft about the item below following the user’s instructions.',
};

/** Map drafting failures to honest, actionable API errors (never fake output). */
function draftError(err: unknown): ApiError {
  if (err instanceof AiError) {
    switch (err.code) {
      case 'not_configured':
        return new ApiError(503, 'ai_not_configured', err.hint);
      case 'needs_approval':
        return new ApiError(402, 'needs_approval', err.hint, { estimate: err.estimate ?? null });
      case 'insufficient_credits':
        return new ApiError(402, 'insufficient_credits', err.hint);
      case 'rate_limited':
        return new ApiError(429, 'ai_rate_limited', err.hint);
      default:
        return new ApiError(502, `ai_${err.code}`, err.hint);
    }
  }
  if (err instanceof Error && err.message === 'drafting_not_implemented') {
    return new ApiError(503, 'drafting_unavailable', 'AI drafting isn’t available yet. You can write the draft yourself — it is saved the same way and never sent automatically.');
  }
  return new ApiError(502, 'drafting_failed', 'The draft could not be prepared. Your item is unchanged; try again or write it yourself.');
}

/** Generate an AI draft (explicit user action). */
export async function generateDraft(userId: string, actionId: string, input: { purpose: DraftPurpose; instructions?: string | null; userApproved?: boolean }): Promise<DraftView> {
  const row = getOwnedActionRow(userId, actionId);
  const resolve = evidenceResolver('owner');
  const ev = resolve.evidence(row.meeting_id, row.evidence_json);
  const context: UntrustedPart[] = [
    { source: 'action_item', text: `${categoryLabel(normaliseCategory(row.category), true)}: ${row.title}${row.detail ? `\n${row.detail}` : ''}${row.due_text ? `\nDue: ${row.due_text}` : ''}` },
  ];
  const excerpts = ev.filter((e) => e.excerpt).map((e) => `${e.speaker ?? 'Speaker'}: ${e.excerpt}`);
  if (excerpts.length) context.push({ source: 'transcript', text: excerpts.join('\n') });
  const userInstr = input.instructions?.trim().slice(0, 2000);
  let text: string;
  try {
    const out = await draftText({
      userId,
      meetingId: row.meeting_id,
      purpose: input.purpose,
      instructions: [PURPOSE_TASK[input.purpose], userInstr ? `The user's own instructions: ${userInstr}` : ''].filter(Boolean).join('\n'),
      context,
      userApproved: input.userApproved,
    });
    text = String(out?.text ?? '').slice(0, MAX_DRAFT);
    if (!text.trim()) throw new ApiError(502, 'drafting_empty', 'The AI returned an empty draft. Try again or write it yourself.');
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const mapped = draftError(err);
    log.warn('actions.draft_failed', { actionId, code: mapped.code });
    throw mapped;
  }
  const { art } = draftArtifactFor(userId, actionId);
  const v = createVersion<DraftContent>({
    artifactId: art.id,
    origin: 'generate',
    content: { text, purpose: input.purpose, actionId, author: 'ai' },
    createdBy: userId,
    engine: 'drafting',
    sources: [{ kind: 'action_item', id: actionId }],
  });
  recordActionEvent(actionId, userId, userId, 'draft_generated', { versionId: v.id, purpose: input.purpose });
  markDraftPrepared(userId, actionId, row.status);
  return toView(art.id, v.id)!;
}

/** Save the user's own edits (or a hand-written draft). Non-destructive: each save is a new version. */
export function saveDraft(userId: string, actionId: string, input: { text: string; purpose?: DraftPurpose; expectedVersionId?: string | null }): DraftView {
  const row = getOwnedActionRow(userId, actionId);
  const { art } = draftArtifactFor(userId, actionId);
  const prev = art.current_version_id ? versionContent<DraftContent>(getVersion(art.current_version_id)) : null;
  const v = createVersion<DraftContent>({
    artifactId: art.id,
    origin: 'edit',
    content: { text: input.text.slice(0, MAX_DRAFT), purpose: input.purpose ?? prev?.purpose ?? 'reply', actionId, author: 'user' },
    createdBy: userId,
    ...(input.expectedVersionId !== undefined ? { expectedCurrentVersionId: input.expectedVersionId } : {}),
    sources: [{ kind: 'action_item', id: actionId }],
  });
  recordActionEvent(actionId, userId, userId, 'draft_saved', { versionId: v.id });
  markDraftPrepared(userId, actionId, row.status);
  return toView(art.id, v.id)!;
}

/** Audit an explicit, user-initiated use of a draft (copy to clipboard / open in the user's mail app). */
export function recordDraftUse(userId: string, actionId: string, how: 'copy' | 'mailto') {
  const draft = getDraft(userId, actionId);
  if (!draft) throw notFound('There is no draft for this item yet.');
  recordActionEvent(actionId, userId, userId, how === 'copy' ? 'draft_copied' : 'draft_opened_in_mail', { versionId: draft.versionId });
  return { ok: true, sent: false as const, action: getAction(userId, actionId) };
}
