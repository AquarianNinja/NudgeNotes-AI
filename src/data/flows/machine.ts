export type FlowSnapshot<S> = {
  id: string;
  kind: string;
  meetingId?: string;
  state: S;
  updatedAt: string;
};

export interface FlowStore<S> {
  load: (id: string) => Promise<FlowSnapshot<S> | null>;
  save: (snapshot: FlowSnapshot<S>) => Promise<void>;
  list: () => Promise<FlowSnapshot<S>[]>;
  remove: (id: string) => Promise<void>;
}

export type Machine<S extends string, E extends { type: string }> = {
  kind: string;
  initial: S;
  transitions: { [K in S]: { [T in E['type']]?: S } };
};

export function defineMachine<S extends string, E extends { type: string }>(config: {
  kind: string;
  initial: S;
  transitions: { [K in S]: { [T in E['type']]?: S } };
}): Machine<S, E> {
  return config;
}

export async function sendEvent<S extends string, E extends { type: string }>(
  machine: Machine<S, E>,
  store: FlowStore<S>,
  id: string,
  event: E,
  now: string = new Date().toISOString(),
  meetingId?: string,
): Promise<FlowSnapshot<S>> {
  const existing = await store.load(id);
  const snapshot: FlowSnapshot<S> =
    existing ?? { id, kind: machine.kind, meetingId, state: machine.initial, updatedAt: now };
  const next = machine.transitions[snapshot.state]?.[event.type as E['type']];
  if (!next) {
    return snapshot;
  }
  const updated: FlowSnapshot<S> = { ...snapshot, state: next, updatedAt: now };
  await store.save(updated);
  return updated;
}
