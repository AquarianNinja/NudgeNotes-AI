import { describe, expect, it } from 'vitest';
import { escapeXml, renderInfographic, renderInfographicSvg, wrapText } from '@/components/reports/infographic-svg';
import { buildRule, humaniseRule, parseRule } from '@/components/reports/schedule';
import type { InfographicContent } from '@/components/reports/types';

const ev = (segKey: string, startMs: number) => ({ segKey, startMs, endMs: startMs + 4000, speakerId: 'spk-1' });

function content(over: Partial<InfographicContent> = {}): InfographicContent {
  return {
    headline: 'Vendor shortlist agreed <script>alert(1)</script>',
    subtitle: 'The team chose two vendors & set a review for {{speaker:spk-1}}.',
    decisions: [
      { text: 'Shortlist Acme & Globex', evidence: [ev('s0001', 60_000)] },
      { text: 'Budget capped at "50k"', evidence: [ev('s0004', 300_000)] },
    ],
    timeline: [
      { label: 'Requirements recap', tMs: 0, evidence: [ev('s0000', 0)] },
      { label: 'Vendor comparison', tMs: 125_000, evidence: [ev('s0002', 125_000)] },
      { label: 'Next steps', tMs: 900_000, evidence: [ev('s0009', 900_000)] },
    ],
    owners: [
      { ownerSpeakerId: 'spk-1', ownerText: null, items: [{ text: 'Send the RFP', due: 'Friday', evidence: [ev('s0005', 400_000)] }] },
      { ownerSpeakerId: null, ownerText: 'Finance', items: [{ text: 'Confirm budget', due: null, evidence: [ev('s0006', 500_000)] }] },
    ],
    stats: { durationMs: 45 * 60_000, speakerCount: 3, decisionCount: 2, actionCount: 2 },
    meetingTitle: 'Procurement sync',
    meetingStartedAt: Date.UTC(2026, 10, 30, 10, 0),
    sourceTranscriptVersionId: 'tv-1',
    engine: 'claude-opus-5-5',
    generatedAt: Date.UTC(2026, 10, 30, 11, 0),
    ...over,
  };
}

describe('[APP13-F002] infographic SVG', () => {
  it('produces a valid one-page SVG root with a viewBox and accessible label', () => {
    const { svg, width, height } = renderInfographic(content(), { speakers: { 'spk-1': { label: 'Speaker 1' } } });
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(width).toBe(1200);
    expect(height).toBeGreaterThanOrEqual(1600);
    expect(svg).toContain('role="img"');
    expect(svg).toMatch(/aria-label="Infographic: [^"]+"/);
  });

  it('escapes all text (no injected markup) and resolves speaker tokens for the audience', () => {
    const svg = renderInfographicSvg(content(), { speakers: { 'spk-1': { label: 'Ana <Ops>' } } });
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&lt;script&gt;');
    expect(svg).toContain('Acme &amp; Globex');
    expect(svg).toContain('&quot;50k&quot;');
    expect(svg).toContain('Ana &lt;Ops&gt;');
    expect(svg).not.toContain('{{speaker:');
  });

  it('includes decisions, timeline (in time order with mm:ss) and owners with actions', () => {
    const svg = renderInfographicSvg(content(), { speakers: { 'spk-1': { label: 'Speaker 1' } } });
    for (const s of ['Decisions', 'Timeline', 'Owners &amp; actions', 'Shortlist Acme', 'Vendor comparison', 'Send the RFP (due Friday)', 'Finance', 'Confirm budget', 'Speaker 1']) {
      expect(svg).toContain(s);
    }
    expect(svg).toContain('>2:05<');
    expect(svg).toContain('>15:00<');
    expect(svg.indexOf('Requirements recap')).toBeLessThan(svg.indexOf('Next steps'));
  });

  it('uses design-token colours only by default — no hex literals', () => {
    const svg = renderInfographicSvg(content());
    expect(svg).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(svg).toContain('var(--surface)');
    expect(svg).toContain('var(--fg)');
  });

  it('accepts resolved colours for export (theme-matched files)', () => {
    const svg = renderInfographicSvg(content(), { colors: { canvas: 'rgb(1, 2, 3)' } });
    expect(svg).toContain('fill="rgb(1, 2, 3)"');
  });

  it('shows honest empty states instead of inventing content', () => {
    const svg = renderInfographicSvg(content({ decisions: [], timeline: [], owners: [] }));
    expect(svg).toContain('No decisions were recorded in the transcript.');
    expect(svg).toContain('No discussion timeline could be established.');
    expect(svg).toContain('No actions with a stated owner were recorded.');
  });

  it('wraps long text and escapes XML special characters', () => {
    const lines = wrapText('one two three four five six seven eight nine ten', 12, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1].endsWith('…')).toBe(true);
    expect(wrapText('supercalifragilisticexpialidocious', 10).every((l) => l.length <= 10)).toBe(true);
    expect(escapeXml(`<a href="x">'&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;');
  });
});

describe('[APP12-F001] schedule rules', () => {
  it('builds scheduler rules from builder choices', () => {
    expect(buildRule({ freq: 'none', time: '09:00', weekday: 'mon', monthDay: 1 })).toBeNull();
    expect(buildRule({ freq: 'daily', time: '8:30', weekday: 'mon', monthDay: 1 })).toBe('daily@08:30');
    expect(buildRule({ freq: 'weekdays', time: '09:00', weekday: 'mon', monthDay: 1 })).toBe('weekdays@09:00');
    expect(buildRule({ freq: 'weekly', time: '17:45', weekday: 'fri', monthDay: 1 })).toBe('weekly:fri@17:45');
    expect(buildRule({ freq: 'monthly', time: '09:00', weekday: 'mon', monthDay: 31 })).toBe('monthly:28@09:00');
  });

  it('parses rules back for editing and humanises them', () => {
    expect(parseRule('weekly:mon@09:00')).toMatchObject({ freq: 'weekly', weekday: 'mon', time: '09:00' });
    expect(parseRule('monthly:3@07:15')).toMatchObject({ freq: 'monthly', monthDay: 3, time: '07:15' });
    expect(parseRule('garbage').freq).toBe('none');
    expect(humaniseRule('weekly:mon@09:00')).toBe('Every Monday at 09:00');
    expect(humaniseRule('daily@08:30')).toBe('Every day at 08:30');
    expect(humaniseRule('weekdays@09:00')).toBe('Every weekday at 09:00');
    expect(humaniseRule('monthly:1@09:00')).toBe('Monthly on the 1st at 09:00');
    expect(humaniseRule('monthly:22@09:00')).toBe('Monthly on the 22nd at 09:00');
    expect(humaniseRule(null)).toBe('Not scheduled');
  });
});
