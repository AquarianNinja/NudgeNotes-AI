import 'server-only';
import { db } from '@/server/db';
import { MACHINES, type MachineName } from '@/lib/states';
import { recordTransition } from '@/server/services/cs02-core/state-registry';

/**
 * Registry helpers (X-05) for devices that replay state changes late (offline outbox, crash
 * recovery): find the shortest valid path through a machine and record every step, so the audit
 * trail never contains an invalid jump.
 */
export function machinePath(machine: MachineName, from: string | null, to: string, maxDepth = 4): string[] | null {
  const def = MACHINES[machine];
  if (!(to in def.states)) return null;
  if (from === null) return (def.initial as readonly string[]).includes(to) ? [to] : null;
  if (from === to) return [];
  const transitions = def.transitions as Record<string, readonly string[]>;
  const queue: { state: string; path: string[] }[] = [{ state: from, path: [] }];
  const seen = new Set([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.path.length >= maxDepth) continue;
    for (const next of transitions[cur.state] ?? []) {
      if (seen.has(next)) continue;
      const path = [...cur.path, next];
      if (next === to) return path;
      seen.add(next);
      queue.push({ state: next, path });
    }
  }
  return null;
}

/** Record each step from `from` to `to`; returns the steps taken (empty when already there), or null if unreachable. */
export function advanceMachine(machine: MachineName, entityId: string, from: string | null, to: string, actor: string | null, reason?: string): string[] | null {
  const path = machinePath(machine, from, to);
  if (!path) return null;
  let cur = from;
  for (const step of path) {
    recordTransition(machine, entityId, cur, step, actor, reason);
    cur = step;
  }
  return path;
}

/** Latest recorded state of an entity in a machine (for machines without their own status column). */
export function latestState(machine: MachineName, entityId: string): string | null {
  return (
    db().get<{ to_state: string }>(
      'SELECT to_state FROM state_transitions WHERE machine = ? AND entity_id = ? ORDER BY at DESC, rowid DESC LIMIT 1',
      [machine, entityId],
    )?.to_state ?? null
  );
}
