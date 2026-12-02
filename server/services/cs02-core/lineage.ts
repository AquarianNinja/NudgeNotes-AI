import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';

/**
 * Artifact Lineage Graph (X-13). Every derived item records its sources, so deletion (APP01-F060.2),
 * redaction (APP05-F003), revocation and account closure (APP02-F036) can reach every descendant.
 */
export type RefKind =
  | 'meeting'
  | 'media_asset'
  | 'artifact'
  | 'artifact_version'
  | 'segment'
  | 'anchor'
  | 'personal_note'
  | 'action_item'
  | 'share'
  | 'export'
  | 'chat_message'
  | 'report_run'
  | 'voice_example';

export interface Ref {
  kind: RefKind;
  id: string;
}

export type Relation = 'derived_from' | 'evidence' | 'excerpt' | 'export' | 'share_snapshot' | 'contains' | 'enhanced_from' | 'redacted_from';

export function link(from: Ref, to: Ref, relation: Relation) {
  db().run(
    `INSERT INTO lineage_edges (id, from_kind, from_id, to_kind, to_id, relation, created_at)
     SELECT ?, ?, ?, ?, ?, ?, ?
      WHERE NOT EXISTS (SELECT 1 FROM lineage_edges WHERE from_kind = ? AND from_id = ? AND to_kind = ? AND to_id = ? AND relation = ?)`,
    [newId(), from.kind, from.id, to.kind, to.id, relation, Date.now(), from.kind, from.id, to.kind, to.id, relation],
  );
}

/** All refs derived (transitively) from `root`, excluding root itself. */
export function descendants(root: Ref, maxNodes = 50_000): Ref[] {
  const seen = new Set<string>([`${root.kind}:${root.id}`]);
  const out: Ref[] = [];
  const queue: Ref[] = [root];
  while (queue.length && out.length < maxNodes) {
    const cur = queue.shift()!;
    const rows = db().all<{ to_kind: RefKind; to_id: string }>(
      'SELECT to_kind, to_id FROM lineage_edges WHERE from_kind = ? AND from_id = ?',
      [cur.kind, cur.id],
    );
    for (const r of rows) {
      const key = `${r.to_kind}:${r.to_id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const ref = { kind: r.to_kind, id: r.to_id };
      out.push(ref);
      queue.push(ref);
    }
  }
  return out;
}

export function ancestors(leaf: Ref): Ref[] {
  const seen = new Set<string>([`${leaf.kind}:${leaf.id}`]);
  const out: Ref[] = [];
  const queue: Ref[] = [leaf];
  while (queue.length) {
    const cur = queue.shift()!;
    const rows = db().all<{ from_kind: RefKind; from_id: string }>(
      'SELECT from_kind, from_id FROM lineage_edges WHERE to_kind = ? AND to_id = ?',
      [cur.kind, cur.id],
    );
    for (const r of rows) {
      const key = `${r.from_kind}:${r.from_id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const ref = { kind: r.from_kind, id: r.from_id };
      out.push(ref);
      queue.push(ref);
    }
  }
  return out;
}

export function hasIncomingLineage(ref: Ref): boolean {
  return !!db().get('SELECT 1 FROM lineage_edges WHERE to_kind = ? AND to_id = ? LIMIT 1', [ref.kind, ref.id]);
}

export function removeEdgesFor(ref: Ref) {
  db().run('DELETE FROM lineage_edges WHERE (from_kind = ? AND from_id = ?) OR (to_kind = ? AND to_id = ?)', [
    ref.kind,
    ref.id,
    ref.kind,
    ref.id,
  ]);
}
