// Aggregates docs/open-questions/*.md into docs/OPEN_QUESTIONS.md with an index of every OQ-/module ID
// and where it is discussed. Placeholders in code are configurable values pending these answers.
import fs from 'node:fs';
import path from 'node:path';

const dir = path.join(process.cwd(), 'docs', 'open-questions');
const TITLES = {
  'capture.md': 'Capture and processing (CS-04, CS-05)',
  'transcription.md': 'Media and transcription (CS-06, CS-07)',
  'speakers-text.md': 'Speakers and text pipeline (CS-08, CS-09)',
  'ai.md': 'AI generation (CS-10)',
  'knowledge-actions.md': 'Search, Action Center, MCP and CLI (CS-11, CS-12)',
  'sharing.md': 'Sharing and recipient viewer (CS-15)',
  'lifecycle.md': 'Export, lifecycle, redaction, privacy and closure (CS-14, CS-16)',
  'calendar-bot.md': 'Calendar, bots, booking and integrations (CS-13, CS-19)',
  'diary-chat.md': 'Office Diary and Team Chat (CS-17, CS-18)',
};
const files = Object.keys(TITLES).filter((f) => fs.existsSync(path.join(dir, f)));
const index = new Map();
let body = '';
for (const f of files) {
  const text = fs.readFileSync(path.join(dir, f), 'utf8').replace(/^# .*\n/, '');
  for (const m of text.matchAll(/\b(OQ-[A-Z]{0,3}-?\d+[a-z]?|CAP-\d+|LC-\d+|GR-\d+|CF-\d+|R-\d+)\b/g)) {
    if (!index.has(m[1])) index.set(m[1], new Set());
    index.get(m[1]).add(TITLES[f]);
  }
  body += `\n## ${TITLES[f]}\n\n_Source: docs/open-questions/${f}_\n\n${text.trim()}\n`;
}
const sortKey = (k) => k.replace(/\d+/g, (d) => d.padStart(4, '0'));
let md = '# Open questions\n\n';
md += 'Every question below is **unanswered by the product owner**. Where the build needed a value, it uses a clearly\n';
md += 'labelled, configurable placeholder (never a guess presented as decided). Answering a question means changing the\n';
md += 'placeholder named in the module section, not rewriting code.\n\n';
md += `Cross-cutting decisions made by this build (not open questions): NanoBots dropped from UF-02 on request; clients are web only\n`;
md += '(native items in docs/native-only.json); "Browser" added as a meeting source (GR-01 conflict with APP02-F020, to confirm).\n\n';
md += '## Index\n\n| ID | Discussed in |\n|---|---|\n';
for (const k of [...index.keys()].sort((a, b) => sortKey(a).localeCompare(sortKey(b)))) md += `| ${k} | ${[...index.get(k)].join('; ')} |\n`;
md += body;
fs.writeFileSync(path.join(process.cwd(), 'docs', 'OPEN_QUESTIONS.md'), md);
console.log(`[open-questions] ${files.length} modules, ${index.size} IDs → docs/OPEN_QUESTIONS.md`);
