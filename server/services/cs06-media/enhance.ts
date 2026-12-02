import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { db } from '@/server/db';
import { newId } from '@/server/lib/ids';
import { publish } from '@/server/lib/events';
import { canTransition, recordTransition } from '@/server/services/cs02-core/state-registry';
import { createVersion, ensureArtifact } from '@/server/services/cs02-core/versioning';
import { absolutePath, assetDir, getAsset, listAssets, type MediaAssetRow } from '@/server/services/cs03-storage/media-store';
import { CANONICAL } from './config';
import { filterToWav, measureLevels, type LevelStats } from './ffmpeg';
import { canonicalAssetFor, ensurePeaks, registerMediaAsset } from './assets';
import { readWavInfo } from './wav';

/**
 * Audio Enhancement and Speech Fidelity — Part A (APP09-F001).
 * - Audio Health Assessment from ffmpeg astats / ebur128 / silencedetect; may conclude no enhancement is needed.
 * - Conservative chains only: highpass, spectral denoise (afftdn, noise tracking on), optional RNNoise (arnndn)
 *   when a model file is installed, gentle levelling (dynaudnorm) and loudness normalisation (loudnorm).
 *   No gates, no silence removal, no voice isolation — quiet participants are never treated as noise.
 * - The original is always kept; the enhanced file is a new 'enhanced' asset with parent lineage and a label.
 * - Smart transcription-source choice: cleaner sound is not always a better transcript, so the original
 *   stays the transcription source unless the original's health is poor.
 * Focused Listening is a playback-only mode applied in the browser (components/audio).
 */
export const ENHANCEMENT_MODES = ['automatic', 'gentle', 'balanced', 'strong', 'meeting_conversation'] as const;
/** On-demand Audio Health Assessment job (recordings that did not come through import). */
export const ASSESS_JOB = 'media.assess';
export type EnhancementMode = (typeof ENHANCEMENT_MODES)[number];
export type ResolvedMode = Exclude<EnhancementMode, 'automatic'> | 'none';

export const MODE_INFO: Record<EnhancementMode | 'focused_listening', { name: string; description: string }> = {
  automatic: { name: 'Automatic', description: 'Chooses the lightest treatment the health check calls for — or none at all.' },
  gentle: { name: 'Gentle', description: 'Light hum and hiss reduction with level evening. Safest for speech.' },
  balanced: { name: 'Balanced', description: 'Moderate background-noise reduction for typical offices and cafés.' },
  strong: { name: 'Strong', description: 'Heavier noise reduction for loud rooms. Can soften consonants — compare before using.' },
  meeting_conversation: { name: 'Meeting Conversation', description: 'Keeps every speaker and lifts quieter, distant voices to an even level.' },
  focused_listening: { name: 'Focused Listening', description: 'Playback only: clearer voice band while you listen. Nothing is saved.' },
};

export interface Finding {
  code: 'noise' | 'quiet' | 'loud' | 'clipping' | 'uneven_levels' | 'little_speech' | 'hum';
  severity: 'fair' | 'poor';
  message: string;
}

export interface HealthMetrics extends LevelStats {
  durationMs: number;
  speechRatio: number;
  snrDb: number | null;
  clippedRatio: number;
}

export interface Assessment {
  id: string;
  assetId: string;
  verdict: 'good' | 'fair' | 'poor';
  metrics: HealthMetrics;
  findings: Finding[];
  recommendation: { mode: ResolvedMode; transcriptionSource: 'original' | 'enhanced'; reason: string };
  createdAt: number;
}

/** Turn measurements into plain-language findings + verdict. Pure — exported for tests. */
export function judgeHealth(metrics: HealthMetrics): Pick<Assessment, 'verdict' | 'findings' | 'recommendation'> {
  const findings: Finding[] = [];
  const { snrDb, integratedLufs, clippedRatio, loudnessRangeLu, speechRatio } = metrics;
  if (snrDb !== null && snrDb < 15) findings.push({ code: 'noise', severity: 'poor', message: 'Background noise is close to the level of the voices.' });
  else if (snrDb !== null && snrDb < 25) findings.push({ code: 'noise', severity: 'fair', message: 'Some background noise is audible under the voices.' });
  if (integratedLufs !== null && integratedLufs < -42) findings.push({ code: 'quiet', severity: 'poor', message: 'The recording is very quiet.' });
  else if (integratedLufs !== null && integratedLufs < -32) findings.push({ code: 'quiet', severity: 'fair', message: 'The recording is on the quiet side.' });
  if (integratedLufs !== null && integratedLufs > -9) findings.push({ code: 'loud', severity: 'fair', message: 'The recording is very loud.' });
  if (clippedRatio > 0.001) findings.push({ code: 'clipping', severity: 'poor', message: 'Parts of the audio are distorted (clipping). This cannot be fully repaired.' });
  else if (clippedRatio > 0.0001) findings.push({ code: 'clipping', severity: 'fair', message: 'A few moments are distorted (clipping).' });
  if (loudnessRangeLu !== null && loudnessRangeLu > 18) findings.push({ code: 'uneven_levels', severity: 'fair', message: 'Some voices are much quieter than others.' });
  if (speechRatio < 0.05 && metrics.durationMs > 10_000) findings.push({ code: 'little_speech', severity: 'fair', message: 'Very little sound was detected — check that the right microphone was used.' });

  const verdict: Assessment['verdict'] = findings.some((f) => f.severity === 'poor') ? 'poor' : findings.length ? 'fair' : 'good';
  const noise = findings.find((f) => f.code === 'noise');
  const uneven = findings.some((f) => f.code === 'uneven_levels' || f.code === 'quiet');
  let mode: ResolvedMode = 'none';
  let reason = 'The audio already sounds clear. No enhanced version is needed.';
  if (noise?.severity === 'poor') {
    mode = 'balanced';
    reason = 'Noticeable background noise: balanced noise reduction keeps speech natural.';
  } else if (uneven) {
    mode = 'meeting_conversation';
    reason = 'Uneven or quiet voices: levelling lifts quieter speakers without removing anyone.';
  } else if (noise) {
    mode = 'gentle';
    reason = 'Mild background noise: a gentle clean-up is enough.';
  } else if (verdict !== 'good') {
    mode = 'gentle';
    reason = 'Light treatment may help; compare before and after.';
  }
  return { verdict, findings, recommendation: { mode, transcriptionSource: verdict === 'poor' ? 'enhanced' : 'original', reason } };
}

export function metricsFrom(levels: LevelStats, silences: { startMs: number; endMs: number }[], durationMs: number): HealthMetrics {
  const silent = silences.reduce((a, s) => a + Math.max(0, Math.min(durationMs, s.endMs) - s.startMs), 0);
  const speechRatio = durationMs > 0 ? Math.max(0, Math.min(1, 1 - silent / durationMs)) : 0;
  const floor = levels.noiseFloorDb !== null && levels.noiseFloorDb > -119 ? levels.noiseFloorDb : null;
  const snrDb = levels.rmsDb !== null && floor !== null ? Math.round((levels.rmsDb - floor) * 10) / 10 : null;
  const nearFullScale = levels.peakDb !== null && levels.peakDb > -0.3;
  const clippedRatio = nearFullScale && levels.peakCount && levels.samples ? levels.peakCount / levels.samples : 0;
  return { ...levels, durationMs, speechRatio: Math.round(speechRatio * 1000) / 1000, snrDb, clippedRatio };
}

interface AssessmentRow {
  id: string;
  meeting_id: string;
  asset_id: string;
  metrics_json: string;
  verdict: Assessment['verdict'];
  findings_json: string;
  recommendation_json: string;
  created_at: number;
}

function toAssessment(r: AssessmentRow): Assessment {
  return {
    id: r.id,
    assetId: r.asset_id,
    verdict: r.verdict,
    metrics: JSON.parse(r.metrics_json),
    findings: JSON.parse(r.findings_json),
    recommendation: JSON.parse(r.recommendation_json),
    createdAt: r.created_at,
  };
}

export function latestAssessment(assetId: string): Assessment | null {
  const r = db().get<AssessmentRow>('SELECT * FROM audio_assessments WHERE asset_id = ? ORDER BY created_at DESC LIMIT 1', [assetId]);
  return r ? toAssessment(r) : null;
}

/** Audio Health Assessment for one asset (cached per asset). */
export async function assessAsset(asset: MediaAssetRow, signal?: AbortSignal, opts: { force?: boolean } = {}): Promise<Assessment> {
  if (!opts.force) {
    const prev = latestAssessment(asset.id);
    if (prev) return prev;
  }
  const abs = absolutePath(asset.path);
  const durationMs = asset.duration_ms ?? readWavInfo(abs).durationMs;
  const { levels, silences } = await measureLevels(abs, signal);
  const metrics = metricsFrom(levels, silences, durationMs);
  const j = judgeHealth(metrics);
  const id = newId();
  db().run(
    `INSERT INTO audio_assessments (id, meeting_id, asset_id, metrics_json, verdict, findings_json, recommendation_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, asset.meeting_id, asset.id, JSON.stringify(metrics), j.verdict, JSON.stringify(j.findings), JSON.stringify(j.recommendation), Date.now()],
  );
  return latestAssessment(asset.id)!;
}

// ───────────────────────── Per-meeting state + source choice ─────────────────────────
export interface MediaPrefs {
  enhancementState: string;
  transcriptionSource: 'auto' | 'original' | 'enhanced';
}

export function getMediaPrefs(meetingId: string): MediaPrefs {
  const r = db().get<{ enhancement_state: string; transcription_source: MediaPrefs['transcriptionSource'] }>('SELECT * FROM meeting_media_prefs WHERE meeting_id = ?', [meetingId]);
  return { enhancementState: r?.enhancement_state ?? 'not_assessed', transcriptionSource: r?.transcription_source ?? 'auto' };
}

function ensurePrefsRow(meetingId: string) {
  db().run(`INSERT OR IGNORE INTO meeting_media_prefs (meeting_id, enhancement_state, transcription_source, updated_at) VALUES (?, 'not_assessed', 'auto', ?)`, [meetingId, Date.now()]);
}

/** Move the enhancement machine (X-05). Out-of-order requests are ignored rather than corrupting state. */
export function setEnhancementState(meetingId: string, to: string, actor: string | null, reason?: string) {
  ensurePrefsRow(meetingId);
  const from = getMediaPrefs(meetingId).enhancementState;
  if (from === to) return;
  if (!canTransition('enhancement', from, to)) {
    // Walk through the intermediate state when needed (e.g. not_assessed → assessing → assessed).
    if (from === 'not_assessed' && canTransition('enhancement', 'assessing', to)) {
      recordTransition('enhancement', meetingId, from, 'assessing', actor, reason);
      recordTransition('enhancement', meetingId, 'assessing', to, actor, reason);
    } else return;
  } else {
    recordTransition('enhancement', meetingId, from, to, actor, reason);
  }
  db().run('UPDATE meeting_media_prefs SET enhancement_state = ?, updated_at = ? WHERE meeting_id = ?', [to, Date.now(), meetingId]);
}

export function setTranscriptionSource(meetingId: string, source: MediaPrefs['transcriptionSource']) {
  ensurePrefsRow(meetingId);
  db().run('UPDATE meeting_media_prefs SET transcription_source = ?, updated_at = ? WHERE meeting_id = ?', [source, Date.now(), meetingId]);
}

export function latestEnhancedFor(meetingId: string, canonicalAssetId: string): MediaAssetRow | undefined {
  return db().get<MediaAssetRow>("SELECT * FROM media_assets WHERE meeting_id = ? AND role = 'enhanced' AND parent_asset_id = ? ORDER BY created_at DESC LIMIT 1", [
    meetingId,
    canonicalAssetId,
  ]);
}

/**
 * Which audio feeds transcription for a channel (APP09-F001 smart source choice).
 * auto → original unless its health is poor and an enhanced version exists.
 */
export function chooseTranscriptionAsset(meetingId: string, canonical: MediaAssetRow): { asset: MediaAssetRow; reason: string } {
  const pref = getMediaPrefs(meetingId).transcriptionSource;
  const enhanced = latestEnhancedFor(meetingId, canonical.id);
  if (pref === 'original' || !enhanced) return { asset: canonical, reason: pref === 'original' ? 'You chose the original audio.' : 'Original audio (no enhanced version).' };
  if (pref === 'enhanced') return { asset: enhanced, reason: 'You chose the enhanced audio.' };
  const health = latestAssessment(canonical.id);
  if (health?.verdict === 'poor') return { asset: enhanced, reason: 'Original audio health is poor, so the enhanced version is used.' };
  return { asset: canonical, reason: 'Original audio — cleaner sound does not always mean a better transcript.' };
}

// ───────────────────────── Chains ─────────────────────────
export function rnnoiseModelPath(): string | null {
  const candidates = [process.env.NUDGE_RNNOISE_MODEL, path.join(process.cwd(), 'server', 'assets', 'rnnoise', 'model.rnnn')].filter(Boolean) as string[];
  return candidates.find((p) => {
    try {
      return fs.statSync(p).isFile();
    } catch {
      return false;
    }
  }) ?? null;
}

/** ffmpeg filter-graph path escaping (Windows drive colons and backslashes). */
function filterPath(p: string) {
  return p.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
}

export interface Chain {
  mode: ResolvedMode;
  filter: string;
  steps: { name: string; why: string }[];
  notes: string[];
}

/** Conservative chains. Pure (aside from the RNNoise model lookup) — exported for tests. */
export function buildChain(mode: Exclude<ResolvedMode, 'none'>, rnnoise: string | null = rnnoiseModelPath()): Chain {
  const steps: Chain['steps'] = [];
  const parts: string[] = [];
  const notes: string[] = [];
  const add = (f: string, name: string, why: string) => {
    parts.push(f);
    steps.push({ name, why });
  };
  const hp = mode === 'strong' ? 90 : 70;
  add(`highpass=f=${hp}`, 'Rumble filter', `Removes low hum and handling noise below ${hp} Hz; voices sit higher.`);
  if (mode === 'strong') {
    if (rnnoise) add(`arnndn=m='${filterPath(rnnoise)}':mix=0.8`, 'Speech-trained noise reduction', 'RNNoise model, mixed with the original to protect speech detail.');
    else notes.push('The speech-trained noise model (RNNoise) is not installed on this server, so it was skipped. Spectral noise reduction was used instead.');
  }
  const nr = { gentle: 6, balanced: 12, strong: 18, meeting_conversation: 8 }[mode];
  add(`afftdn=nr=${nr}:nf=-50:tn=1`, 'Background noise reduction', `Spectral reduction of steady noise by up to ${nr} dB, adapting as the noise changes.`);
  if (mode === 'meeting_conversation' || mode === 'balanced') {
    add('dynaudnorm=f=300:g=15:p=0.9:m=6', 'Voice levelling', 'Evens out near and far voices slowly, so quiet speakers are lifted, never cut.');
  }
  add('loudnorm=I=-19:TP=-2:LRA=11', 'Loudness normalisation', 'Brings overall loudness to a comfortable listening level (EBU R128).');
  notes.push('No gating or silence removal is applied, so quieter participants are never treated as noise.');
  return { mode, filter: parts.join(','), steps, notes };
}

// ───────────────────────── Runs ─────────────────────────
export interface EnhancementRow {
  id: string;
  meeting_id: string;
  owner_id: string;
  source_asset_id: string;
  mode: EnhancementMode;
  resolved_mode: ResolvedMode | null;
  state: string;
  result_asset_id: string | null;
  chain_json: string | null;
  report_json: string | null;
  job_id: string | null;
  error_code: string | null;
  created_at: number;
  updated_at: number;
}

export function listEnhancements(meetingId: string) {
  return db().all<EnhancementRow>('SELECT * FROM audio_enhancements WHERE meeting_id = ? ORDER BY created_at DESC', [meetingId]);
}

export function createEnhancementRuns(meetingId: string, ownerId: string, mode: EnhancementMode, channelIds: (string | null)[]) {
  const ids: string[] = [];
  const now = Date.now();
  for (const ch of channelIds) {
    const canonical = canonicalAssetFor(meetingId, ch);
    if (!canonical) continue;
    const id = newId();
    db().run(
      `INSERT INTO audio_enhancements (id, meeting_id, owner_id, source_asset_id, mode, state, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'enhancing', ?, ?)`,
      [id, meetingId, ownerId, canonical.id, mode, now, now],
    );
    ids.push(id);
  }
  return ids;
}

export interface EnhancementReport {
  mode: EnhancementMode;
  resolvedMode: ResolvedMode;
  before: Assessment;
  after: Assessment | null;
  chain: Chain | null;
  notes: string[];
  sourceAssetId: string;
  enhancedAssetId: string | null;
}

/** Run one enhancement (idempotent: a finished run returns its report). */
export async function runEnhancement(id: string, opts: { signal?: AbortSignal; onProgress?: (p: number) => void } = {}): Promise<EnhancementReport> {
  const row = db().get<EnhancementRow>('SELECT * FROM audio_enhancements WHERE id = ?', [id]);
  if (!row) throw new Error('enhancement_not_found');
  if (row.report_json && (row.state === 'enhanced' || row.state === 'skipped')) return JSON.parse(row.report_json) as EnhancementReport;
  const source = getAsset(row.source_asset_id);
  if (!source) throw new Error('source_missing');
  const before = await assessAsset(source, opts.signal);
  opts.onProgress?.(0.15);
  const resolved: ResolvedMode = row.mode === 'automatic' ? before.recommendation.mode : row.mode;
  if (resolved === 'none') {
    const report: EnhancementReport = { mode: row.mode, resolvedMode: 'none', before, after: null, chain: null, notes: [before.recommendation.reason, 'The original audio is kept as it is.'], sourceAssetId: source.id, enhancedAssetId: null };
    db().run(`UPDATE audio_enhancements SET state = 'skipped', resolved_mode = 'none', report_json = ?, updated_at = ? WHERE id = ?`, [JSON.stringify(report), Date.now(), id]);
    return report;
  }
  const chain = buildChain(resolved);
  const out = path.join(assetDir(source.owner_id, source.meeting_id), `${id}-enhanced.wav`);
  await filterToWav(absolutePath(source.path), out, chain.filter, {
    signal: opts.signal,
    onProgressMs: (ms) => opts.onProgress?.(0.15 + 0.6 * Math.min(1, ms / Math.max(1, source.duration_ms ?? 1))),
  });
  const info = readWavInfo(out);
  const existing = db().get<MediaAssetRow>('SELECT * FROM media_assets WHERE path LIKE ? LIMIT 1', [`%${id}-enhanced.wav`]);
  const enhanced =
    existing ??
    (await registerMediaAsset({
      ownerId: source.owner_id,
      meetingId: source.meeting_id,
      role: 'enhanced',
      mime: CANONICAL.mime,
      absPath: out,
      channelId: source.channel_id,
      durationMs: info.durationMs,
      sampleRate: info.sampleRate,
      channelsCount: info.channels,
      parentAssetId: source.id,
      label: `Enhanced · ${MODE_INFO[resolved].name}`,
      data: { enhancementId: id, mode: row.mode, resolvedMode: resolved, filter: chain.filter },
    }));
  try {
    ensurePeaks(enhanced);
  } catch {
    /* waveform is optional */
  }
  opts.onProgress?.(0.85);
  const after = await assessAsset(enhanced, opts.signal);
  const report: EnhancementReport = { mode: row.mode, resolvedMode: resolved, before, after, chain, notes: chain.notes, sourceAssetId: source.id, enhancedAssetId: enhanced.id };
  // Audio Quality Report as a versioned artifact with lineage to both audio files (X-09, X-13).
  if (source.meeting_id) {
    const art = ensureArtifact({ meetingId: source.meeting_id, ownerId: source.owner_id, kind: 'audio_report', title: 'Audio Quality Report' });
    createVersion({
      artifactId: art.id,
      origin: 'generate',
      content: report,
      createdBy: source.owner_id,
      engine: 'ffmpeg',
      label: MODE_INFO[resolved].name,
      sources: [
        { kind: 'media_asset', id: source.id },
        { kind: 'media_asset', id: enhanced.id },
      ],
    });
  }
  db().run(`UPDATE audio_enhancements SET state = 'enhanced', resolved_mode = ?, result_asset_id = ?, chain_json = ?, report_json = ?, updated_at = ? WHERE id = ?`, [
    resolved,
    enhanced.id,
    JSON.stringify(chain),
    JSON.stringify(report),
    Date.now(),
    id,
  ]);
  return report;
}

export function enhancementView(meetingId: string) {
  const prefs = getMediaPrefs(meetingId);
  const canon = listAssets(meetingId, ['canonical']);
  return {
    state: prefs.enhancementState,
    transcriptionSource: prefs.transcriptionSource,
    rnnoiseAvailable: !!rnnoiseModelPath(),
    modes: MODE_INFO,
    assessments: canon.map((a) => ({ assetId: a.id, channelId: a.channel_id, assessment: latestAssessment(a.id) })),
    runs: listEnhancements(meetingId).map((r) => ({
      id: r.id,
      sourceAssetId: r.source_asset_id,
      mode: r.mode,
      resolvedMode: r.resolved_mode,
      state: r.state,
      resultAssetId: r.result_asset_id,
      errorCode: r.error_code,
      report: r.report_json ? (JSON.parse(r.report_json) as EnhancementReport) : null,
      createdAt: r.created_at,
    })),
    sources: canon.map((a) => {
      const c = chooseTranscriptionAsset(meetingId, a);
      return { channelId: a.channel_id, canonicalAssetId: a.id, assetId: c.asset.id, role: c.asset.role, reason: c.reason };
    }),
  };
}

export function notifyMedia(ownerId: string, meetingId: string) {
  publish(ownerId, 'meeting.updated', { meetingId, fields: ['media'] });
}
