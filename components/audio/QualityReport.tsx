'use client';

import * as React from 'react';
import { FileBarChart2, Info } from 'lucide-react';
import { Pill } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { describeMetrics, VERDICT } from './HealthCard';
import { FALLBACK_MODE_INFO, type EnhancementReport } from './types';

/**
 * Audio Quality Report (APP09-F001): before/after health, the exact conservative chain applied and why,
 * and honest notes (e.g. RNNoise not installed). The "no enhancement needed" outcome is reported as such.
 */
export function QualityReport({ report, createdAt, channelLabel }: { report: EnhancementReport; createdAt: number; channelLabel?: string }) {
  const modeName = (m: string) => FALLBACK_MODE_INFO[m]?.name ?? m;
  const before = describeMetrics(report.before.metrics);
  const after = report.after ? describeMetrics(report.after.metrics) : null;
  return (
    <section aria-label={`Audio Quality Report${channelLabel ? ` for ${channelLabel}` : ''}`} className="flex flex-col gap-4 rounded-2xl border border-divider p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="flex items-center gap-2 text-[14px] font-semibold text-fg">
          <FileBarChart2 className="size-4 text-fg-2" aria-hidden />
          Audio Quality Report{channelLabel ? ` · ${channelLabel}` : ''}
        </h4>
        <span className="text-[12px] text-fg-2">{formatDateTime(createdAt)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-fg-2">
        <span>
          Mode chosen: <span className="font-medium text-fg">{modeName(report.mode)}</span>
        </span>
        {report.mode === 'automatic' && (
          <span>
            · applied: <span className="font-medium text-fg">{report.resolvedMode === 'none' ? 'none' : modeName(report.resolvedMode)}</span>
          </span>
        )}
      </div>

      {report.resolvedMode === 'none' ? (
        <div className="flex items-start gap-2 rounded-xl bg-success-soft px-3 py-2.5 text-[13px] text-fg">
          <Info className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          <span>No enhanced version was needed — the audio already sounds clear. The original is kept as it is.</span>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-[13px]">
            <caption className="sr-only">Audio health before and after enhancement</caption>
            <thead>
              <tr className="border-b border-divider text-[12px] text-fg-2">
                <th scope="col" className="py-2 pr-3 font-medium">Measure</th>
                <th scope="col" className="py-2 pr-3 font-medium">Before</th>
                <th scope="col" className="py-2 font-medium">After</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-divider">
                <th scope="row" className="py-2 pr-3 font-normal text-fg-2">Overall health</th>
                <td className="py-2 pr-3">
                  <Pill tone={VERDICT[report.before.verdict].tone}>{VERDICT[report.before.verdict].label}</Pill>
                </td>
                <td className="py-2">{report.after ? <Pill tone={VERDICT[report.after.verdict].tone}>{VERDICT[report.after.verdict].label}</Pill> : '—'}</td>
              </tr>
              {before.map((row, i) => (
                <tr key={row.label} className="border-b border-divider last:border-0">
                  <th scope="row" className="py-2 pr-3 font-normal text-fg-2">{row.label}</th>
                  <td className="py-2 pr-3 tabular-nums text-fg">
                    {row.value} {row.note && <span className="text-fg-2">· {row.note}</span>}
                  </td>
                  <td className="py-2 tabular-nums text-fg">
                    {after?.[i] ? (
                      <>
                        {after[i].value} {after[i].note && <span className="text-fg-2">· {after[i].note}</span>}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {report.chain && report.chain.steps.length > 0 && (
        <div className="flex flex-col gap-2">
          <h5 className="label-caps">What was applied</h5>
          <ol className="flex flex-col gap-2">
            {report.chain.steps.map((s, i) => (
              <li key={`${s.name}-${i}`} className="flex gap-3 text-[13px]">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[12px] font-medium text-fg-2" aria-hidden>
                  {i + 1}
                </span>
                <span>
                  <span className="font-medium text-fg">{s.name}.</span> <span className="text-fg-2">{s.why}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {report.notes.length > 0 && (
        <ul className="flex flex-col gap-1.5 text-[12.5px] text-fg-2">
          {report.notes.map((n, i) => (
            <li key={i} className="flex gap-2">
              <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>{n}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
