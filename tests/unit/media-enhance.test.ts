import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { db } from '@/server/db';
import { absolutePath, getAsset, listAssets } from '@/server/services/cs03-storage/media-store';
import { currentVersion } from '@/server/services/cs02-core/versioning';
import {
  assessAsset,
  buildChain,
  chooseTranscriptionAsset,
  createEnhancementRuns,
  judgeHealth,
  metricsFrom,
  runEnhancement,
  setTranscriptionSource,
  type HealthMetrics,
} from '@/server/services/cs06-media/enhance';
import { makeMeeting, makeUser } from '../helpers/factories';
import { addCanonicalChannel } from './media-helpers';

const owner = makeUser();
const sha = (p: string) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

const base: HealthMetrics = {
  integratedLufs: -20,
  loudnessRangeLu: 6,
  truePeakDb: -3,
  rmsDb: -22,
  peakDb: -3,
  noiseFloorDb: -70,
  flatFactor: 0,
  peakCount: 2,
  samples: 160_000,
  durationMs: 10_000,
  speechRatio: 0.8,
  snrDb: 48,
  clippedRatio: 0,
};

describe('[APP09-F001] Audio Health Assessment', () => {
  it('may conclude that no enhancement is needed; the original stays the transcription source', () => {
    const j = judgeHealth(base);
    expect(j.verdict).toBe('good');
    expect(j.recommendation).toMatchObject({ mode: 'none', transcriptionSource: 'original' });
  });

  it('recommends conservative treatment in plain words (noise → balanced, uneven voices → meeting conversation)', () => {
    const noisy = judgeHealth({ ...base, snrDb: 10 });
    expect(noisy.verdict).toBe('poor');
    expect(noisy.findings[0].message).toMatch(/Background noise/);
    expect(noisy.recommendation).toMatchObject({ mode: 'balanced', transcriptionSource: 'enhanced' });
    const uneven = judgeHealth({ ...base, loudnessRangeLu: 22 });
    expect(uneven.recommendation.mode).toBe('meeting_conversation');
    expect(uneven.recommendation.transcriptionSource).toBe('original');
    const clipped = judgeHealth({ ...base, clippedRatio: 0.01 });
    expect(clipped.findings.find((f) => f.code === 'clipping')?.message).toMatch(/cannot be fully repaired/);
  });

  it('derives SNR, speech ratio and clipping from ffmpeg measurements', () => {
    const m = metricsFrom({ ...base, rmsDb: -20, noiseFloorDb: -50, peakDb: -0.1, peakCount: 500, samples: 100_000 }, [{ startMs: 0, endMs: 2500 }], 10_000);
    expect(m.snrDb).toBe(30);
    expect(m.speechRatio).toBe(0.75);
    expect(m.clippedRatio).toBeCloseTo(0.005);
  });
});

describe('[APP09-F001] conservative enhancement chains — participants are never treated as noise', () => {
  it('uses highpass + spectral denoise + loudnorm, skips RNNoise when no model file exists and says so, and never gates', () => {
    const strong = buildChain('strong', null);
    expect(strong.filter).toMatch(/^highpass=f=90,afftdn=nr=18/);
    expect(strong.filter).toContain('loudnorm=');
    expect(strong.filter).not.toContain('arnndn');
    expect(strong.notes.join(' ')).toMatch(/RNNoise\) is not installed/);
    const withModel = buildChain('strong', 'C:\\models\\rnnoise.rnnn');
    expect(withModel.filter).toContain("arnndn=m='C\\:/models/rnnoise.rnnn'");
    for (const mode of ['gentle', 'balanced', 'strong', 'meeting_conversation'] as const) {
      const c = buildChain(mode, null);
      expect(c.filter).not.toMatch(/agate|silenceremove|compand/);
      expect(c.steps.every((s) => s.why.length > 10)).toBe(true);
    }
    expect(buildChain('meeting_conversation', null).filter).toContain('dynaudnorm');
  });
});

describe('[APP09-F001][APP01-F025] enhancement keeps the original and labels the enhanced version', () => {
  it('creates an enhanced asset with parent lineage, an Audio Quality Report version, and leaves the original byte-identical', { timeout: 90_000 }, async () => {
    const m = makeMeeting(owner.id);
    const { asset: canonical } = addCanonicalChannel(owner.id, m.id, [{ noise: 1, amp: 0.05 }, { tone: 220, sec: 3, amp: 0.3 }, { noise: 1, amp: 0.05 }]);
    const before = sha(absolutePath(canonical.path));
    const assessed = await assessAsset(canonical);
    expect(['good', 'fair', 'poor']).toContain(assessed.verdict);
    expect(assessed.metrics.durationMs).toBe(5000);

    const [id] = createEnhancementRuns(m.id, owner.id, 'balanced', [canonical.channel_id]);
    const report = await runEnhancement(id);
    expect(report.resolvedMode).toBe('balanced');
    const enhanced = getAsset(report.enhancedAssetId!)!;
    expect(enhanced).toMatchObject({ role: 'enhanced', parent_asset_id: canonical.id, label: 'Enhanced · Balanced', channel_id: canonical.channel_id, sample_rate: 16_000 });
    expect(sha(absolutePath(canonical.path))).toBe(before);
    expect(listAssets(m.id, ['canonical'])).toHaveLength(1);
    expect(report.after?.assetId).toBe(enhanced.id);
    const edge = db().get<{ relation: string }>("SELECT relation FROM lineage_edges WHERE from_id = ? AND to_id = ? AND from_kind = 'media_asset'", [canonical.id, enhanced.id]);
    expect(edge?.relation).toBe('derived_from');
    expect(currentVersion(m.id, 'audio_report')?.version.label).toBe('Balanced');

    // Idempotent: running the same enhancement again returns the stored report, no second file.
    await runEnhancement(id);
    expect(listAssets(m.id, ['enhanced'])).toHaveLength(1);

    // Smart transcription-source choice: original unless health is poor, or the user decides.
    db().run("UPDATE audio_assessments SET verdict = 'good' WHERE asset_id = ?", [canonical.id]);
    expect(chooseTranscriptionAsset(m.id, canonical).asset.id).toBe(canonical.id);
    db().run("UPDATE audio_assessments SET verdict = 'poor' WHERE asset_id = ?", [canonical.id]);
    expect(chooseTranscriptionAsset(m.id, canonical).asset.id).toBe(enhanced.id);
    setTranscriptionSource(m.id, 'original');
    expect(chooseTranscriptionAsset(m.id, canonical).asset.id).toBe(canonical.id);
  });

  it('Automatic mode skips enhancement when the audio is already clear (no file created)', { timeout: 60_000 }, async () => {
    const m = makeMeeting(owner.id);
    const { asset } = addCanonicalChannel(owner.id, m.id, [{ tone: 300, sec: 2, amp: 0.3 }]);
    await assessAsset(asset);
    db().run("UPDATE audio_assessments SET recommendation_json = ? WHERE asset_id = ?", [JSON.stringify({ mode: 'none', transcriptionSource: 'original', reason: 'clear' }), asset.id]);
    const [id] = createEnhancementRuns(m.id, owner.id, 'automatic', [asset.channel_id]);
    const report = await runEnhancement(id);
    expect(report).toMatchObject({ resolvedMode: 'none', enhancedAssetId: null });
    expect(listAssets(m.id, ['enhanced'])).toHaveLength(0);
  });
});
