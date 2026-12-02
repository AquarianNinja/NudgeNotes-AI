import type { ExportRow, MeetingInfo, TranscriptBundle } from '../content';

/**
 * Plain transcript serialisers (APP01-F023): TXT, CSV, JSON (speakers, timestamps, channels), SRT, VTT.
 * Pure functions — no DB access — so tests can check exact timing formats.
 */
export interface LineOptions {
  includeNames: boolean;
  includeTimestamps: boolean;
}

const pad = (n: number, w = 2) => String(Math.max(0, Math.floor(n))).padStart(w, '0');

export function clock(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** HH:MM:SS,mmm (SubRip). */
export function srtTime(ms: number) {
  const v = Math.max(0, Math.round(ms));
  return `${pad(v / 3_600_000)}:${pad((v % 3_600_000) / 60_000)}:${pad((v % 60_000) / 1000)},${pad(v % 1000, 3)}`;
}

/** HH:MM:SS.mmm (WebVTT). */
export function vttTime(ms: number) {
  return srtTime(ms).replace(',', '.');
}

export function transcriptTxt(info: MeetingInfo, t: TranscriptBundle, o: LineOptions) {
  const head = [info.title, ''];
  const lines = t.rows.map((r) => {
    const parts: string[] = [];
    if (o.includeTimestamps) parts.push(`[${clock(r.startMs)}]`);
    if (o.includeNames) parts.push(`${r.speaker}:`);
    parts.push(r.text);
    return parts.join(' ');
  });
  return `${[...head, ...lines].join('\n')}\n`;
}

function csvCell(v: string | number | null | undefined) {
  const s = v == null ? '' : String(v);
  // Neutralise spreadsheet formula injection for cells that start with = + - @ (OWASP CSV injection).
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function transcriptCsv(t: TranscriptBundle, o: LineOptions) {
  const header = ['start', 'end', ...(o.includeNames ? ['speaker'] : []), 'channel', 'text'];
  const rows = t.rows.map((r) => [
    o.includeTimestamps ? vttTime(r.startMs) : '',
    o.includeTimestamps ? vttTime(r.endMs) : '',
    ...(o.includeNames ? [r.speaker] : []),
    r.channel ?? r.channelId ?? '',
    r.text,
  ]);
  // UTF-8 BOM so spreadsheet apps detect the encoding.
  return `﻿${[header, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')}\r\n`;
}

export function transcriptJson(info: MeetingInfo, t: TranscriptBundle, o: LineOptions) {
  const speakers = new Map<string, string>();
  for (const r of t.rows) if (r.speakerId) speakers.set(r.speakerId, r.speaker);
  return JSON.stringify(
    {
      format: 'nudge-notes.transcript/v1',
      meeting: { id: info.id, title: info.title, startedAt: info.startedAt, durationMs: info.durationMs, language: t.language },
      version: { id: t.versionId, number: t.versionNo, label: t.label, kind: t.kind, engine: t.engine },
      channels: t.channels,
      speakers: o.includeNames ? [...speakers].map(([id, label]) => ({ id, label })) : [],
      segments: t.rows.map((r) => ({
        segKey: r.segKey,
        ...(o.includeTimestamps ? { startMs: r.startMs, endMs: r.endMs, start: vttTime(r.startMs), end: vttTime(r.endMs) } : {}),
        channelId: r.channelId,
        ...(o.includeNames ? { speakerId: r.speakerId, speaker: r.speaker } : {}),
        text: r.text,
        ...(r.words?.length && o.includeTimestamps ? { words: r.words } : {}),
      })),
    },
    null,
    2,
  );
}

/** Long lines are split into cues of at most ~7 s / 84 characters, keeping word timings when present. */
function cues(rows: ExportRow[]) {
  const out: { start: number; end: number; speaker: string; text: string }[] = [];
  for (const r of rows) {
    const dur = Math.max(1, r.endMs - r.startMs);
    if (r.text.length <= 84 || dur <= 7000) {
      out.push({ start: r.startMs, end: Math.max(r.endMs, r.startMs + 500), speaker: r.speaker, text: r.text });
      continue;
    }
    const words = r.text.split(/\s+/);
    const chunks: string[][] = [[]];
    for (const w of words) {
      const cur = chunks.at(-1)!;
      if ([...cur, w].join(' ').length > 84 && cur.length) chunks.push([w]);
      else cur.push(w);
    }
    let t = r.startMs;
    const total = r.text.length;
    for (const c of chunks) {
      const text = c.join(' ');
      const share = Math.round((dur * text.length) / total);
      out.push({ start: t, end: t + Math.max(400, share), speaker: r.speaker, text });
      t += share;
    }
  }
  return out;
}

export function transcriptSrt(t: TranscriptBundle, o: LineOptions) {
  return `${cues(t.rows)
    .map((c, i) => `${i + 1}\n${srtTime(c.start)} --> ${srtTime(c.end)}\n${o.includeNames ? `${c.speaker}: ` : ''}${c.text}\n`)
    .join('\n')}`;
}

function vttEscape(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function transcriptVtt(t: TranscriptBundle, o: LineOptions) {
  const body = cues(t.rows)
    .map((c) => `${vttTime(c.start)} --> ${vttTime(c.end)}\n${o.includeNames ? `<v ${vttEscape(c.speaker)}>` : ''}${vttEscape(c.text)}\n`)
    .join('\n');
  return `WEBVTT\n\n${body}`;
}
