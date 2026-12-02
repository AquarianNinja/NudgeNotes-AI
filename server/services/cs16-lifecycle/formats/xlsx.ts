import ExcelJS from 'exceljs';
import type { ActionRow, MeetingInfo, TranscriptBundle } from '../content';
import { actionEvidenceKeys } from '../content';
import { clock, type LineOptions } from './transcript';

/**
 * Excel export retained under non-regression (APP01-F023): A timestamp, B speaker, C words,
 * D actions taken. Further columns are an open question (OQ-15) — none are invented; the
 * "About" sheet says so.
 */
export async function transcriptXlsx(info: MeetingInfo, t: TranscriptBundle, actions: ActionRow[], o: LineOptions): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Nudge Notes';
  wb.created = new Date(info.startedAt ?? Date.now());
  const ws = wb.addWorksheet('Transcript', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Timestamp', key: 'ts', width: 12 },
    { header: 'Speaker', key: 'speaker', width: 22 },
    { header: 'Words', key: 'words', width: 90 },
    { header: 'Actions taken', key: 'actions', width: 48 },
  ];
  ws.getRow(1).font = { bold: true };
  const bySeg = new Map<string, string[]>();
  for (const a of actions) for (const k of actionEvidenceKeys(a)) bySeg.set(k, [...(bySeg.get(k) ?? []), a.title]);
  for (const r of t.rows) {
    const row = ws.addRow({
      ts: o.includeTimestamps ? clock(r.startMs) : '',
      speaker: o.includeNames ? r.speaker : '',
      words: r.text,
      actions: (bySeg.get(r.segKey) ?? []).join('; '),
    });
    row.getCell('words').alignment = { wrapText: true, vertical: 'top' };
    row.getCell('actions').alignment = { wrapText: true, vertical: 'top' };
  }
  const about = wb.addWorksheet('About');
  about.columns = [{ width: 28 }, { width: 80 }];
  about.addRows([
    ['Meeting', info.title],
    ['Transcript version', `${t.label} (${t.kind})`],
    ['Exported', new Date().toISOString()],
    ['Columns', 'A Timestamp · B Speaker · C Words · D Actions taken'],
    ['Further columns', 'Not yet defined (open question OQ-15).'],
  ]);
  about.getColumn(1).font = { bold: true };
  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out as ArrayBuffer);
}
