import 'server-only';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { conflict, notFound } from '@/server/lib/http';
import { log } from '@/server/lib/log';
import { publish } from '@/server/lib/events';
import { getMeeting, getOwnedMeeting, updateMeeting } from '@/server/services/cs02-core/meetings';
import { getSegments } from '@/server/services/cs02-core/segments';
import { createVersion, currentVersion, findArtifact, getVersion, restoreVersion, versionContent } from '@/server/services/cs02-core/versioning';
import { onTranscriptFinal } from '@/server/services/cs05-processing/pipeline';
import { getSettings } from '@/server/services/cs01-identity/settings';
import type { NotesContent, Segment, TranscriptContent } from '@/lib/contracts';
import { applyOwnerRules } from './replacements';
import { applyCleanup, meetingCleanupPrefs } from './cleanup';
import { currentTranscriptVersionId, deriveTranscriptVersion } from './derive';
import { countTermUsage } from './vocabulary';
import { audit } from '@/server/services/cs08-speakers/audit';

/**
 * Text Processing Pipeline (CS-09) — job `text.post_transcription` and user-triggered stages.
 * APP01-F031 timing: default stage after transcription, before AI; optional after-AI stage with
 * preview and undo; each stage switchable (settings.replacementsBeforeAi / replacementsAfterAi);
 * correction history (text_corrections); reprocessing + note regeneration when rules change.
 * Then clean-up per mode (APP01-F034). The hand-off to downstream processing ALWAYS happens.
 */

interface RunRow {
  id: string;
  meeting_id: string;
  owner_id: string;
  kind: string;
  stage: string | null;
  status: 'completed' | 'failed' | 'undone';
  input_version_id: string;
  output_version_id: string | null;
  final_version_id: string | null;
  artifact_kind: string;
  rule_ids_json: string;
  changes: number;
  skipped_json: string;
  mode: string | null;
  error_code: string | null;
  created_at: number;
}

function insertRun(r: { id?: string; meetingId: string; ownerId: string; kind: string; stage?: string | null; status: RunRow['status']; inputVersionId: string; outputVersionId?: string | null; finalVersionId?: string | null; artifactKind?: string; ruleIds?: string[]; changes?: number; skipped?: unknown[]; mode?: string | null; errorCode?: string | null; createdBy?: string | null }) {
  const id = r.id ?? newId();
  db().run(
    `INSERT INTO text_runs (id, meeting_id, owner_id, kind, stage, status, input_version_id, output_version_id, final_version_id, artifact_kind, rule_ids_json, changes, skipped_json, mode, error_code, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      r.meetingId,
      r.ownerId,
      r.kind,
      r.stage ?? null,
      r.status,
      r.inputVersionId,
      r.outputVersionId ?? null,
      r.finalVersionId ?? null,
      r.artifactKind ?? 'transcript',
      JSON.stringify(r.ruleIds ?? []),
      r.changes ?? 0,
      JSON.stringify((r.skipped ?? []).slice(0, 200)),
      r.mode ?? null,
      r.errorCode ?? null,
      r.createdBy ?? null,
      Date.now(),
    ],
  );
  return id;
}

function recordCorrections(runId: string, meetingId: string, rows: { segKey: string | null; location?: string | null; ruleId: string; before: string; after: string }[]) {
  const now = Date.now();
  for (const c of rows.slice(0, 5000)) {
    db().run('INSERT INTO text_corrections (id, run_id, meeting_id, seg_key, location, rule_id, before_text, after_text, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
      newId(),
      runId,
      meetingId,
      c.segKey,
      c.location ?? null,
      c.ruleId,
      c.before.slice(0, 500),
      c.after.slice(0, 500),
      now,
    ]);
  }
}

/** Apply the owner's before-AI rules to a transcript version → new 'replacement' version when anything changed. */
async function replaceTranscript(input: { meetingId: string; ownerId: string; actorId: string | null; fromVersionId: string; kind: 'post_transcription' | 'reprocess'; makeCurrent: boolean; expectCurrent?: boolean }) {
  const segs = getSegments(input.fromVersionId);
  const res = await applyOwnerRules(input.ownerId, 'before_ai', segs.map((s) => s.text));
  if (!res.changes.length) return { versionId: null as string | null, changes: 0, skipped: res.skipped, timedOut: res.timedOut, ruleIds: [] as string[] };
  const nextText = new Map<string, string>();
  segs.forEach((s, i) => {
    if (res.texts[i] !== s.text) nextText.set(s.id, res.texts[i]);
  });
  const v = deriveTranscriptVersion({
    meetingId: input.meetingId,
    actorId: input.actorId,
    fromVersionId: input.fromVersionId,
    origin: 'replacement',
    label: 'Word replacements applied',
    kind: 'replacement',
    derivation: { stage: 'before_ai', ruleIds: res.appliedRuleIds, changes: res.changes.length },
    transform: (s: Segment) => (nextText.has(s.id) ? { ...s, text: nextText.get(s.id)!, flags: { ...(s.flags ?? {}), edited: true } } : s),
    makeCurrent: input.makeCurrent,
    expectCurrent: input.expectCurrent,
    followPrimary: input.kind === 'reprocess',
  });
  const runId = insertRun({
    meetingId: input.meetingId,
    ownerId: input.ownerId,
    kind: 'replacement',
    stage: 'before_ai',
    status: 'completed',
    inputVersionId: input.fromVersionId,
    outputVersionId: v.id,
    finalVersionId: v.id,
    ruleIds: res.appliedRuleIds,
    changes: res.changes.length,
    skipped: res.skipped,
    createdBy: input.actorId,
  });
  recordCorrections(
    runId,
    input.meetingId,
    res.changes.map((c) => ({ segKey: segs[c.textIndex]?.segKey ?? null, ruleId: c.ruleId, before: c.before, after: c.after })),
  );
  return { versionId: v.id as string | null, changes: res.changes.length, skipped: res.skipped, timedOut: res.timedOut, ruleIds: res.appliedRuleIds };
}

export interface PostTranscriptionResult {
  finalVersionId: string;
  replacementVersionId: string | null;
  cleanupVersionId: string | null;
  changes: number;
  cleaned: number;
  errorCode: string | null;
  reused?: boolean;
}

/**
 * Job `text.post_transcription` ({ meetingId, transcriptVersionId }). Idempotent: a completed run
 * for the same input is reused. Never blocks the pipeline: on any failure the input version is
 * handed off unchanged and the failure is recorded for an honest UI state.
 */
export async function runPostTranscription(meetingId: string, transcriptVersionId: string): Promise<PostTranscriptionResult> {
  const done = db().get<RunRow>("SELECT * FROM text_runs WHERE input_version_id = ? AND kind = 'post_transcription' AND status = 'completed' ORDER BY created_at DESC LIMIT 1", [
    transcriptVersionId,
  ]);
  if (done?.final_version_id) {
    onTranscriptFinal(meetingId, done.final_version_id);
    return { finalVersionId: done.final_version_id, replacementVersionId: null, cleanupVersionId: null, changes: done.changes, cleaned: 0, errorCode: null, reused: true };
  }
  let finalVersionId = transcriptVersionId;
  let replacementVersionId: string | null = null;
  let cleanupVersionId: string | null = null;
  let changes = 0;
  let cleaned = 0;
  let errorCode: string | null = null;
  let skipped: unknown[] = [];
  const m = getMeeting(meetingId);
  try {
    const v = getVersion(transcriptVersionId);
    const art = findArtifact(meetingId, 'transcript');
    if (!m || !v || !art || v.artifact_id !== art.id) throw Object.assign(new Error('missing'), { code: 'transcript_missing' });
    // A superseded input (a newer version exists) still gets processed, but never becomes current.
    const makeCurrent = art.current_version_id === transcriptVersionId;
    const settings = getSettings(m.owner_id);
    if (settings.replacementsBeforeAi) {
      const r = await replaceTranscript({ meetingId, ownerId: m.owner_id, actorId: null, fromVersionId: transcriptVersionId, kind: 'post_transcription', makeCurrent });
      replacementVersionId = r.versionId;
      changes = r.changes;
      skipped = r.skipped;
      if (r.versionId) finalVersionId = r.versionId;
    }
    const prefs = meetingCleanupPrefs(meetingId, m.owner_id);
    if (prefs.mode !== 'verbatim') {
      const c = applyCleanup({ meetingId, ownerId: m.owner_id, actorId: null, mode: prefs.mode, tone: prefs.tone, fromVersionId: finalVersionId, makeCurrent });
      if (c.versionId) {
        cleanupVersionId = c.versionId;
        cleaned = c.changed;
        finalVersionId = c.versionId;
      }
    }
    try {
      countTermUsage(m.owner_id, getSegments(finalVersionId).map((s) => s.text));
    } catch (err) {
      log.errorOf('text.usage_count_failed', err, { meetingId });
    }
  } catch (err) {
    errorCode = (err as { code?: string }).code ?? 'post_transcription_failed';
    finalVersionId = transcriptVersionId;
    log.errorOf('text.post_transcription_failed', err, { meetingId, versionId: transcriptVersionId });
  } finally {
    if (m) {
      try {
        insertRun({
          meetingId,
          ownerId: m.owner_id,
          kind: 'post_transcription',
          stage: 'before_ai',
          status: errorCode ? 'failed' : 'completed',
          inputVersionId: transcriptVersionId,
          outputVersionId: replacementVersionId ?? cleanupVersionId,
          finalVersionId,
          changes,
          skipped,
          errorCode,
        });
      } catch (err) {
        log.errorOf('text.run_record_failed', err, { meetingId });
      }
    }
    // ALWAYS hand off to downstream processing, even when nothing changed or a stage failed.
    onTranscriptFinal(meetingId, finalVersionId);
  }
  return { finalVersionId, replacementVersionId, cleanupVersionId, changes, cleaned, errorCode };
}

/** Rules changed → re-apply before-AI rules to the current transcript; optionally regenerate notes (APP01-F031). */
export async function reprocessMeeting(meetingId: string, ownerId: string, opts: { regenerateNotes?: boolean } = {}) {
  getOwnedMeeting(meetingId, ownerId);
  const from = currentTranscriptVersionId(meetingId);
  if (!from) throw notFound('This meeting has no transcript yet');
  const r = await replaceTranscript({ meetingId, ownerId, actorId: ownerId, fromVersionId: from, kind: 'reprocess', makeCurrent: true, expectCurrent: true });
  const finalId = r.versionId ?? from;
  if (r.versionId || opts.regenerateNotes) onTranscriptFinal(meetingId, finalId, { generateNotes: !!opts.regenerateNotes });
  audit({ userId: ownerId, action: 'text.reprocess', targetKind: 'meeting', targetId: meetingId, data: { changes: r.changes, regenerate: !!opts.regenerateNotes } });
  return { versionId: r.versionId, changes: r.changes, timedOut: r.timedOut, skipped: r.skipped.length };
}

/** Undo a replacement / clean-up / after-AI run: a new version restoring the run's input (history kept). */
export function undoRun(meetingId: string, ownerId: string, runId: string) {
  getOwnedMeeting(meetingId, ownerId);
  const run = db().get<RunRow>('SELECT * FROM text_runs WHERE id = ? AND meeting_id = ?', [runId, meetingId]);
  if (!run || !run.output_version_id) throw notFound('Nothing to undo');
  if (run.status === 'undone') throw conflict('This change was already undone.');
  const kind = run.artifact_kind === 'notes' ? 'notes' : 'transcript';
  const cur = currentVersion(meetingId, kind);
  if (!cur || cur.version.id !== run.output_version_id) {
    throw conflict('The text changed after this step. Restore an earlier version from the Versions tab instead.');
  }
  let versionId: string;
  if (kind === 'notes') {
    versionId = restoreVersion(cur.artifact.id, run.input_version_id, ownerId).id;
    publish(ownerId, 'artifact.updated', { meetingId, artifactId: cur.artifact.id, kind: 'notes', versionId });
  } else {
    const input = getVersion(run.input_version_id);
    const content = versionContent<TranscriptContent>(input);
    versionId = deriveTranscriptVersion({
      meetingId,
      actorId: ownerId,
      fromVersionId: run.input_version_id,
      origin: 'restore',
      label: run.kind === 'cleanup' ? 'Clean-up undone' : 'Word replacements undone',
      kind: content?.kind ?? 'edit',
      derivation: content?.derivation,
      transform: (s) => s,
      followPrimary: false,
    }).id;
    const m = getMeeting(meetingId);
    if (m && (m.primary_transcript_version_id === run.output_version_id || m.primary_transcript_version_id === run.final_version_id)) {
      updateMeeting(meetingId, { primary_transcript_version_id: versionId });
    }
  }
  db().run("UPDATE text_runs SET status = 'undone' WHERE id = ?", [runId]);
  insertRun({ meetingId, ownerId, kind: 'undo', status: 'completed', inputVersionId: run.output_version_id, outputVersionId: versionId, finalVersionId: versionId, artifactKind: kind, createdBy: ownerId });
  audit({ userId: ownerId, action: 'text.undo', targetKind: 'meeting', targetId: meetingId, data: { runId, versionId } });
  return { versionId };
}

// ───────────── Optional after-AI stage (APP01-F031) ─────────────
function notesTexts(n: NotesContent): { texts: string[]; locations: string[] } {
  const texts: string[] = [n.summary ?? ''];
  const locations: string[] = ['summary'];
  n.sections.forEach((s, si) => {
    texts.push(s.markdown ?? '');
    locations.push(`section:${si}`);
    (s.items ?? []).forEach((it, ii) => {
      texts.push(it.text ?? '');
      locations.push(`item:${si}:${ii}`);
    });
  });
  return { texts, locations };
}

function rebuildNotes(n: NotesContent, texts: string[]): NotesContent {
  let k = 0;
  const summary = texts[k++];
  const sections = n.sections.map((s) => {
    const markdown = texts[k++];
    const items = s.items?.map((it) => ({ ...it, text: texts[k++] }));
    return { ...s, markdown, ...(items ? { items } : {}) };
  });
  return { ...n, summary, sections };
}

export async function previewAfterAi(meetingId: string, ownerId: string) {
  getOwnedMeeting(meetingId, ownerId);
  const cur = currentVersion(meetingId, 'notes');
  const content = versionContent<NotesContent>(cur?.version);
  if (!cur || !content) return { available: false as const, reason: 'no_notes' };
  const { texts, locations } = notesTexts(content);
  const res = await applyOwnerRules(ownerId, 'after_ai', texts);
  return {
    available: true as const,
    notesVersionId: cur.version.id,
    ruleCount: res.ruleCount,
    changes: res.changes.map((c) => ({ location: locations[c.textIndex], ruleId: c.ruleId, before: c.before, after: c.after })),
    skipped: res.skipped.length,
    timedOut: res.timedOut,
  };
}

export async function applyAfterAi(meetingId: string, ownerId: string, expectedNotesVersionId: string) {
  getOwnedMeeting(meetingId, ownerId);
  if (!getSettings(ownerId).replacementsAfterAi) throw conflict('The after-AI replacement stage is switched off in Dictionary settings.');
  const cur = currentVersion(meetingId, 'notes');
  const content = versionContent<NotesContent>(cur?.version);
  if (!cur || !content) throw notFound('This meeting has no notes yet');
  if (cur.version.id !== expectedNotesVersionId) throw conflict('The notes changed since the preview. Preview again before applying.');
  const { texts, locations } = notesTexts(content);
  const res = await applyOwnerRules(ownerId, 'after_ai', texts);
  if (!res.changes.length) return { versionId: null, changes: 0 };
  const v = createVersion<NotesContent>({
    artifactId: cur.artifact.id,
    origin: 'replacement',
    content: rebuildNotes(content, res.texts),
    createdBy: ownerId,
    engine: cur.version.engine,
    templateVersionId: cur.version.template_version_id,
    isDraft: true,
    label: 'Word replacements (after AI)',
    expectedCurrentVersionId: cur.version.id,
    sources: [{ kind: 'artifact_version', id: cur.version.id }],
  });
  const runId = insertRun({
    meetingId,
    ownerId,
    kind: 'after_ai',
    stage: 'after_ai',
    status: 'completed',
    inputVersionId: cur.version.id,
    outputVersionId: v.id,
    finalVersionId: v.id,
    artifactKind: 'notes',
    ruleIds: res.appliedRuleIds,
    changes: res.changes.length,
    skipped: res.skipped,
    createdBy: ownerId,
  });
  recordCorrections(runId, meetingId, res.changes.map((c) => ({ segKey: null, location: locations[c.textIndex], ruleId: c.ruleId, before: c.before, after: c.after })));
  publish(ownerId, 'artifact.updated', { meetingId, artifactId: cur.artifact.id, kind: 'notes', versionId: v.id });
  return { versionId: v.id, changes: res.changes.length, runId };
}

// ───────────── History (correction history, APP01-F031) ─────────────
export function listRuns(meetingId: string, ownerId: string) {
  getOwnedMeeting(meetingId, ownerId);
  const runs = db().all<RunRow>("SELECT * FROM text_runs WHERE meeting_id = ? AND kind != 'post_transcription' ORDER BY created_at DESC LIMIT 50", [meetingId]);
  const post = db().get<RunRow>("SELECT * FROM text_runs WHERE meeting_id = ? AND kind = 'post_transcription' ORDER BY created_at DESC LIMIT 1", [meetingId]);
  const cur = currentTranscriptVersionId(meetingId);
  const curNotes = currentVersion(meetingId, 'notes')?.version.id ?? null;
  return {
    lastPipeline: post ? { status: post.status, errorCode: post.error_code, changes: post.changes, at: post.created_at } : null,
    runs: runs.map((r) => ({
      id: r.id,
      kind: r.kind,
      stage: r.stage,
      status: r.status,
      mode: r.mode,
      changes: r.changes,
      artifactKind: r.artifact_kind,
      skipped: (JSON.parse(r.skipped_json) as unknown[]).length,
      at: r.created_at,
      canUndo: r.status === 'completed' && r.kind !== 'undo' && !!r.output_version_id && r.output_version_id === (r.artifact_kind === 'notes' ? curNotes : cur),
    })),
  };
}

export function runCorrections(meetingId: string, ownerId: string, runId: string) {
  getOwnedMeeting(meetingId, ownerId);
  return db().all<{ id: string; seg_key: string | null; location: string | null; rule_id: string | null; before_text: string; after_text: string }>(
    'SELECT id, seg_key, location, rule_id, before_text, after_text FROM text_corrections WHERE run_id = ? AND meeting_id = ? ORDER BY created_at LIMIT 1000',
    [runId, meetingId],
  );
}
