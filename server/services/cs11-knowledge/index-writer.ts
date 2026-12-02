import 'server-only';
import { db } from '@/server/db';

/**
 * Knowledge index writer (CS-11, APP07-F047). Any service that creates searchable content
 * (titles, notes, transcript segments, photo OCR, saved passages) calls these helpers.
 * Keyword search is free (no AI credits). My Thoughts live in a separate owner-only index.
 */
export type DocKind = 'meeting_title' | 'notes' | 'segment' | 'photo_ocr' | 'saved_passage' | 'mindnote' | 'action';

export interface IndexDoc {
  kind: DocKind;
  id: string;
  meetingId: string | null;
  ownerId: string;
  title?: string;
  body: string;
  tMs?: number | null;
}

export function indexDocs(docs: IndexDoc[]) {
  db().tx(() => {
    for (const d of docs) {
      for (const table of ['search_index', 'search_exact']) {
        db().run(`DELETE FROM ${table} WHERE doc_kind = ? AND doc_id = ?`, [d.kind, d.id]);
        db().run(`INSERT INTO ${table} (title, body, doc_kind, doc_id, meeting_id, owner_id, t_ms) VALUES (?, ?, ?, ?, ?, ?, ?)`, [
          d.title ?? '',
          d.body,
          d.kind,
          d.id,
          d.meetingId,
          d.ownerId,
          d.tMs ?? null,
        ]);
      }
    }
  });
}

export function removeDocs(kind: DocKind, ids: string[]) {
  db().tx(() => {
    for (const id of ids) {
      db().run('DELETE FROM search_index WHERE doc_kind = ? AND doc_id = ?', [kind, id]);
      db().run('DELETE FROM search_exact WHERE doc_kind = ? AND doc_id = ?', [kind, id]);
    }
  });
}

/** Remove everything for a meeting (discard → removed from search, APP01-F060.2). */
export function removeMeetingDocs(meetingId: string, kinds?: DocKind[]) {
  for (const table of ['search_index', 'search_exact']) {
    if (kinds?.length) {
      db().run(`DELETE FROM ${table} WHERE meeting_id = ? AND doc_kind IN (${kinds.map(() => '?').join(',')})`, [meetingId, ...kinds]);
    } else {
      db().run(`DELETE FROM ${table} WHERE meeting_id = ?`, [meetingId]);
    }
  }
}

export function indexThought(note: { id: string; ownerId: string; meetingId: string | null; title: string | null; body: string }) {
  db().run('DELETE FROM thoughts_index WHERE note_id = ?', [note.id]);
  db().run('INSERT INTO thoughts_index (title, body, note_id, owner_id, meeting_id) VALUES (?, ?, ?, ?, ?)', [
    note.title ?? '',
    note.body,
    note.id,
    note.ownerId,
    note.meetingId,
  ]);
}

export function removeThought(noteId: string) {
  db().run('DELETE FROM thoughts_index WHERE note_id = ?', [noteId]);
}
