import { AlignmentType, Document, HeadingLevel, LevelFormat, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } from 'docx';
import type { Block, Run } from './blocks';

/** DOCX renderer (APP01-F023). Headings use Word's built-in styles so the document outline works. */
function runs(rs: Run[], extra: { italics?: boolean } = {}) {
  return rs.flatMap((r) => {
    const parts = r.text.split('\n');
    return parts.map(
      (p, i) =>
        new TextRun({
          text: p,
          bold: r.bold,
          italics: r.italic || extra.italics,
          strike: r.strike,
          font: r.code ? 'Consolas' : undefined,
          break: i > 0 ? 1 : undefined,
        }),
    );
  });
}

const HEADINGS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3, HeadingLevel.HEADING_4] as const;

export async function blocksToDocx(title: string, blocks: Block[], meta: { description?: string } = {}): Promise<Buffer> {
  const children: (Paragraph | Table)[] = [];
  let orderedInstance = 0;
  let lastWasOrdered = false;
  for (const b of blocks) {
    if (b.type === 'list_item' && b.ordered && !lastWasOrdered) orderedInstance++;
    lastWasOrdered = b.type === 'list_item' && b.ordered;
    switch (b.type) {
      case 'heading':
        children.push(new Paragraph({ heading: b.level === 1 ? HeadingLevel.TITLE : HEADINGS[b.level - 1], children: runs(b.runs) }));
        break;
      case 'paragraph':
        children.push(new Paragraph({ children: runs(b.runs), spacing: { after: 120 } }));
        break;
      case 'list_item': {
        const box = b.checked === null ? [] : [new TextRun({ text: b.checked ? '☑ ' : '☐ ' })];
        children.push(
          b.ordered
            ? new Paragraph({ children: [...box, ...runs(b.runs)], numbering: { reference: 'ordered', level: Math.min(b.depth, 2), instance: orderedInstance } })
            : new Paragraph({ children: [...box, ...runs(b.runs)], bullet: { level: Math.min(b.depth, 2) } }),
        );
        break;
      }
      case 'quote':
        children.push(new Paragraph({ children: runs(b.runs, { italics: true }), indent: { left: 720 } }));
        break;
      case 'code':
        for (const line of b.text.split('\n')) children.push(new Paragraph({ children: [new TextRun({ text: line, font: 'Consolas' })] }));
        break;
      case 'rule':
        children.push(new Paragraph({ children: [], border: { bottom: { style: 'single', size: 6, space: 1, color: 'auto' } } }));
        break;
      case 'table': {
        const cell = (rs: Run[], header = false) =>
          new TableCell({ children: [new Paragraph({ children: runs(header ? rs.map((r) => ({ ...r, bold: true })) : rs) })] });
        children.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [new TableRow({ tableHeader: true, children: b.header.map((h) => cell(h, true)) }), ...b.rows.map((r) => new TableRow({ children: r.map((c) => cell(c)) }))],
          }),
        );
        break;
      }
    }
  }
  const doc = new Document({
    title,
    description: meta.description,
    creator: 'Nudge Notes',
    numbering: {
      config: [
        {
          reference: 'ordered',
          levels: [0, 1, 2].map((level) => ({
            level,
            format: LevelFormat.DECIMAL,
            text: `%${level + 1}.`,
            alignment: AlignmentType.START,
            style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } },
          })),
        },
      ],
    },
    sections: [{ children }],
  });
  return Packer.toBuffer(doc);
}
