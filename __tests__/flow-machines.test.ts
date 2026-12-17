import { defineMachine, sendEvent, type FlowSnapshot, type FlowStore } from '@/data/flows/machine';

type TestState = 'a' | 'b' | 'done';
type TestEvent = { type: 'next' } | { type: 'finish' };

type MemRow = FlowSnapshot<TestState>;

function makeStore() {
  const rows = new Map<string, MemRow>();
  let clock = 0;
  const store: FlowStore<TestState> = {
    async load(id) {
      return rows.get(id) ?? null;
    },
    async save(snapshot) {
      rows.set(snapshot.id, { ...snapshot });
    },
    async list() {
      return [...rows.values()];
    },
    async remove(id) {
      rows.delete(id);
    },
  };
  return { rows, store, tick: () => (++clock).toString() };
}

const machine = defineMachine<TestState, TestEvent>({
  kind: 'test',
  initial: 'a',
  transitions: {
    a: { next: 'b', finish: 'done' },
    b: { finish: 'done' },
    done: {},
  },
});

describe('persisted state machine runner', () => {
  it('starts in the initial state and persists after every event', async () => {
    const { store, rows } = makeStore();
    const before = await sendEvent(machine, store, 'f1', { type: 'next' });
    expect(before.state).toBe('b');
    expect(rows.get('f1')?.state).toBe('b');
  });

  it('applies transitions on top of the persisted state (resume after kill)', async () => {
    const { store, rows } = makeStore();
    await sendEvent(machine, store, 'f1', { type: 'next' });
    rows.clear();
    await store.save({ id: 'f1', kind: 'test', state: 'b', updatedAt: '1' });
    const after = await sendEvent(machine, store, 'f1', { type: 'finish' });
    expect(after.state).toBe('done');
  });

  it('ignores events that are invalid for the current state and leaves the snapshot untouched', async () => {
    const { store } = makeStore();
    const snapshot = await sendEvent(machine, store, 'f1', { type: 'finish' });
    const unchanged = await sendEvent(machine, store, 'f1', { type: 'next' });
    expect(unchanged.state).toBe('done');
    expect(unchanged).toEqual(snapshot);
  });

  it('stamps updatedAt on every transition', async () => {
    const { store } = makeStore();
    const first = await sendEvent(machine, store, 'f1', { type: 'next' }, 't1');
    const second = await sendEvent(machine, store, 'f1', { type: 'finish' }, 't2');
    expect(first.updatedAt).toBe('t1');
    expect(second.updatedAt).toBe('t2');
  });

  it('lists snapshots by kind for the checkpoint scan', async () => {
    const { store } = makeStore();
    await sendEvent(machine, store, 'f1', { type: 'next' });
    await sendEvent(machine, store, 'f2', { type: 'finish' });
    const all = await store.list();
    expect(all).toHaveLength(2);
    expect(all.every((row) => row.kind === 'test')).toBe(true);
  });
});
