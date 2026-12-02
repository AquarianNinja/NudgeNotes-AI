import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { link } from './lineage';

/**
 * One Anchor entity (X-06): Bookmarks (APP01-F059), Saved passages (APP07-F047),
 * Pins (UF-01.1), Photo moments (APP13-F001) and recording gaps. UI names stay distinct.
 */
export type AnchorType = 'bookmark' | 'saved_passage' | 'pin' | 'photo_moment' | 'gap';

export interface AnchorRow {
  id: string;
  meeting_id: string | null;
  owner_id: string;
  type: AnchorType;
  t_ms: number | null;
  end_ms: number | null;
  target_kind: string | null;
  target_id: string | null;
  label: string | null;
  category: string | null;
  note: string | null;
  visibility: 'owner' | 'shared';
  media_asset_id: string | null;
  ocr_text: string | null;
  data_json: string | null;
  created_at: number;
  updated_at: number;
}

export function createAnchor(input: {
  ownerId: string;
  meetingId: string | null;
  type: AnchorType;
  tMs?: number | null;
  endMs?: number | null;
  targetKind?: string | null;
  targetId?: string | null;
  label?: string | null;
  category?: string | null;
  note?: string | null;
  mediaAssetId?: string | null;
  ocrText?: string | null;
  data?: Record<string, unknown>;
  visibility?: 'owner' | 'shared';
}): AnchorRow {
  const id = newId();
  const now = Date.now();
  db().run(
    `INSERT INTO anchors (id, meeting_id, owner_id, type, t_ms, end_ms, target_kind, target_id, label, category, note, visibility,
                          media_asset_id, ocr_text, data_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.meetingId,
      input.ownerId,
      input.type,
      input.tMs ?? null,
      input.endMs ?? null,
      input.targetKind ?? null,
      input.targetId ?? null,
      input.label ?? null,
      input.category ?? null,
      input.note ?? null,
      input.visibility ?? 'owner',
      input.mediaAssetId ?? null,
      input.ocrText ?? null,
      input.data ? JSON.stringify(input.data) : null,
      now,
      now,
    ],
  );
  if (input.meetingId) link({ kind: 'meeting', id: input.meetingId }, { kind: 'anchor', id }, 'contains');
  if (input.mediaAssetId) link({ kind: 'media_asset', id: input.mediaAssetId }, { kind: 'anchor', id }, 'contains');
  return db().get<AnchorRow>('SELECT * FROM anchors WHERE id = ?', [id])!;
}

export function listAnchors(meetingId: string, ownerId: string, types?: AnchorType[]) {
  const params: string[] = [meetingId, ownerId];
  let sql = 'SELECT * FROM anchors WHERE meeting_id = ? AND owner_id = ?';
  if (types?.length) {
    sql += ` AND type IN (${types.map(() => '?').join(',')})`;
    params.push(...types);
  }
  return db().all<AnchorRow>(`${sql} ORDER BY COALESCE(t_ms, 0), created_at`, params);
}

export function updateAnchor(id: string, ownerId: string, patch: Partial<Pick<AnchorRow, 'label' | 'category' | 'note' | 't_ms' | 'ocr_text'>>) {
  const keys = Object.keys(patch) as (keyof typeof patch)[];
  if (!keys.length) return;
  db().run(
    `UPDATE anchors SET ${keys.map((k) => `${k} = ?`).join(', ')}, updated_at = ? WHERE id = ? AND owner_id = ?`,
    [...keys.map((k) => (patch[k] ?? null) as string | number | null), Date.now(), id, ownerId],
  );
}

export function deleteAnchor(id: string, ownerId: string) {
  db().run('DELETE FROM anchors WHERE id = ? AND owner_id = ?', [id, ownerId]);
}
