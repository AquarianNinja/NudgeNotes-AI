'use client';

import * as React from 'react';
import { Activity, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button, Pill } from '@/components/ui';
import type { Assessment } from './types';

/**
 * Audio Health Assessment card (APP09-F001 Part A). Metrics are described in plain words; the verdict
 * may well be "no enhancement needed".
 */
type Metrics = Assessment['metrics'];

export const VERDICT: Record<Assessment['verdict'], { label: string; tone: 'success' | 'warning' | 'danger'; text: string }> = {
  good: { label: 'Good', tone: 'success', text: 'Clear audio. Enhancement is unlikely to help.' },
  fair: { label: 'Fair', tone: 'warning', text: 'Usable audio with a few issues a light clean-up may help.' },
  poor: { label: 'Poor', tone: 'danger', text: 'Hard-to-hear audio. An enhanced version may help listening and transcription.' },
};

const round = (n: number, d = 0) => Math.round(n * 10 ** d) / 10 ** d;

export function describeMetrics(m: Metrics): { label: string; value: string; note: string }[] {
  const rows: { label: string; value: string; note: string }[] = [];
  if (m.integratedLufs !== null) {
    const l = m.integratedLufs;
    rows.push({ label: 'Loudness', value: `${round(l)} LUFS`, note: l < -32 ? 'Quiet' : l > -9 ? 'Very loud' : 'Comfortable' });
  } else rows.push({ label: 'Loudness', value: '—', note: 'Not measurable' });
  if (m.snrDb !== null) {
    const s = m.snrDb;
    rows.push({ label: 'Voices above background', value: `${round(s)} dB`, note: s >= 25 ? 'Clear' : s >= 15 ? 'Some background noise' : 'Noisy' });
  } else rows.push({ label: 'Voices above background', value: '—', note: 'Not measurable (silent stretches are digital silence)' });
  rows.push({ label: 'Sound present', value: `${Math.round(m.speechRatio * 100)}%`, note: m.speechRatio < 0.05 ? 'Very little sound' : 'Of the recording has sound' });
  const clip = m.clippedRatio;
  rows.push({ label: 'Distortion (clipping)', value: clip > 0.001 ? 'Frequent' : clip > 0.0001 ? 'A few moments' : 'None found', note: clip > 0.0001 ? 'Cannot be fully repaired' : '' });
  if (m.loudnessRangeLu !== null) rows.push({ label: 'Level differences', value: `${round(m.loudnessRangeLu, 1)} LU`, note: m.loudnessRangeLu > 18 ? 'Some voices much quieter' : 'Even' });
  return rows;
}

export function HealthCard({
  channelLabel,
  assessment,
  onAssess,
  assessing,
  canAssess,
}: {
  channelLabel: string;
  assessment: Assessment | null;
  onAssess: () => void;
  assessing: boolean;
  canAssess: boolean;
}) {
  if (!assessment) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-divider-strong p-4">
        <div className="flex items-center gap-2 text-[14px] font-medium text-fg">
          <Activity className="size-4 text-fg-2" aria-hidden /> {channelLabel}
        </div>
        <p className="text-[13px] text-fg-2">Not checked yet. The health check measures loudness, background noise and distortion. It runs on this server and uses no credits.</p>
        <div>
          <Button size="sm" onClick={onAssess} loading={assessing} disabled={!canAssess}>
            Check audio health
          </Button>
        </div>
      </div>
    );
  }
  const v = VERDICT[assessment.verdict];
  const Icon = assessment.verdict === 'good' ? CheckCircle2 : AlertTriangle;
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-divider bg-surface-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[14px] font-medium text-fg">
          <Icon className="size-4 text-fg-2" aria-hidden /> {channelLabel}
        </div>
        <Pill tone={v.tone}>Health: {v.label}</Pill>
      </div>
      <p className="text-[13px] text-fg-2">{v.text}</p>
      {assessment.findings.length > 0 && (
        <ul className="flex list-disc flex-col gap-1 pl-5 text-[13px] text-fg">
          {assessment.findings.map((f) => (
            <li key={f.code}>{f.message}</li>
          ))}
        </ul>
      )}
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
        {describeMetrics(assessment.metrics).map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-3 border-b border-divider pb-1.5">
            <dt className="text-[12.5px] text-fg-2">{r.label}</dt>
            <dd className="text-right text-[13px] text-fg">
              <span className="font-medium tabular-nums">{r.value}</span>
              {r.note && <span className="ml-1.5 text-fg-2">· {r.note}</span>}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-[12.5px] text-fg-2">
        <span className="font-medium text-fg">Recommendation:</span> {assessment.recommendation.reason}
      </p>
    </div>
  );
}
