import type { FlowSnapshot, FlowStore } from './machine';

export class InMemoryFlowStore<S extends string> implements FlowStore<S> {
  private readonly rows = new Map<string, FlowSnapshot<S>>();

  async load(id: string): Promise<FlowSnapshot<S> | null> {
    return this.rows.get(id) ?? null;
  }

  async save(snapshot: FlowSnapshot<S>): Promise<void> {
    this.rows.set(snapshot.id, { ...snapshot });
  }

  async list(): Promise<FlowSnapshot<S>[]> {
    return [...this.rows.values()];
  }

  async remove(id: string): Promise<void> {
    this.rows.delete(id);
  }
}
