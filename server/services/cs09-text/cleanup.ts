import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { badRequest } from '@/server/lib/http';
import { getOwnedMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { getSettings } from '@/server/services/cs01-identity/settings';
import { cleanSegments, cleanupNotice, type CleanupMode, type CleanupTone } from '@/lib/text/cleanup-rules';
import { currentTranscriptVersionId, deriveTranscriptVersion } from './derive';
import { audit } from '@/server/services/cs08-speakers/audit';

/**
 * On-device text clean-up (APP01-F034), tone (APP01-F035), shared smart-paragraph rule (APP01-F036).
 * The deterministic rules live in lib/text/cleanup-rules.ts so the browser uses the very same code.
 * Global default (settings.cleanupMode / cleanupTone) with a per-meeting override; every clean-up
 * is a new transcript version (origin 'cleanup') — originals preserved, before/after comparison and
 * undo via versions. No cloud call is ever made from here.
 */
export { cleanText, cleanSegments, cleanupNotice, CLEANUP_MODES, MODEL_ONLY_CAPABILITIES, TONE_COMBINATION_PLACEHOLDER } from '@/lib/text/cleanup-rules';
export type { CleanupMode, CleanupTone } from '@/lib/text/cleanup-rules';

export function meetingCleanupPrefs(meetingId: string, ownerId: string): { mode: CleanupMode; tone: CleanupTone; overridden: boolean } {
  const s = getSettings(ownerId);
  const row = db().get<{ cleanup_mode: CleanupMode | null; cleanup_tone: CleanupTone | null }>('SELECT cleanup_mode, cleanup_tone FROM text_meeting_prefs WHERE meeting_id = ?', [meetingId]);
  return { mode: row?.cleanup_mode ?? s.cleanupMode, tone: row?.cleanup_tone ?? s.cleanupTone, overridden: !!(row?.cleanup_mode || row?.cleanup_tone) };
}

export function setMeetingCleanupPrefs(meetingId: string, ownerId: string, prefs: { mode?: CleanupMode | null; tone?: CleanupTone | null } | null) {
  getOwnedMeeting(meetingId, ownerId);
  if (!prefs) {
    db().run('DELETE FROM text_meeting_prefs WHERE meeting_id = ?', [meetingId]);
    return;
  }
  db().run(
    `INSERT INTO text_meeting_prefs (meeting_id, cleanup_mode, cleanup_tone, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(meeting_id) DO UPDATE SET cleanup_mode = excluded.cleanup_mode, cleanup_tone = excluded.cleanup_tone, updated_at = excluded.updated_at`,
    [meetingId, prefs.mode ?? null, prefs.tone ?? null, Date.now()],
  );
}

export interface CleanupPreview {
  fromVersionId: string;
  mode: CleanupMode;
  tone: CleanupTone;
  notice: ReturnType<typeof cleanupNotice>;
  changed: number;
  reverted: number;
  items: { segKey: string; startMs: number; speakerId: string | null; before: string; after: string }[];
}

/** Before/after comparison without saving anything. */
export function previewCleanup(meetingId: string, ownerId: string, mode: CleanupMode, tone: CleanupTone, fromVersionId?: string): CleanupPreview {
  getOwnedMeeting(meetingId, ownerId);
  const from = fromVersionId ?? currentTranscriptVersionId(meetingId);
  if (!from) throw badRequest('This meeting has no transcript yet.');
  const segs = getSegments(from);
  const res = cleanSegments(segs, mode);
  const items = res.segments
    .map((s, i) => ({ segKey: s.segKey, startMs: segs[i].startMs, speakerId: s.speakerId, before: segs[i].text, after: s.text }))
    .filter((x) => x.before !== x.after);
  return { fromVersionId: from, mode, tone, notice: cleanupNotice(mode, tone), changed: res.changed, reverted: res.reverted, items: items.slice(0, 300) };
}

/** Create a clean-up version. Returns null versionId when nothing would change. */
export function applyCleanup(input: { meetingId: string; ownerId: string; actorId: string | null; mode: CleanupMode; tone: CleanupTone; fromVersionId: string; expectCurrent?: boolean; makeCurrent?: boolean }) {
  const segs = getSegments(input.fromVersionId);
  const res = cleanSegments(segs, input.mode);
  const notice = cleanupNotice(input.mode, input.tone);
  const runId = newId();
  if (!res.changed) {
    return { runId: null, versionId: null as string | null, changed: 0, reverted: res.reverted, notice };
  }
  const byId = new Map(segs.map((s, i) => [s.id, res.segments[i]]));
  const v = deriveTranscriptVersion({
    meetingId: input.meetingId,
    actorId: input.actorId,
    fromVersionId: input.fromVersionId,
    origin: 'cleanup',
    label: `Clean-up: ${input.mode}`,
    kind: 'cleanup',
    derivation: { mode: input.mode, changes: res.changed },
    transform: (s) => {
      const c = byId.get(s.id);
      return c && c.cleaned ? { ...s, text: c.text } : s;
    },
    expectCurrent: input.expectCurrent,
    makeCurrent: input.makeCurrent,
    followPrimary: true,
  });
  db().run(
    `INSERT INTO text_runs (id, meeting_id, owner_id, kind, status, input_version_id, output_version_id, final_version_id, changes, skipped_json, mode, created_by, created_at)
     VALUES (?, ?, ?, 'cleanup', 'completed', ?, ?, ?, ?, ?, ?, ?, ?)`,
    [runId, input.meetingId, input.ownerId, input.fromVersionId, v.id, v.id, res.changed, JSON.stringify(res.reverted ? [{ reason: 'factual', count: res.reverted }] : []), input.mode, input.actorId, Date.now()],
  );
  audit({ userId: input.ownerId, actorId: input.actorId, action: 'text.cleanup', targetKind: 'meeting', targetId: input.meetingId, data: { mode: input.mode, versionId: v.id, changes: res.changed } });
  return { runId, versionId: v.id as string | null, changed: res.changed, reverted: res.reverted, notice };
}
