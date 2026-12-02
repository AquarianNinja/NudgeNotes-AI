import 'server-only';
import fs from 'node:fs';
import { db } from '@/server/db';
import { absolutePath } from '@/server/services/cs03-storage/media-store';
import { countShareRowsForMeeting, hasColumn, tablesWithColumn, userTables } from './defensive';

/**
 * Content inventory before deletion (APP01-F060.2): only artifacts that exist get counts and sizes;
 * everything else is listed as "Not Created". `fate` says what deletion does with each category.
 * Counts and byte sizes only — never content.
 */
export type Fate = 'deleted' | 'kept_unlinked' | 'revoked' | 'removed' | 'not_recalled';

export interface InventoryItem {
  key: string;
  label: string;
  count: number;
  bytes: number | null;
  status: 'present' | 'not_created';
  fate: Fate;
  note?: string;
}

/** Voice examples / profiles (CS-08 `speaker_profile_examples`, `speaker_profiles`). */
export const VOICE_TABLE_RE = /(voice|speaker_profile)/i;
/** Owner AI chats about a meeting. Team Chat (chat_conversations/messages) belongs to other people too and is NOT matched. */
export const AI_CHAT_TABLE_RE = /(ai_chat|ask_ai|ask_thread|copilot)/i;

/** Tables whose rows outlive a meeting purge: consent evidence and billing records (ids only). */
export const LIFECYCLE_KEEP_TABLES = ['consent_records', 'credit_ledger', 'credit_reservations', 'usage_events', 'pending_charges'];

/** Tables the purge handles explicitly (in a safe order), so the generic sweep skips them. */
export const LIFECYCLE_EXPLICIT_TABLES = [
  'meetings',
  'personal_notes',
  'media_assets',
  'artifacts',
  'anchors',
  'action_items',
  'jobs',
  'lifecycle_records',
  'redactions',
  'exports',
  'account_archives',
  'upload_sessions',
];

export const SWEEP_EXCLUDE = new Set([...LIFECYCLE_KEEP_TABLES, ...LIFECYCLE_EXPLICIT_TABLES]);

/** Core tables counted under their own inventory rows (not as "other linked records"). */
const CORE_COUNTED = ['recording_sessions', 'channels', 'recording_gaps', 'speakers', 'speaker_keys', 'speaker_label_events'];

const n = (sql: string, p: (string | number)[]) => db().get<{ n: number; b: number | null }>(sql, p) ?? { n: 0, b: 0 };

function fileBytes(paths: string[]) {
  let total = 0;
  for (const p of paths) {
    try {
      total += fs.statSync(absolutePath(p)).size;
    } catch {
      /* missing file */
    }
  }
  return total;
}

/** Artifacts outside this meeting that were derived from it (independent MindNote copies etc.). */
export function independentCopies(meetingId: string) {
  return db().all<{ id: string; kind: string }>(
    `SELECT DISTINCT a.id, a.kind FROM artifacts a
       JOIN artifact_versions v ON v.artifact_id = a.id
       JOIN lineage_edges e ON e.to_kind = 'artifact_version' AND e.to_id = v.id
       JOIN artifact_versions src ON e.from_kind = 'artifact_version' AND e.from_id = src.id
       JOIN artifacts sa ON sa.id = src.artifact_id
      WHERE sa.meeting_id = ? AND (a.meeting_id IS NULL OR a.meeting_id <> ?) AND a.deleted_at IS NULL`,
    [meetingId, meetingId],
  );
}

function item(key: string, label: string, count: number, bytes: number | null, fate: Fate, note?: string): InventoryItem {
  return { key, label, count, bytes: count ? bytes : null, status: count ? 'present' : 'not_created', fate, note };
}

export function meetingInventory(meetingId: string, opts: { includeThoughts?: boolean } = {}): InventoryItem[] {
  const media = db().all<{ role: string; path: string; bytes: number }>('SELECT role, path, bytes FROM media_assets WHERE meeting_id = ?', [meetingId]);
  const audio = media.filter((m) => ['original', 'canonical', 'enhanced', 'redacted', 'section', 'extracted'].includes(m.role));
  const photos = media.filter((m) => m.role === 'photo');
  const files = media.filter((m) => m.role === 'attachment' || m.role === 'export');
  const versions = (kinds: string[]) =>
    n(
      `SELECT COUNT(*) AS n, SUM(LENGTH(COALESCE(v.content_json, ''))) AS b FROM artifact_versions v JOIN artifacts a ON a.id = v.artifact_id
        WHERE a.meeting_id = ? AND a.kind IN (${kinds.map(() => '?').join(',')})`,
      [meetingId, ...kinds],
    );
  const transcript = versions(['transcript']);
  const segBytes = n(
    `SELECT COUNT(*) AS n, SUM(LENGTH(s.text)) AS b FROM transcript_segments s JOIN artifact_versions v ON v.id = s.version_id JOIN artifacts a ON a.id = v.artifact_id
      WHERE a.meeting_id = ? AND a.kind = 'transcript'`,
    [meetingId],
  );
  const notes = versions(['notes']);
  const mindnote = versions(['mindnote']);
  const otherAi = versions(['infographic', 'scorecard', 'report', 'title_suggestions', 'ocr', 'draft', 'audio_report']);
  const personalSummaryArtifacts = versions(['personal_summary']);
  const copies = independentCopies(meetingId);
  const thoughts = n(`SELECT COUNT(*) AS n, SUM(LENGTH(body)) AS b FROM personal_notes WHERE meeting_id = ? AND deleted_at IS NULL`, [meetingId]);
  const anchors = n('SELECT COUNT(*) AS n, SUM(LENGTH(COALESCE(label, \'\')) + LENGTH(COALESCE(note, \'\')) + LENGTH(COALESCE(ocr_text, \'\'))) AS b FROM anchors WHERE meeting_id = ?', [meetingId]);
  const actions = n('SELECT COUNT(*) AS n, SUM(LENGTH(title) + LENGTH(COALESCE(detail, \'\'))) AS b FROM action_items WHERE meeting_id = ?', [meetingId]);
  const speakers = n('SELECT COUNT(*) AS n, NULL AS b FROM speakers WHERE meeting_id = ?', [meetingId]);
  const search = n('SELECT COUNT(*) AS n, SUM(LENGTH(body)) AS b FROM search_index WHERE meeting_id = ?', [meetingId]);
  const exportsMade = n('SELECT COUNT(*) AS n, SUM(bytes) AS b FROM exports WHERE meeting_id = ?', [meetingId]);
  const shares = countShareRowsForMeeting(meetingId);

  let voice = 0;
  for (const t of tablesWithColumn('meeting_id', VOICE_TABLE_RE)) voice += n(`SELECT COUNT(*) AS n, NULL AS b FROM ${t} WHERE meeting_id = ?`, [meetingId]).n;
  voice += n("SELECT COUNT(*) AS n, NULL AS b FROM lineage_edges WHERE from_kind = 'meeting' AND from_id = ? AND to_kind = 'voice_example'", [meetingId]).n;
  let aiChats = 0;
  for (const t of tablesWithColumn('meeting_id', AI_CHAT_TABLE_RE)) aiChats += n(`SELECT COUNT(*) AS n, NULL AS b FROM ${t} WHERE meeting_id = ?`, [meetingId]).n;
  let other = 0;
  const skip = new Set([...SWEEP_EXCLUDE, ...CORE_COUNTED]);
  for (const t of userTables()) {
    if (skip.has(t) || VOICE_TABLE_RE.test(t) || AI_CHAT_TABLE_RE.test(t) || /(share|public_link|invitation|invite|grant|search_)/i.test(t)) continue;
    if (!hasColumn(t, 'meeting_id')) continue;
    other += n(`SELECT COUNT(*) AS n, NULL AS b FROM ${t} WHERE meeting_id = ?`, [meetingId]).n;
  }

  const thoughtsFate: Fate = opts.includeThoughts ? 'deleted' : 'kept_unlinked';
  return [
    item('audio', 'Audio recordings', audio.length, fileBytes(audio.map((a) => a.path)) || audio.reduce((s, a) => s + a.bytes, 0), 'deleted', 'Originals, canonical, enhanced and section files.'),
    item('transcripts', 'Transcript versions', transcript.n, (transcript.b ?? 0) + (segBytes.b ?? 0), 'deleted', segBytes.n ? `${segBytes.n} transcript lines across all versions.` : undefined),
    item('notes', 'AI notes versions', notes.n, notes.b, 'deleted'),
    item('mindnote', 'MindNote (this meeting)', mindnote.n, mindnote.b, 'deleted', 'Deleted and recovered together with the meeting.'),
    item('mindnote_copies', 'Independent copies (MindNote and other)', copies.length, null, 'kept_unlinked', 'Kept, and unlinked from this meeting.'),
    item('other_ai', 'Other AI outputs (scorecards, reports, titles)', otherAi.n, otherAi.b, 'deleted'),
    item('personal_summaries', 'Personal summaries', personalSummaryArtifacts.n, personalSummaryArtifacts.b, 'deleted'),
    item('thoughts', 'My Thoughts and personal notes', thoughts.n, thoughts.b, thoughtsFate, opts.includeThoughts ? 'You chose to delete these too.' : 'Kept in your Office Diary and unlinked from this meeting.'),
    item('photos', 'Photos', photos.length, fileBytes(photos.map((p) => p.path)), 'deleted'),
    item('attachments', 'Attachments', files.length, fileBytes(files.map((p) => p.path)), 'deleted'),
    item('anchors', 'Bookmarks, saved passages and pins', anchors.n, anchors.b, 'deleted'),
    item('actions', 'Action Center items', actions.n, actions.b, 'removed', 'Hidden from the Action Center while discarded; deleted permanently.'),
    item('speakers', 'Speaker labels', speakers.n, null, 'deleted'),
    item('search', 'Search and AI retrieval entries', search.n, search.b, 'removed', 'Removed as soon as the meeting is discarded.'),
    item('shares', 'Active shares and links', shares, null, 'revoked', 'Revoked immediately; restoring does not reinstate them.'),
    item('voice', 'Meeting-derived voice examples', voice, null, 'removed', 'Earlier learning effects on recognition may remain until profiles are re-trained.'),
    item('ai_chats', 'AI chats about this meeting', aiChats, null, 'deleted'),
    item('exports', 'Exports and copies already made', exportsMade.n, exportsMade.b, 'not_recalled', 'Files you downloaded or copied outside the app cannot be recalled.'),
    item('other', 'Other linked records', other, null, 'deleted'),
  ];
}

export function combineInventories(lists: InventoryItem[][]): InventoryItem[] {
  if (!lists.length) return [];
  return lists[0].map((first, i) => {
    const count = lists.reduce((s, l) => s + (l[i]?.count ?? 0), 0);
    const bytes = lists.reduce((s, l) => s + (l[i]?.bytes ?? 0), 0);
    return { ...first, count, bytes: count ? bytes : null, status: count ? 'present' : 'not_created' };
  });
}
