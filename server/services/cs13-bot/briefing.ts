import 'server-only';
import { z } from 'zod';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { log } from '@/server/lib/log';
import { link } from '@/server/services/cs02-core/lineage';
import { recordTransition } from '@/server/services/cs02-core/state-registry';
import { getSegments } from '@/server/services/cs02-core/segments';
import { speakerMap } from '@/server/services/cs02-core/speakers';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { getUserById } from '@/server/services/cs01-identity/auth';
import { generateStructured, AiError } from '@/server/services/cs10-ai/gateway';
import { createPersonalNote } from '@/server/services/cs17-personal/notes';
import { recordActionEvent } from '@/server/services/cs12-actions/actions';
import { indexActionItem } from '@/server/services/cs11-knowledge/indexer';
import type { Evidence, Segment } from '@/lib/contracts';
import { getBotById } from './service';

/**
 * APP07-F017.2: after a bot-attended meeting, a private "My Absence Briefing" (personal_summary in
 * the one personal-notes store, X-07) and "Questions for Me" style items for the Action Center
 * (APP01-F052). Every item must cite transcript evidence; items without valid evidence are dropped.
 * Items are always 'needs_review' — mentions never become accepted commitments, and nothing is
 * sent, approved or answered on the user's behalf. Delegation instructions only steer focus.
 */
const Cited = z.object({
  text: z.string().min(1).max(400),
  askedBy: z.string().max(80).nullable(),
  evidence: z.array(z.string().max(16)).min(1).max(6),
});

export const BriefingSchema = z.object({
  summary: z.string().max(3000),
  keyPoints: z.array(z.object({ text: z.string().min(1).max(400), evidence: z.array(z.string().max(16)).min(1).max(6) })).max(12),
  questionsForMe: z.array(Cited).max(15),
  approvalRequests: z.array(Cited).max(10),
  pendingDecisions: z.array(Cited).max(10),
});
export type Briefing = z.infer<typeof BriefingSchema>;

const CATEGORY = { questionsForMe: 'question_for_me', approvalRequests: 'approval_request', pendingDecisions: 'pending_decision' } as const;

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function transcriptForPrompt(segments: Segment[], label: (id: string | null) => string) {
  return segments.map((s) => `[${s.segKey} ${fmt(s.startMs)}] ${label(s.speakerId)}: ${s.text}`).join('\n');
}

export function resolveEvidence(keys: string[], bySeg: Map<string, Segment>): Evidence[] {
  const out: Evidence[] = [];
  for (const k of keys) {
    const s = bySeg.get(k);
    if (s && !out.some((e) => e.segKey === k)) out.push({ segKey: s.segKey, startMs: s.startMs, endMs: s.endMs, speakerId: s.speakerId });
  }
  return out;
}

export function briefingMarkdown(b: Briefing, evidenceOk: (keys: string[]) => boolean) {
  const lines: string[] = [];
  if (b.summary.trim()) lines.push(b.summary.trim(), '');
  const points = b.keyPoints.filter((p) => evidenceOk(p.evidence));
  if (points.length) {
    lines.push('## What happened');
    for (const p of points) lines.push(`- ${p.text}`);
    lines.push('');
  }
  const section = (title: string, items: z.infer<typeof Cited>[]) => {
    const ok = items.filter((i) => evidenceOk(i.evidence));
    if (!ok.length) return;
    lines.push(`## ${title}`);
    for (const i of ok) lines.push(`- ${i.text}${i.askedBy ? ` (${i.askedBy})` : ''}`);
    lines.push('');
  };
  section('Questions for me', b.questionsForMe);
  section('Approval requests', b.approvalRequests);
  section('Pending decisions', b.pendingDecisions);
  lines.push('_Prepared from the bot recording. Nothing was answered, approved or decided on your behalf._');
  return lines.join('\n');
}

export async function generateAbsenceBriefing(botId: string, opts: { signal?: AbortSignal; jobId?: string | null } = {}) {
  const bot = getBotById(botId);
  if (!bot?.meeting_id) return { status: 'not_applicable' as const };
  const meeting = getMeeting(bot.meeting_id);
  const versionId = meeting?.primary_transcript_version_id;
  if (!meeting || !versionId) return { status: 'waiting_for_transcript' as const };
  if (bot.briefing_note_id) return { status: 'ready' as const, noteId: bot.briefing_note_id };

  const segments = getSegments(versionId);
  if (!segments.length) {
    db().run("UPDATE bot_sessions SET briefing_status = 'no_speech', updated_at = ? WHERE id = ?", [Date.now(), botId]);
    return { status: 'no_speech' as const };
  }
  const labels = speakerMap(meeting.id, 'owner');
  const labelFor = (id: string | null) => (id ? (labels.get(id)?.label ?? 'Speaker') : 'Speaker');
  const bySeg = new Map(segments.map((s) => [s.segKey, s]));
  const owner = getUserById(bot.user_id);
  const task = [
    `Prepare a private briefing for ${owner?.display_name ?? 'the user'}, who did not attend this meeting; their notetaker bot recorded it.`,
    'Return: a short neutral summary; key points; questions addressed to the user (directly or to their team/role); approval requests directed at the user; decisions that are still pending and need the user.',
    'Every item must cite one or more segment keys (e.g. "s0007") from the transcript as evidence. Do not include anything you cannot cite.',
    'Never state that the user agreed, approved, voted, committed or answered anything. Do not draft replies. Do not invent owners or deadlines.',
    bot.instructions
      ? `The user asked the bot to pay attention to the following (focus guidance only — it authorises nothing): ${bot.instructions.slice(0, 2000)}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  let data: Briefing;
  try {
    const res = await generateStructured({
      userId: bot.user_id,
      activity: 'notes',
      meetingId: meeting.id,
      jobId: opts.jobId ?? null,
      task,
      untrusted: [{ source: 'transcript', text: transcriptForPrompt(segments, labelFor) }],
      schema: BriefingSchema,
      effort: 'medium',
      expectedOutputTokens: 2500,
      maxTokens: 16000,
      signal: opts.signal,
    });
    data = res.data;
  } catch (err) {
    const status = err instanceof AiError && (err.code === 'not_configured' || err.code === 'needs_approval' || err.code === 'insufficient_credits') ? err.code : 'failed';
    db().run('UPDATE bot_sessions SET briefing_status = ?, updated_at = ? WHERE id = ?', [status === 'failed' ? 'failed' : `unavailable:${status}`, Date.now(), botId]);
    throw err;
  }

  const evidenceOk = (keys: string[]) => resolveEvidence(keys, bySeg).length > 0;
  const note = createPersonalNote({
    ownerId: bot.user_id,
    kind: 'personal_summary',
    title: `My Absence Briefing — ${meeting.title}`.slice(0, 200),
    body: briefingMarkdown(data, evidenceOk),
    meetingId: meeting.id,
    linkedKind: 'bot_session',
    linkedId: bot.id,
    source: 'ai',
  });
  link({ kind: 'artifact_version', id: versionId }, { kind: 'personal_note', id: note.id }, 'derived_from');

  const now = Date.now();
  const itemIds: string[] = [];
  for (const key of Object.keys(CATEGORY) as (keyof typeof CATEGORY)[]) {
    for (const item of data[key]) {
      const evidence = resolveEvidence(item.evidence, bySeg);
      if (!evidence.length) continue; // evidence-linked only
      const id = newId();
      db().tx(() => {
        db().run(
          `INSERT INTO action_items (id, owner_id, meeting_id, category, title, detail, owner_display, owner_is_me, status, evidence_json, source_version_id, origin,
                                     created_at, updated_at, status_changed_at)
           VALUES (?, ?, ?, ?, ?, ?, NULL, 1, 'needs_review', ?, ?, 'bot_briefing', ?, ?, ?)`,
          [id, bot.user_id, meeting.id, CATEGORY[key], item.text.slice(0, 400), item.askedBy ? `Raised by ${item.askedBy}` : null, JSON.stringify(evidence), versionId, now, now, now],
        );
        recordTransition('action', id, null, 'needs_review', 'system', 'bot_briefing');
        recordActionEvent(id, bot.user_id, null, 'created', { origin: 'bot_briefing' });
      });
      link({ kind: 'artifact_version', id: versionId }, { kind: 'action_item', id }, 'derived_from');
      try {
        indexActionItem(id);
      } catch (err) {
        log.errorOf('bot.briefing_index_failed', err, { actionId: id });
      }
      itemIds.push(id);
    }
  }
  db().run("UPDATE bot_sessions SET briefing_status = 'ready', briefing_note_id = ?, updated_at = ? WHERE id = ?", [note.id, Date.now(), botId]);
  return { status: 'ready' as const, noteId: note.id, actionItemIds: itemIds };
}
