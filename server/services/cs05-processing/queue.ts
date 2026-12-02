import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { publish } from '@/server/lib/events';

/**
 * Background job queue (CS-05, APP01-F007.1). Lanes are processed in priority order so an
 * active recording's work always wins (capture > transcribe > ai > media > maintenance).
 */
export type JobStatus = 'pending' | 'running' | 'paused' | 'waiting' | 'completed' | 'failed' | 'cancelled';
export type Lane = 'capture' | 'transcribe' | 'ai' | 'media' | 'maintenance' | 'default';

export const LANE_PRIORITY: Record<Lane, number> = {
  capture: 100,
  transcribe: 80,
  ai: 60,
  media: 50,
  default: 40,
  maintenance: 10,
};

export interface JobRow {
  id: string;
  kind: string;
  lane: Lane;
  priority: number;
  status: JobStatus;
  user_id: string | null;
  meeting_id: string | null;
  payload_json: string;
  result_json: string | null;
  progress: number | null;
  stage: string | null;
  eta_ms: number | null;
  wait_reason: string | null;
  attempts: number;
  max_attempts: number;
  run_after: number;
  lease_until: number | null;
  leased_by: string | null;
  idempotency_key: string | null;
  last_error_code: string | null;
  last_error_hint: string | null;
  created_at: number;
  updated_at: number;
  completed_at: number | null;
}

export interface EnqueueInput {
  kind: string;
  userId?: string | null;
  meetingId?: string | null;
  payload?: Record<string, unknown>;
  lane?: Lane;
  priorityBoost?: number;
  runAfter?: number;
  /** Same key → same job (retries never duplicate work or charges — APP01-F007.4/.5). */
  idempotencyKey?: string;
  maxAttempts?: number;
}

export function enqueue(input: EnqueueInput): JobRow {
  if (input.idempotencyKey) {
    const existing = db().get<JobRow>('SELECT * FROM jobs WHERE idempotency_key = ?', [input.idempotencyKey]);
    if (existing) return existing;
  }
  const id = newId();
  const now = Date.now();
  const lane = input.lane ?? 'default';
  db().run(
    `INSERT INTO jobs (id, kind, lane, priority, status, user_id, meeting_id, payload_json, run_after, idempotency_key, max_attempts, created_at, updated_at)
     VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.kind,
      lane,
      LANE_PRIORITY[lane] + (input.priorityBoost ?? 0),
      input.userId ?? null,
      input.meetingId ?? null,
      JSON.stringify(input.payload ?? {}),
      input.runAfter ?? 0,
      input.idempotencyKey ?? null,
      input.maxAttempts ?? 5,
      now,
      now,
    ],
  );
  const job = getJob(id)!;
  notifyJob(job);
  return job;
}

export function getJob(id: string) {
  return db().get<JobRow>('SELECT * FROM jobs WHERE id = ?', [id]);
}

export function listJobs(userId: string, opts: { meetingId?: string; active?: boolean; limit?: number } = {}) {
  const where = ['user_id = ?'];
  const params: (string | number)[] = [userId];
  if (opts.meetingId) {
    where.push('meeting_id = ?');
    params.push(opts.meetingId);
  }
  if (opts.active) where.push(`status IN ('pending','running','paused','waiting','failed')`);
  params.push(opts.limit ?? 200);
  return db().all<JobRow>(`SELECT * FROM jobs WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT ?`, params);
}

export function notifyJob(job: JobRow) {
  if (!job.user_id) return;
  publish(job.user_id, 'job.updated', {
    jobId: job.id,
    kind: job.kind,
    meetingId: job.meeting_id,
    status: job.status,
    progress: job.progress,
    stage: job.stage,
    etaMs: job.eta_ms,
    waitReason: job.wait_reason,
    errorCode: job.last_error_code,
  });
}

function setStatus(id: string, userId: string, status: JobStatus, extra: Partial<JobRow> = {}) {
  const job = getJob(id);
  if (!job || job.user_id !== userId) return null;
  const fields: Record<string, unknown> = { status, updated_at: Date.now(), ...extra };
  const keys = Object.keys(fields);
  db().run(`UPDATE jobs SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ?`, [
    ...keys.map((k) => fields[k] as string | number | null),
    id,
  ]);
  const updated = getJob(id)!;
  db().run('INSERT INTO job_events (job_id, at, type, data_json) VALUES (?, ?, ?, ?)', [id, Date.now(), `status:${status}`, null]);
  notifyJob(updated);
  return updated;
}

/** User controls (APP01-F007.1): prioritise, pause, resume, retry, cancel. */
export function pauseJob(id: string, userId: string) {
  const j = getJob(id);
  if (!j || !['pending', 'waiting', 'running'].includes(j.status)) return j;
  return setStatus(id, userId, 'paused', { eta_ms: null });
}
export function resumeJob(id: string, userId: string) {
  const j = getJob(id);
  if (!j || !['paused', 'waiting'].includes(j.status)) return j;
  return setStatus(id, userId, 'pending', { wait_reason: null, run_after: 0 });
}
export function retryJob(id: string, userId: string) {
  const j = getJob(id);
  if (!j || !['failed', 'waiting', 'cancelled'].includes(j.status)) return j;
  return setStatus(id, userId, 'pending', { wait_reason: null, run_after: 0, attempts: 0, last_error_code: null, last_error_hint: null });
}
export function cancelJob(id: string, userId: string) {
  const j = getJob(id);
  if (!j || ['completed', 'cancelled'].includes(j.status)) return j;
  return setStatus(id, userId, 'cancelled');
}
export function prioritiseJob(id: string, userId: string) {
  const j = getJob(id);
  if (!j || j.user_id !== userId) return j;
  db().run('UPDATE jobs SET priority = priority + 25, updated_at = ? WHERE id = ?', [Date.now(), id]);
  return getJob(id);
}

/** Wake waiting jobs of a kind (e.g. after a key is added or a budget approved). */
export function wakeWaiting(userId: string, reasonPrefix?: string) {
  const rows = db().all<JobRow>(
    `SELECT * FROM jobs WHERE user_id = ? AND status = 'waiting' ${reasonPrefix ? 'AND wait_reason LIKE ?' : ''}`,
    reasonPrefix ? [userId, `${reasonPrefix}%`] : [userId],
  );
  for (const r of rows) setStatus(r.id, userId, 'pending', { wait_reason: null, run_after: 0 });
  return rows.length;
}
