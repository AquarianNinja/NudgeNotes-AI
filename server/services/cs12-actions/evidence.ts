import 'server-only';
import { getMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { speakerMap } from '@/server/services/cs02-core/speakers';
import type { Evidence, Segment } from '@/lib/contracts';
import { effectiveTranscriptVersionId } from '@/server/services/cs11-knowledge/indexer';
import { jumpHref } from '@/components/search/model';
import type { ActionEvidenceView } from '@/components/actions/model';

/**
 * Evidence links for action items (APP01-F052): meeting, excerpt, speaker, timestamp and audio jump.
 * Excerpts come from the meeting's primary transcript version; speakers resolve through stable ids
 * (APP01-F017.2), so a rename updates the label without touching the item.
 */
const MAX_EXCERPT = 320;

export function evidenceResolver(audience: 'owner' | 'recipient') {
  const segCache = new Map<string, Map<string, Segment>>();
  const spkCache = new Map<string, Map<string, { label: string }>>();

  const segments = (meetingId: string) => {
    let map = segCache.get(meetingId);
    if (!map) {
      map = new Map();
      const m = getMeeting(meetingId);
      const v = m ? effectiveTranscriptVersionId(m) : null;
      if (v) for (const s of getSegments(v)) map.set(s.segKey, s);
      segCache.set(meetingId, map);
    }
    return map;
  };

  const speakerLabel = (meetingId: string | null, speakerId: string | null | undefined) => {
    if (!meetingId || !speakerId) return null;
    let map = spkCache.get(meetingId);
    if (!map) {
      map = speakerMap(meetingId, audience);
      spkCache.set(meetingId, map);
    }
    return map.get(speakerId)?.label ?? null;
  };

  const evidence = (meetingId: string | null, json: string): ActionEvidenceView[] => {
    let list: Partial<Evidence>[] = [];
    try {
      const parsed = JSON.parse(json);
      list = Array.isArray(parsed) ? parsed : [];
    } catch {
      list = [];
    }
    if (!meetingId) return [];
    const segs = list.length ? segments(meetingId) : new Map<string, Segment>();
    return list.slice(0, 5).map((e) => {
      const seg = e.segKey ? segs.get(e.segKey) : undefined;
      const startMs = typeof e.startMs === 'number' ? e.startMs : (seg?.startMs ?? null);
      const text = seg?.text ?? null;
      return {
        segKey: e.segKey ?? null,
        startMs,
        endMs: typeof e.endMs === 'number' ? e.endMs : (seg?.endMs ?? null),
        speaker: speakerLabel(meetingId, e.speakerId ?? seg?.speakerId ?? null),
        excerpt: text ? (text.length > MAX_EXCERPT ? `${text.slice(0, MAX_EXCERPT)}…` : text) : null,
        missing: !!e.segKey && !seg,
        href: jumpHref(meetingId, startMs),
      };
    });
  };

  return { evidence, speakerLabel };
}
