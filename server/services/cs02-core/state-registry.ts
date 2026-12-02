import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { MACHINES, type MachineName } from '@/lib/states';

/**
 * State Machine Registry (X-05, OQ-42 open): every domain status machine is defined once in
 * lib/states.ts (shared with the client for display labels) and every transition is validated here.
 */
export class InvalidTransition extends Error {
  constructor(machine: string, from: string | null, to: string) {
    super(`Invalid ${machine} transition ${from ?? '∅'} → ${to}`);
  }
}

export function canTransition<M extends MachineName>(machine: M, from: string | null, to: string): boolean {
  const def = MACHINES[machine];
  if (!(to in def.states)) return false;
  if (from === null) return (def.initial as readonly string[]).includes(to);
  if (from === to) return true;
  const allowed = (def.transitions as Record<string, readonly string[]>)[from];
  return !!allowed && allowed.includes(to);
}

export function assertTransition<M extends MachineName>(machine: M, from: string | null, to: string) {
  if (!canTransition(machine, from, to)) throw new InvalidTransition(machine, from, to);
}

/** Validate + record a transition (audit trail). Caller performs the actual row update in the same tx. */
export function recordTransition(
  machine: MachineName,
  entityId: string,
  from: string | null,
  to: string,
  actor: string | null,
  reason?: string,
) {
  assertTransition(machine, from, to);
  if (from === to) return;
  db().run(
    'INSERT INTO state_transitions (id, machine, entity_id, from_state, to_state, actor, reason, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [newId(), machine, entityId, from, to, actor, reason ?? null, Date.now()],
  );
}
