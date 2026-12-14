export const meta = {
  name: 'stt-audit-continue-v2',
  description: 'Resilient audit fix/re-review: two fixer passes per workstream with retries after network failures',
  phases: [
    { title: 'Fix-A', detail: 'critical + important findings' },
    { title: 'Fix-B', detail: 'minor findings, log completion, report corrections section' },
    { title: 'Re-review', detail: 'scoped re-review of fixes' },
  ],
}
const ROOT = args.root
const DATE = args.date
const COMMON = `
You are part of the independent research-audit stage (WS10) of a multi-agent speech-to-text research programme for an AI meeting-notes app.
Root directory: ${ROOT}
Today is ${DATE}. Training knowledge is stale (cutoff mid-2026) — never confirm or refute a current fact from memory; check a live public page.
Shared contract: ${ROOT}\\workstreams\\_AGENT-BRIEF.md (read sections 2 and 3: integrity rules, evidence tiers A/B/C/D, id conventions).
Web access notes: WebSearch may fail with a proxy error. If so use WebFetch on official URLs, the Hugging Face API (https://huggingface.co/api/models/<repo>), raw GitHub files, the arXiv API, or a Bing/DuckDuckGo HTML results page for discovery. A corporate web filter blocks some sites — never try to circumvent it; mark such items unverifiable. The network is occasionally unreachable for a few minutes: wait and retry instead of giving up.
Rules: do not accept a claim because a research agent wrote it; do not reject one without evidence. "Unverifiable" is legitimate. Never fabricate. No application code.
Scratch files (downloads, helper scripts) go in the OS temp directory (e.g. %TEMP%\\ws10-<code>), NEVER inside ${ROOT}; delete them when finished.
`
const REREVIEW_SCHEMA = {
  type: 'object',
  properties: {
    workstream: { type: 'string' }, findings_total: { type: 'integer' }, critical: { type: 'integer' },
    important: { type: 'integer' }, minor: { type: 'integer' }, applied: { type: 'integer' },
    rejected_with_evidence: { type: 'integer' }, unresolved: { type: 'integer' },
    fixes_verified: { type: 'boolean' }, files_valid: { type: 'boolean' },
    open_critical: { type: 'array', items: { type: 'string' } },
    regressions: { type: 'array', items: { type: 'string' } }, summary: { type: 'string' },
  },
  required: ['workstream', 'findings_total', 'critical', 'important', 'minor', 'applied', 'rejected_with_evidence', 'unresolved', 'fixes_verified', 'files_valid', 'open_critical', 'regressions', 'summary'],
}
const filesList = ws => ws.files.map(f => `${ROOT}\\${f}`).join('\n  ')

async function retry(label, fn, tries) {
  for (let i = 1; i <= tries; i++) {
    try {
      const r = await fn(i)
      if (r) return r
      log(`${label}: attempt ${i}/${tries} returned nothing`)
    } catch (e) {
      log(`${label}: attempt ${i}/${tries} failed: ${String(e && e.message || e).slice(0, 120)}`)
    }
  }
  return null
}

function fixPrompt(ws, pass, attempt) {
  const sev = pass === 'A' ? 'severity "critical" or "important"' : 'severity "minor" (plus any critical/important finding still without a row in the log)'
  return `${COMMON}
ROLE: FIXER (pass ${pass}) for workstream ${ws.code} — ${ws.title}. Receiving-code-review discipline: evaluate each finding on its evidence; do not blindly accept.
THIS IS A RESUMED TASK (attempt ${attempt}). Earlier fixer runs were interrupted by network failures after possibly editing some files. First INSPECT the current state: the files below, and the disposition log ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md (it may hold a header, partial rows or a re-reviewer's verdict). Corrections already present in the files (look for "WS10" markers, new records/rows/sources) must NOT be applied twice, and ids must never be renumbered or reused. Known state: ${ws.state}
Files you may edit (only these):
  ${filesList(ws)}
  ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md   (the disposition log — create or extend)
Findings: ${ROOT}\\data\\audit\\${ws.code}-findings.json (keys verifier_stats, findings[]; each finding has finding_id, severity, lens, location, claim, issue_type, verdict, evidence, evidence_url, proposed_correction). Read it fully, but this pass handles ${sev}.
For EACH finding in scope decide a disposition:
- APPLIED: evidence is convincing → correct the REPORT TEXT and the DATA files consistently (models JSON fields, benchmark CSV rows — value/tier/notes, or delete an unsupported row; sources CSV). If already corrected in the data but not in the report (or vice versa) complete the missing half. Fabricated record → remove and note. Retired/deprecated → set lifecycle + deprecation_notes (do not delete).
- REJECTED-WITH-EVIDENCE: you re-checked the source yourself and the claim stands → explain with URL.
- UNRESOLVED: evidence insufficient → add an explicit caveat ("Not Independently Verified" / "conflicting sources: …") in the report and the relevant data field.
Critical findings: you MUST re-check the evidence URL yourself before applying/rejecting.
SAFETY: make targeted edits (Edit tool, or a short python -I script that changes only the affected records/rows). Never rewrite whole files from memory. After each batch of edits validate: JSON parses; both CSV headers exactly match the brief; consistent column counts. Write the disposition log INCREMENTALLY — append one table row per finding as soon as it is dispositioned (columns: id, severity, lens, location, claim, verdict, disposition, evidence URL, change made) so progress survives interruption.
${pass === 'B' ? `Pass B must also: (1) make sure EVERY finding in the findings file has a row in the log; (2) add/refresh the section "## Audit corrections (WS10, ${DATE})" at the end of the workstream report summarising what changed (and update any record counts in the report header to match the data); (3) put verifier statistics and a list of open items at the top of the log.` : ''}
Return a plain-text summary (≤150 words): findings dispositioned in this pass, open critical items.`
}

const results = await pipeline(
  args.workstreams,
  (ws) => ws.skipFix ? Promise.resolve({ summary: ws.fixSummary }) :
    retry(`fixA:${ws.code}`, (i) => agent(fixPrompt(ws, 'A', i), { label: `fixA:${ws.code}`, phase: 'Fix-A', agentType: 'general-purpose' }), 3)
      .then(a => ({ a })),
  (prev, ws) => ws.skipFix ? prev :
    retry(`fixB:${ws.code}`, (i) => agent(fixPrompt(ws, 'B', i), { label: `fixB:${ws.code}`, phase: 'Fix-B', agentType: 'general-purpose' }), 3)
      .then(b => ({ summary: `Pass A: ${prev && prev.a ? prev.a : '(no summary returned; inspect the log)'}\nPass B: ${b || '(no summary returned; inspect the log)'}` })),
  (fix, ws) => retry(`rereview:${ws.code}`, (i) => agent(
    `${COMMON}
ROLE: RE-REVIEWER for workstream ${ws.code} — ${ws.title}. Fixer passes applied audit corrections. Scoped re-review of those fixes (not a fresh audit).
Read ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md (the log; it may contain earlier re-review verdicts from failed attempts — treat those as superseded), the "Audit corrections" section of the report, the findings in ${ROOT}\\data\\audit\\${ws.code}-findings.json (if present), and the edited files:
  ${filesList(ws)}
Fixer summary: ${fix ? fix.summary : '(none)'}
Check: (1) every APPLIED item is reflected consistently in the report AND the data; (2) every REJECTED item's justification holds — re-check critical ones against the URL; (3) no regression (broken JSON/CSV, deleted valid data, renumbered ids, benchmark rows pointing at non-existent model_ids, new unsourced claims); (4) critical findings are not left open without a caveat; (5) every finding in the findings file has a row in the log. Validate files with python -I: JSON parses; CSV headers match the brief; consistent column counts; every source_id resolves. Small mechanical problems you may fix and say so; otherwise report.
Append a "## Re-review verdict (final)" section to the log. Return the structured result.`,
    { label: `rereview:${ws.code}`, phase: 'Re-review', schema: REREVIEW_SCHEMA, agentType: 'general-purpose' }), 3),
)
return results.filter(Boolean)