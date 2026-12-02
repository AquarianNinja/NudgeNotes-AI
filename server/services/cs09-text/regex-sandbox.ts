import 'server-only';
import { Worker } from 'node:worker_threads';
import { REPLACEMENT_LIMITS, type CompiledPattern, type Match } from '@/lib/text/replace-engine';
import { log } from '@/server/lib/log';

/**
 * Safe execution for Advanced Regex replacements (APP01-F030). User patterns never run on the
 * request/job thread: they run in a dedicated worker thread with a hard per-call timeout
 * (~50 ms). A runaway pattern (catastrophic backtracking) terminates the worker, the call fails
 * with RegexTimeoutError and a fresh worker is started for the next call. Input and pattern sizes
 * are capped (REPLACEMENT_LIMITS). Calls are serialised so a queued call never eats another's budget.
 */
export class RegexTimeoutError extends Error {
  constructor() {
    super('regex_timeout');
  }
}

export class RegexSandboxError extends Error {
  constructor(public reason: string) {
    super('regex_error');
  }
}

// Plain CommonJS source evaluated in the worker: no app imports, no access to the DB or secrets.
const WORKER_SOURCE = `
const { parentPort } = require('node:worker_threads');
parentPort.on('message', (msg) => {
  const { id, source, flags, texts, max } = msg;
  try {
    const re = new RegExp(source, flags.includes('g') ? flags : flags + 'g');
    const out = [];
    for (const t of texts) {
      const ms = [];
      for (const m of t.matchAll(re)) {
        if (!m[0]) continue;
        ms.push({ index: m.index, text: m[0], groups: Array.prototype.slice.call(m, 1), named: m.groups ? Object.assign({}, m.groups) : null });
        if (ms.length >= max) break;
      }
      out.push(ms);
    }
    parentPort.postMessage({ id, ok: true, out });
  } catch (e) {
    parentPort.postMessage({ id, ok: false, error: String((e && e.message) || 'error').slice(0, 200) });
  }
});
`;

type Pending = { resolve: (v: Match[][]) => void; reject: (e: Error) => void; timer: NodeJS.Timeout };
type State = { worker: Worker | null; online: Promise<void> | null; pending: Map<number, Pending>; seq: number; chain: Promise<unknown> };
const g = globalThis as unknown as { __nudgeRegexSandbox?: State };
const state: State = (g.__nudgeRegexSandbox ??= { worker: null, online: null, pending: new Map(), seq: 0, chain: Promise.resolve() });

function failAll(err: Error) {
  for (const [id, p] of state.pending) {
    clearTimeout(p.timer);
    p.reject(err);
    state.pending.delete(id);
  }
}

function reset() {
  const w = state.worker;
  state.worker = null;
  state.online = null;
  if (w) void w.terminate().catch(() => {});
}

function ensureWorker(): Promise<Worker> {
  if (state.worker && state.online) return state.online.then(() => state.worker as Worker);
  const worker = new Worker(WORKER_SOURCE, { eval: true, resourceLimits: { maxOldGenerationSizeMb: 64, maxYoungGenerationSizeMb: 16 } });
  worker.unref();
  state.worker = worker;
  state.online = new Promise<void>((resolve, reject) => {
    worker.once('online', () => resolve());
    worker.once('error', reject);
  });
  worker.on('message', (msg: { id: number; ok: boolean; out?: Match[][]; error?: string }) => {
    const p = state.pending.get(msg.id);
    if (!p) return;
    clearTimeout(p.timer);
    state.pending.delete(msg.id);
    if (msg.ok) p.resolve(msg.out ?? []);
    else p.reject(new RegexSandboxError(msg.error ?? 'error'));
  });
  worker.on('error', (err) => {
    log.errorOf('text.regex_worker_error', err);
    if (state.worker === worker) reset();
    failAll(new RegexSandboxError('worker_error'));
  });
  worker.on('exit', () => {
    if (state.worker === worker) {
      state.worker = null;
      state.online = null;
    }
  });
  return state.online.then(() => worker);
}

async function runOnce(p: CompiledPattern, texts: string[], timeoutMs: number, max: number): Promise<Match[][]> {
  const worker = await ensureWorker();
  const id = ++state.seq;
  return new Promise<Match[][]>((resolve, reject) => {
    const timer = setTimeout(() => {
      state.pending.delete(id);
      reset(); // terminate the runaway worker; the next call starts a fresh one
      reject(new RegexTimeoutError());
    }, timeoutMs);
    state.pending.set(id, { resolve, reject, timer });
    worker.postMessage({ id, source: p.source, flags: p.flags, texts, max });
  });
}

/**
 * Match `pattern` against every text in the sandbox. Texts are batched (≤ chunkChars per call, each
 * with its own timeout). Oversized texts are not processed and are reported in `oversized`.
 */
export async function sandboxMatch(
  pattern: CompiledPattern,
  texts: string[],
  opts: { timeoutMs?: number; maxMatches?: number } = {},
): Promise<{ matches: Match[][]; oversized: number[] }> {
  if (pattern.source.length > REPLACEMENT_LIMITS.maxPatternLength + 64) throw new RegexSandboxError('pattern_too_long');
  const timeoutMs = opts.timeoutMs ?? REPLACEMENT_LIMITS.regexTimeoutMs;
  const max = opts.maxMatches ?? REPLACEMENT_LIMITS.maxMatchesPerText;
  const matches: Match[][] = texts.map(() => []);
  const oversized: number[] = [];
  const batches: number[][] = [];
  let cur: number[] = [];
  let size = 0;
  texts.forEach((t, i) => {
    if (t.length > REPLACEMENT_LIMITS.maxTextLength) {
      oversized.push(i);
      return;
    }
    if (cur.length && size + t.length > REPLACEMENT_LIMITS.chunkChars) {
      batches.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(i);
    size += t.length;
  });
  if (cur.length) batches.push(cur);

  const run = async () => {
    for (const batch of batches) {
      const res = await runOnce(pattern, batch.map((i) => texts[i]), timeoutMs, max);
      batch.forEach((textIndex, k) => (matches[textIndex] = res[k] ?? []));
    }
    return { matches, oversized };
  };
  // Serialise: each call's timeout covers only its own work.
  const next = state.chain.then(run, run);
  state.chain = next.catch(() => undefined);
  return next;
}

/** Does the pattern match anything in `text`? (conflict detection). Timeouts count as "unknown" → false. */
export async function sandboxTest(pattern: CompiledPattern, texts: string[]): Promise<boolean[]> {
  try {
    const { matches } = await sandboxMatch(pattern, texts, { maxMatches: 1 });
    return matches.map((m) => m.length > 0);
  } catch {
    return texts.map(() => false);
  }
}

/** Test helper: stop the worker so a test process can exit promptly. */
export async function __stopSandboxForTests() {
  reset();
}
