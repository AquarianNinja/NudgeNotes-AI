import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { log } from '@/server/lib/log';
import { getJob, notifyJob, type JobRow } from './queue';
import { getJobHandler } from '@/server/jobs/registry';
import { FatalJobError, RetryableJobError, WaitJobError, type JobContext } from '@/server/jobs/types';
import '@/server/jobs/handlers';

/**
 * In-process job worker (CS-05). Started from instrumentation.ts in the Node runtime.
 * - A DB lease row makes sure only one worker loop runs (hot reload, second process).
 * - Expired job leases return to pending: the crash-recovery path (APP01-F007.4).
 * - Automatic retries at increasing intervals (APP01-F007.5).
 */
type G = { __nudgeWorker?: { started: boolean; id: string; timer?: NodeJS.Timeout; running: Map<string, AbortController> } };
const g = globalThis as unknown as G;

const LEASE_MS = 60_000;
const TICK_MS = 750;
const MAX_CONCURRENCY = 3;

function acquireWorkerLease(id: string): boolean {
  const now = Date.now();
  db().run(
    `INSERT INTO worker_leases (name, holder, until) VALUES ('main', ?, ?)
     ON CONFLICT(name) DO UPDATE SET holder = excluded.holder, until = excluded.until
     WHERE worker_leases.until < ? OR worker_leases.holder = excluded.holder`,
    [id, now + 15_000, now],
  );
  return db().get<{ holder: string }>("SELECT holder FROM worker_leases WHERE name = 'main'")?.holder === id;
}

function requeueExpiredLeases() {
  const now = Date.now();
  db().run(
    `UPDATE jobs SET status = 'pending', leased_by = NULL, lease_until = NULL, updated_at = ?
      WHERE status = 'running' AND lease_until < ?`,
    [now, now],
  );
}

function claim(workerId: string): JobRow | undefined {
  const now = Date.now();
  return db().get<JobRow>(
    `UPDATE jobs SET status = 'running', leased_by = ?, lease_until = ?, attempts = attempts + 1, updated_at = ?
      WHERE id = (SELECT id FROM jobs WHERE status = 'pending' AND run_after <= ? ORDER BY priority DESC, created_at LIMIT 1)
      RETURNING *`,
    [workerId, now + LEASE_MS, now, now],
  );
}

function finish(job: JobRow, patch: Record<string, unknown>) {
  const fields = { ...patch, updated_at: Date.now(), leased_by: null, lease_until: null };
  const keys = Object.keys(fields);
  // Only finish if still ours and not paused/cancelled by the user meanwhile.
  db().run(
    `UPDATE jobs SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ? AND status = 'running'`,
    [...keys.map((k) => fields[k as keyof typeof fields] as string | number | null), job.id],
  );
  const updated = getJob(job.id);
  if (updated) notifyJob(updated);
}

function backoff(attempts: number) {
  return Math.min(15 * 60_000, 2_000 * 2 ** Math.max(0, attempts - 1));
}

async function runJob(job: JobRow, workerId: string) {
  const w = g.__nudgeWorker!;
  const handler = getJobHandler(job.kind);
  if (!handler) {
    finish(job, { status: 'failed', last_error_code: 'no_handler', last_error_hint: 'This task type is not available in this build.' });
    return;
  }
  const controller = new AbortController();
  w.running.set(job.id, controller);
  notifyJob({ ...job, status: 'running' });
  const ctx: JobContext = {
    job,
    payload: JSON.parse(job.payload_json || '{}'),
    signal: controller.signal,
    progress: ({ progress, stage, etaMs }) => {
      db().run(
        `UPDATE jobs SET progress = COALESCE(?, progress), stage = COALESCE(?, stage), eta_ms = ?, lease_until = ?, updated_at = ? WHERE id = ?`,
        [progress ?? null, stage ?? null, etaMs ?? null, Date.now() + LEASE_MS, Date.now(), job.id],
      );
      const cur = getJob(job.id);
      if (cur) {
        if (cur.status === 'paused' || cur.status === 'cancelled') controller.abort();
        notifyJob(cur);
      }
    },
    heartbeat: () => {
      db().run('UPDATE jobs SET lease_until = ? WHERE id = ?', [Date.now() + LEASE_MS, job.id]);
      const cur = getJob(job.id);
      if (cur && (cur.status === 'paused' || cur.status === 'cancelled')) controller.abort();
    },
  };
  try {
    const result = await handler(ctx);
    finish(job, {
      status: 'completed',
      progress: 1,
      eta_ms: null,
      completed_at: Date.now(),
      result_json: result ? JSON.stringify(result) : null,
      last_error_code: null,
      last_error_hint: null,
    });
  } catch (err) {
    if (controller.signal.aborted) {
      // User paused/cancelled: status already set by the control action; release the lease.
      db().run('UPDATE jobs SET leased_by = NULL, lease_until = NULL WHERE id = ?', [job.id]);
    } else if (err instanceof WaitJobError) {
      finish(job, { status: 'waiting', wait_reason: err.reason, last_error_hint: err.hint, eta_ms: null, attempts: Math.max(0, job.attempts - 1) });
    } else if (err instanceof FatalJobError) {
      finish(job, { status: 'failed', last_error_code: err.code, last_error_hint: err.hint, eta_ms: null, result_json: JSON.stringify({ retryable: err.retryable }) });
    } else {
      const code = err instanceof RetryableJobError ? err.code : 'unexpected_error';
      const hint = err instanceof RetryableJobError ? err.hint : 'Something went wrong while processing. It will retry automatically.';
      if (!(err instanceof RetryableJobError)) log.errorOf('job.unexpected', err, { jobId: job.id, kind: job.kind });
      if (job.attempts >= job.max_attempts) {
        finish(job, { status: 'failed', last_error_code: code, last_error_hint: hint, eta_ms: null });
      } else {
        const delay = err instanceof RetryableJobError && err.retryAfterMs ? err.retryAfterMs : backoff(job.attempts);
        finish(job, { status: 'pending', run_after: Date.now() + delay, last_error_code: code, last_error_hint: hint, eta_ms: null });
      }
    }
  } finally {
    w.running.delete(job.id);
  }
}

function tick() {
  const w = g.__nudgeWorker!;
  try {
    if (!acquireWorkerLease(w.id)) return;
    requeueExpiredLeases();
    while (w.running.size < MAX_CONCURRENCY) {
      const job = claim(w.id);
      if (!job) break;
      void runJob(job, w.id);
    }
  } catch (err) {
    log.errorOf('worker.tick_failed', err);
  }
}

export function startWorker() {
  if (g.__nudgeWorker?.started) return;
  g.__nudgeWorker = { started: true, id: newId(), running: new Map() };
  g.__nudgeWorker.timer = setInterval(tick, TICK_MS);
  g.__nudgeWorker.timer.unref?.();
  log.info('worker.started', { workerId: g.__nudgeWorker.id });
}

/** Test helper: run one tick synchronously and await all running jobs. */
export async function drainForTests(maxRounds = 50) {
  if (!g.__nudgeWorker) g.__nudgeWorker = { started: false, id: newId(), running: new Map() };
  for (let i = 0; i < maxRounds; i++) {
    tick();
    const running = [...g.__nudgeWorker.running.keys()];
    if (!running.length) {
      const next = db().get<{ n: number }>("SELECT COUNT(*) AS n FROM jobs WHERE status = 'pending' AND run_after <= ?", [Date.now()]);
      if (!next?.n) return;
    }
    await new Promise((r) => setTimeout(r, 10));
  }
}
