import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest, notFound } from '@/server/lib/http';
import { cancelJob, enqueue, getJob, type JobRow } from '@/server/services/cs05-processing/queue';
import { getMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { canTransition, recordTransition } from '@/server/services/cs02-core/state-registry';
import type { AiJobDTO } from '@/components/notes/types';

/**
 * Generation runs (CS-10). One ai_runs row per job pins the template version the run started with
 * (APP01-F039.1) so a re-leased or retried job never switches template, and records estimate/outcome
 * as ids and numbers only (privacy-safe).
 */
export const CS10_JOB_KINDS = {
  notes: 'notes.generate',
  personalSummary: 'notes.personal_summary',
  mindnote: 'mindnote.generate',
  infographic: 'infographic.generate',
  scorecard: 'scorecard.generate',
  report: 'report.run',
} as const;
export type Cs10JobKind = (typeof CS10_JOB_KINDS)[keyof typeof CS10_JOB_KINDS];
const ALL_KINDS = Object.values(CS10_JOB_KINDS) as string[];

export type RunKind = 'notes' | 'notes_section' | 'mindnote' | 'infographic' | 'scorecard' | 'report' | 'personal_summary';

export interface AiRunRow {
  id: string;
  job_id: string | null;
  user_id: string;
  meeting_id: string | null;
  kind: RunKind;
  template_item_id: string | null;
  template_version_id: string | null;
  transcript_version_id: string | null;
  section_key: string | null;
  status: 'running' | 'waiting' | 'completed' | 'failed' | 'skipped';
  estimate_json: string | null;
  result_version_id: string | null;
  suspicious_count: number;
  removed_links: number;
  dropped_evidence: number;
  error_code: string | null;
  created_at: number;
  updated_at: number;
}

export function runForJob(jobId: string) {
  return db().get<AiRunRow>('SELECT * FROM ai_runs WHERE job_id = ?', [jobId]);
}

/** Start (or resume) the run for a job. An existing row keeps its pinned template version. */
export function startRun(
  job: Pick<JobRow, 'id' | 'user_id' | 'meeting_id'>,
  input: { kind: RunKind; userId: string; meetingId?: string | null; templateItemId?: string | null; templateVersionId?: string | null; transcriptVersionId?: string | null; sectionKey?: string | null },
): AiRunRow {
  const existing = runForJob(job.id);
  if (existing) {
    db().run("UPDATE ai_runs SET status = 'running', updated_at = ? WHERE id = ?", [Date.now(), existing.id]);
    return { ...existing, status: 'running' };
  }
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO ai_runs (id, job_id, user_id, meeting_id, kind, template_item_id, template_version_id, transcript_version_id, section_key, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'running', ?, ?)`,
    [
      id,
      job.id,
      input.userId,
      input.meetingId ?? null,
      input.kind,
      input.templateItemId ?? null,
      input.templateVersionId ?? null,
      input.transcriptVersionId ?? null,
      input.sectionKey ?? null,
      now,
      now,
    ],
  );
  return runForJob(job.id)!;
}

type RunPatch = Partial<Pick<AiRunRow, 'status' | 'result_version_id' | 'suspicious_count' | 'removed_links' | 'dropped_evidence' | 'error_code' | 'template_item_id' | 'template_version_id' | 'transcript_version_id' | 'estimate_json'>>;

export function updateRun(id: string, patch: RunPatch) {
  const keys = Object.keys(patch) as (keyof RunPatch)[];
  if (!keys.length) return;
  db().run(`UPDATE ai_runs SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ?`, [
    ...keys.map((k) => (patch[k] ?? null) as string | number | null),
    Date.now(),
    id,
  ]);
}

export function toJobDTO(job: JobRow): AiJobDTO {
  let sectionKey: string | null = null;
  try {
    const p = JSON.parse(job.payload_json || '{}') as { sectionKey?: unknown };
    sectionKey = typeof p.sectionKey === 'string' ? p.sectionKey : null;
  } catch {
    /* ignore */
  }
  return {
    id: job.id,
    kind: job.kind,
    status: job.status,
    progress: job.progress,
    stage: job.stage,
    waitReason: job.wait_reason,
    hint: job.last_error_hint,
    errorCode: job.last_error_code,
    needsApproval: job.status === 'waiting' && !!job.wait_reason?.startsWith('needs_approval'),
    sectionKey,
    createdAt: job.created_at,
    updatedAt: job.updated_at,
  };
}

/** Latest relevant job (active first, else most recent finished) for a meeting and job kind(s). */
export function latestJob(userId: string, opts: { meetingId?: string | null; kinds: string[]; payloadMatch?: (p: Record<string, unknown>) => boolean }): AiJobDTO | null {
  const params: (string | number)[] = [userId, ...opts.kinds];
  let sql = `SELECT * FROM jobs WHERE user_id = ? AND kind IN (${opts.kinds.map(() => '?').join(',')}) AND status != 'cancelled'`;
  if (opts.meetingId) {
    sql += ' AND meeting_id = ?';
    params.push(opts.meetingId);
  }
  sql += ' ORDER BY created_at DESC LIMIT 20';
  const rows = db().all<JobRow>(sql, params).filter((j) => {
    if (!opts.payloadMatch) return true;
    try {
      return opts.payloadMatch(JSON.parse(j.payload_json || '{}'));
    } catch {
      return false;
    }
  });
  const active = rows.find((j) => ['pending', 'running', 'paused', 'waiting'].includes(j.status));
  const pick = active ?? rows[0];
  return pick ? toJobDTO(pick) : null;
}

/** Meeting processing status through the State Machine Registry where the transition is known (X-05). */
export function setMeetingStatus(meetingId: string, to: string, actor: string | null, reason?: string) {
  const m = getMeeting(meetingId);
  if (!m || m.status === to) return;
  if (canTransition('processing', m.status, to)) {
    try {
      recordTransition('processing', meetingId, m.status, to, actor, reason);
    } catch {
      /* statuses outside the processing machine are recorded without a transition row */
    }
  }
  updateMeeting(meetingId, { status: to });
}

/**
 * Approve a job paused above budget (APP07-F022): cancel the waiting job and re-queue it with
 * userApproved:true, keeping its pinned template version (APP01-F039.1).
 */
export function approveWaitingJob(userId: string, jobId: string): AiJobDTO {
  const job = getJob(jobId);
  if (!job || job.user_id !== userId || !ALL_KINDS.includes(job.kind)) throw notFound('Task not found');
  if (job.status !== 'waiting' || !job.wait_reason?.startsWith('needs_approval')) throw badRequest('This task is not waiting for your approval');
  const payload = JSON.parse(job.payload_json || '{}') as Record<string, unknown>;
  const run = runForJob(job.id);
  cancelJob(job.id, userId);
  const next = enqueue({
    kind: job.kind,
    userId,
    meetingId: job.meeting_id,
    lane: 'ai',
    priorityBoost: 10,
    payload: {
      ...payload,
      userApproved: true,
      ...(run?.template_version_id ? { templateVersionId: run.template_version_id } : {}),
      approvedFromJobId: job.id,
    },
    idempotencyKey: `approved:${job.id}`,
  });
  if (run) updateRun(run.id, { status: 'skipped', error_code: 'superseded_by_approval' });
  return toJobDTO(next);
}

export function isCs10Kind(kind: string) {
  return ALL_KINDS.includes(kind);
}
