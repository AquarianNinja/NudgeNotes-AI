// Traceability report (spec §20.7): joins the R1 matrix from the master decisions file with
// `// APP01-F007.6`-style tags in code and `[APP01-F007.6]` tags in test names.
// Usage: node scripts/trace-report.mjs [path-to-MASTER_PRODUCT_DECISIONS.md]
import fs from 'node:fs';
import path from 'node:path';

const specPath =
  process.argv[2] ??
  path.join(process.env.USERPROFILE ?? '', 'OneDrive - PwC', 'Downloads', 'Nudge AI Notes UI', 'AI Meeting Notes app_files', 'MASTER_PRODUCT_DECISIONS v-4.0.md');
const root = process.cwd();

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.next', '.data', '.git', 'public'].includes(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|mjs|sql)$/.test(e.name)) out.push(p);
  }
  return out;
}

const spec = fs.existsSync(specPath) ? fs.readFileSync(specPath, 'utf8') : '';
const matrixStart = spec.indexOf('### 20.7 Traceability matrix');
const matrix = matrixStart >= 0 ? spec.slice(matrixStart, spec.indexOf('### 20.8', matrixStart)) : '';
const r1 = [...matrix.matchAll(/^\| ((?:APP\d\d-F\d{3}(?:\.\d+)?)|(?:UF-\d\d(?:\.\d+)?)) \| ([^|]+) \| (CS-\d\d) \|/gm)].map((m) => ({ id: m[1], name: m[2].trim(), service: m[3] }));

const notBuilt = fs.existsSync(path.join(root, 'docs', 'native-only.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'docs', 'native-only.json'), 'utf8')) : {};

const files = walk(root);
const code = new Map();
const tests = new Map();
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  const rel = path.relative(root, f).replace(/\\/g, '/');
  const isTest = rel.startsWith('tests/');
  for (const m of text.matchAll(/\b((?:APP\d\d-F\d{3}(?:\.\d+)?)|(?:UF-\d\d(?:\.\d+)?))\b/g)) {
    const map = isTest ? tests : code;
    if (!map.has(m[1])) map.set(m[1], new Set());
    map.get(m[1]).add(rel);
  }
}

// A SPLIT parent (e.g. APP01-F078) whose R1 scope is its sub-requirement (APP01-F078.1) is traced
// through that sub-requirement's tags; the row says so in its note.
const subsOf = (id, map) => [...map.keys()].filter((k) => k.startsWith(`${id}.`));
const merged = (id, map) => {
  const own = map.get(id);
  if (own) return { set: own, via: [] };
  const subs = subsOf(id, map);
  if (!subs.length) return { set: undefined, via: [] };
  return { set: new Set(subs.flatMap((k) => [...map.get(k)])), via: subs };
};

const rows = r1.map((r) => {
  const mc = merged(r.id, code);
  const mt = merged(r.id, tests);
  const c = mc.set;
  const t = mt.set;
  const via = [...new Set([...mc.via, ...mt.via])];
  const status = notBuilt[r.id] ? 'native-only' : c && t ? 'implemented+tested' : c ? 'implemented' : 'missing';
  const note = [notBuilt[r.id] ?? '', via.length ? `traced via ${via.join(', ')}` : ''].filter(Boolean).join('; ');
  return { ...r, status, code: c ? [...c].slice(0, 3) : [], tests: t ? [...t].slice(0, 3) : [], note };
});

const counts = rows.reduce((acc, r) => ((acc[r.status] = (acc[r.status] ?? 0) + 1), acc), {});
let md = `# Traceability report\n\nGenerated ${new Date().toISOString()} from ${path.basename(specPath)}.\n\n`;
md += `R1 items: ${rows.length}. ${Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join(' · ')}\n\n`;
md += '| ID | Name | Service | Status | Code (first 3) | Tests (first 3) | Note |\n|---|---|---|---|---|---|---|\n';
for (const r of rows) md += `| ${r.id} | ${r.name} | ${r.service} | ${r.status} | ${r.code.join('<br>')} | ${r.tests.join('<br>')} | ${r.note} |\n`;
fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
fs.writeFileSync(path.join(root, 'docs', 'traceability.md'), md);
console.log(`[trace] ${rows.length} R1 items:`, counts);
if (!rows.length) console.log('[trace] Spec file not found or matrix not parsed:', specPath);
