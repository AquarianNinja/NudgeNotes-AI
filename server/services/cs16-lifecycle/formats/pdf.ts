import PDFDocument from 'pdfkit';
import type { Block, Run } from './blocks';
import { runsText } from './blocks';

/**
 * PDF renderer (APP01-F023, F023.3 Export-Report.pdf). Uses the PDF standard fonts, which cover the
 * Windows-1252 (Latin) character set only. Characters outside it are replaced and the document says
 * so on its first page (honest degradation — DOCX/Markdown keep every character).
 */
const WIN_ANSI_EXTRA = new Set('€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ');

export function toWinAnsi(s: string): { text: string; replaced: number } {
  let replaced = 0;
  let out = '';
  for (const ch of s.normalize('NFC')) {
    const c = ch.codePointAt(0)!;
    if (c === 0x0a || (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || WIN_ANSI_EXTRA.has(ch)) out += ch;
    else if (ch === '☐') out += '[ ]';
    else if (ch === '☑' || ch === '✓') out += '[x]';
    else if (c === 0x09) out += '  ';
    else {
      const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (base && base !== ch && [...base].every((b) => b.charCodeAt(0) < 0x7f)) out += base;
      else {
        out += '?';
        replaced++;
      }
    }
  }
  return { text: out, replaced };
}

function fontFor(r: Pick<Run, 'bold' | 'italic' | 'code'>) {
  if (r.code) return 'Courier';
  if (r.bold && r.italic) return 'Helvetica-BoldOblique';
  if (r.bold) return 'Helvetica-Bold';
  if (r.italic) return 'Helvetica-Oblique';
  return 'Helvetica';
}

const SIZES = { 1: 20, 2: 15, 3: 12.5, 4: 11.5 } as const;

export async function blocksToPdf(title: string, blocks: Block[], meta: { subject?: string; footer?: string } = {}): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: 56,
    bufferPages: true,
    // pdfkit derives the file ID from CreationDate, so it must be present when `info` is given.
    info: { Title: toWinAnsi(title).text, Creator: 'Nudge Notes', Subject: toWinAnsi(meta.subject ?? title).text, CreationDate: new Date() },
  });
  const chunks: Buffer[] = [];
  doc.on('data', (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });

  const allText = blocks.map((b) => ('runs' in b ? runsText(b.runs) : b.type === 'code' ? b.text : '')).join('\n');
  const { replaced } = toWinAnsi(allText);
  if (replaced > 0) {
    doc
      .font('Helvetica-Oblique')
      .fontSize(9)
      .text('Some characters in this meeting cannot be shown with standard PDF fonts and appear as "?". Download DOCX or Markdown for the full text.', { width: doc.page.width - 112 });
    doc.moveDown(0.8);
  }

  const width = () => doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const writeRuns = (rs: Run[], size: number, opts: { indent?: number; prefix?: string; italic?: boolean } = {}) => {
    const items: Run[] = opts.prefix ? [{ text: opts.prefix }, ...rs] : rs;
    if (!items.length) items.push({ text: ' ' });
    const x = doc.page.margins.left + (opts.indent ?? 0);
    items.forEach((r, i) => {
      doc.font(fontFor({ ...r, italic: r.italic || opts.italic })).fontSize(size);
      const t = toWinAnsi(r.text).text;
      if (i === 0) doc.text(t, x, doc.y, { width: width() - (opts.indent ?? 0), continued: i < items.length - 1, lineGap: 2 });
      else doc.text(t, { continued: i < items.length - 1, lineGap: 2 });
    });
  };

  for (const b of blocks) {
    switch (b.type) {
      case 'heading':
        doc.moveDown(b.level === 1 ? 0 : 0.6);
        writeRuns(b.runs.map((r) => ({ ...r, bold: true })), SIZES[b.level]);
        doc.moveDown(0.3);
        break;
      case 'paragraph':
        writeRuns(b.runs, 10.5);
        doc.moveDown(0.45);
        break;
      case 'list_item': {
        const marker = b.checked !== null ? (b.checked ? '[x] ' : '[ ] ') : b.ordered ? `${b.index}. ` : '• ';
        writeRuns(b.runs, 10.5, { indent: 14 + b.depth * 14, prefix: marker });
        doc.moveDown(0.15);
        break;
      }
      case 'quote':
        writeRuns(b.runs, 10.5, { indent: 18, italic: true });
        doc.moveDown(0.4);
        break;
      case 'code':
        doc.font('Courier').fontSize(9).text(toWinAnsi(b.text).text, doc.page.margins.left + 10, doc.y, { width: width() - 10 });
        doc.moveDown(0.4);
        break;
      case 'rule': {
        const y = doc.y + 4;
        doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.width - doc.page.margins.right, y).lineWidth(0.5).stroke();
        doc.moveDown(0.8);
        break;
      }
      case 'table': {
        const rows = [b.header, ...b.rows];
        rows.forEach((row, ri) => {
          const text = row.map((c) => runsText(c)).join('  |  ');
          doc.font(ri === 0 ? 'Helvetica-Bold' : 'Helvetica').fontSize(9.5).text(toWinAnsi(text).text, doc.page.margins.left, doc.y, { width: width() });
        });
        doc.moveDown(0.5);
        break;
      }
    }
  }

  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i++) {
    doc.switchToPage(i);
    const footer = toWinAnsi(`${meta.footer ?? title} — page ${i + 1} of ${range.count}`).text;
    const bottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    doc.font('Helvetica').fontSize(8).text(footer, doc.page.margins.left, doc.page.height - 36, { width: width(), align: 'center', lineBreak: false });
    doc.page.margins.bottom = bottom;
  }
  doc.end();
  return done;
}
