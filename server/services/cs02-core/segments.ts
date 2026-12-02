import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import type { Segment } from '@/lib/contracts';

/** Transcript segment storage shared by transcription, editing, speakers, text pipeline, search, export. */
interface SegmentRow {
  id: string;
  version_id: string;
  seg_key: string;
  channel_id: string | null;
  speaker_id: string | null;
  start_ms: number;
  end_ms: number;
  text: string;
  words_json: string | null;
  confidence: number | null;
  flags_json: string | null;
}

function toSegment(r: SegmentRow): Segment {
  return {
    id: r.id,
    segKey: r.seg_key,
    channelId: r.channel_id,
    speakerId: r.speaker_id,
    startMs: r.start_ms,
    endMs: r.end_ms,
    text: r.text,
    words: r.words_json ? JSON.parse(r.words_json) : undefined,
    confidence: r.confidence,
    flags: r.flags_json ? JSON.parse(r.flags_json) : undefined,
  };
}

export function insertSegments(versionId: string, segments: Omit<Segment, 'id'>[]) {
  db().tx(() => {
    for (const s of segments) {
      db().run(
        `INSERT INTO transcript_segments (id, version_id, seg_key, channel_id, speaker_id, start_ms, end_ms, text, words_json, confidence, flags_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          newId(),
          versionId,
          s.segKey,
          s.channelId ?? null,
          s.speakerId ?? null,
          Math.round(s.startMs),
          Math.round(s.endMs),
          s.text,
          s.words ? JSON.stringify(s.words) : null,
          s.confidence ?? null,
          s.flags ? JSON.stringify(s.flags) : null,
        ],
      );
    }
  });
}

export function getSegments(versionId: string): Segment[] {
  return db().all<SegmentRow>('SELECT * FROM transcript_segments WHERE version_id = ? ORDER BY start_ms, seg_key', [versionId]).map(toSegment);
}

/** Copy segments into a new version with an optional per-segment transform (edits, renames, replacements). */
export function copySegments(fromVersionId: string, toVersionId: string, transform?: (s: Segment) => Segment | null) {
  const segs = getSegments(fromVersionId);
  const out: Omit<Segment, 'id'>[] = [];
  for (const s of segs) {
    const t = transform ? transform(s) : s;
    if (t) out.push(t);
  }
  insertSegments(toVersionId, out);
  return out.length;
}

export function plainText(segments: Segment[], labelFor?: (speakerId: string | null) => string) {
  return segments
    .map((s) => {
      const who = labelFor ? labelFor(s.speakerId) : s.speakerId ?? 'Speaker';
      return `[${fmt(s.startMs)}] ${who}: ${s.text}`;
    })
    .join('\n');
}

function fmt(ms: number) {
  const t = Math.floor(ms / 1000);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
}
