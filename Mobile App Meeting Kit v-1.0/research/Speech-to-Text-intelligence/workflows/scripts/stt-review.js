export const meta = {
  name: 'stt-review',
  description: 'Review Stage 1 (spec compliance) and Stage 2 (evidence integrity, maths) of the assembled deliverables, fix, re-review, then write the verification report',
  phases: [
    { title: 'Stage 1', detail: 'spec-compliance reviewers by spec region' },
    { title: 'Stage 2', detail: 'evidence-integrity reviewers by document group + independent maths recomputation (VT-10)' },
    { title: 'Fix', detail: 'one fixer per document group applies accepted findings to the section files' },
    { title: 'Re-review', detail: 'verify every fix; look for regressions' },
    { title: 'Report', detail: 'write 12-verification-report.md section' },
  ],
}
// Launch: Workflow({scriptPath: '<root>/workflows/scripts/stt-review.js', args: {root, date}})
// Prerequisite: python -I scripts/assemble_docs.py has produced 02-12 from drafts/sections/.
const ROOT = args.root
const DATE = args.date

async function withRetry(label, phase, makePrompt, schema) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await agent(makePrompt(attempt), { label: attempt > 1 ? `${label} (try ${attempt})` : label, phase, schema, agentType: 'general-purpose' })
      if (r) return r
      log(`${label}: no result on attempt ${attempt}`)
    } catch (e) {
      log(`${label}: attempt ${attempt} failed: ${e.message}`)
    }
  }
  log(`${label}: gave up after 3 attempts`)
  return null
}

const FINDINGS = { type: 'object', properties: {
  reviewer: { type: 'string' },
  findings: { type: 'array', items: { type: 'object', properties: {
    id: { type: 'string' }, file: { type: 'string', description: 'deliverable file, e.g. 03-cloud-asr-models.md' },
    section_file: { type: 'string', description: 'drafts/sections/<file> that holds the text, or "generated:<script>" / "data:<file>"' },
    location: { type: 'string' }, severity: { type: 'string', enum: ['critical', 'major', 'minor'] },
    requirement: { type: 'string', description: 'spec § or brief rule' }, issue: { type: 'string' },
    evidence: { type: 'string', description: 'what you checked (file/row/URL) and what it says' }, fix: { type: 'string' } },
    required: ['id', 'file', 'section_file', 'location', 'severity', 'requirement', 'issue', 'evidence', 'fix'] } },
  checked: { type: 'array', items: { type: 'string' } }, verdict: { type: 'string', enum: ['PASS', 'PASS-WITH-FINDINGS', 'FAIL'] },
  summary: { type: 'string' } },
  required: ['reviewer', 'findings', 'checked', 'verdict', 'summary'] }

const FIXED = { type: 'object', properties: {
  group: { type: 'string' },
  applied: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, what: { type: 'string' } }, required: ['id', 'what'] } },
  rejected: { type: 'array', items: { type: 'object', properties: { id: { type: 'string' }, why: { type: 'string' } }, required: ['id', 'why'] } },
  escalated: { type: 'array', items: { type: 'string' }, description: 'needs a data/scoring change by the coordinator' },
  summary: { type: 'string' } },
  required: ['group', 'applied', 'rejected', 'escalated', 'summary'] }

const RECHECK = { type: 'object', properties: {
  group: { type: 'string' }, verified: { type: 'array', items: { type: 'string' } },
  not_fixed: { type: 'array', items: { type: 'string' } }, regressions: { type: 'array', items: { type: 'string' } },
  verdict: { type: 'string', enum: ['PASS', 'PASS-WITH-FINDINGS', 'FAIL'] }, summary: { type: 'string' } },
  required: ['group', 'verified', 'not_fixed', 'regressions', 'verdict', 'summary'] }

const CTX = (key, attempt) => `You are an independent reviewer in an evidence-based speech-to-text research programme for an AI meeting-notes app. You did not write the documents; assume nothing they say is correct until checked.
Root: ${ROOT}  ·  Date: ${DATE}  ·  Specification (authoritative): c:\\GitHub Repos\\NudgeNotes-AI\\Meeting Research.md
Deliverables: ${ROOT}\\README.md, 01-research-plan.md … 12-verification-report.md, 13-bibliography.md (02–12 are assembled from drafts/sections/ by scripts/assemble_docs.py; generated tables come from drafts/generated/ — render_leaderboards.py, build_matrices.py, build_tco.py), data/model-catalog.json, data/model-benchmarks.csv, data/source-registry.csv, data/scoring/ (results.json, results-noaa.json, derived/, inputs/, tables/, wiring-decisions.md), charts/.
Rules the documents must follow: workstreams/_SYNTHESIS-BRIEF.md and workstreams/_AGENT-BRIEF.md §2–3 (read them). Never accept a claim that this programme ran a benchmark, installation, device test or security audit. Missing evidence must be "unknown", never 0. Leaderboards must not be padded; shortfalls stated. Ranks/scores only from the results files. Artificial Analysis rows internal-use only, labelled, with a no-AA comparison, never driving presets.
Use python -I; scratch only under %TEMP%\\stt-rev-${key} (delete at the end); curl needs --ssl-no-revoke; some vendor sites are blocked (HTTP 503) — then check against the recorded evidence and say so. Report findings only with concrete evidence; severity critical = wrong recommendation/number or spec requirement missing; major = unsupported claim, missing citation/tier/URL, inconsistent across documents; minor = clarity/format.
${attempt > 1 ? `THIS IS ATTEMPT ${attempt}: an earlier attempt was interrupted; any notes it left are in your scratch folder.` : ''}`

const STAGE1 = [
  { key: 's1-deliverables', focus: 'Spec §19 (all 23 report items present and substantive; file layout; machine-readable catalog fields: stable ids, routes, capabilities, benchmarks, pricing, licensing, runtimes, evidence refs), §13 (Leaderboards A–G: target sizes or explicit shortfall, citations, rationale, weaknesses, confidence for every ranking; B identifies phone/laptop/workstation/server suitability; D separates cloud/offline/streaming; G ranks cloud and local separately) and §20 (all 13 decisions with rationale, evidence, limitations, confidence; now/next/experimental/excluded).' },
  { key: 's1-design', focus: 'Spec §14 (all 11 combination scenarios with compatibility, benefits, resources, timestamp alignment, privacy, limitations, confidence; untested = proposed), §15 (every architecture bullet; provider abstraction separating model / host / runtime; automatic selection inputs; local→cloud fallback needs explicit user authorisation; architecture + sequence + data-flow diagrams; no production code), §16 (every catalog field; all 10 presets; validated capabilities not marketing; AA consent constraint respected).' },
  { key: 's1-method', focus: 'Spec §01/§04/§05 (methodology applied and its limits stated honestly), §07 (dataset research), §08 (evaluation-matrix field groups covered by catalog + matrices), §09 (hypothesis weights stated, critiqued, revised; multi-dimensional rankings; sensitivity analysis), §10 (Pareto analysis, no mixed evaluators per chart), §11 (validation criteria VT-01…VT-10 and the practical benchmark protocol in 07c), §12 (contradiction handling shown), §17/§18 (review stages and verification gate documented in 12), §03 product capabilities (BYOK, live mic, speakerphone capture, uploads, diarization, multilingual, code-switching) each addressed with evidence.' },
]
const STAGE2 = [
  { key: 's2-03-04', files: '03-cloud-asr-models.md, 04-local-asr-models.md' },
  { key: 's2-05-06', files: '05-streaming-asr.md, 06-speaker-diarization.md' },
  { key: 's2-07-08', files: '07-benchmark-analysis.md, 08-device-compatibility.md' },
  { key: 's2-09-10-11', files: '09-pricing-and-licensing.md, 10-recommended-architecture.md, 11-integration-roadmap.md' },
  { key: 's2-02-readme', files: '02-executive-summary.md, README.md, 01-research-plan.md (task register and status only)' },
]
const s2Focus = (files) => `Evidence integrity of ${files}. For a large sample (all leaderboard rows' decisive evidence and every headline number; ≥ 40 other claims per document chosen across sections): (1) every number matches its benchmark row (data/model-benchmarks.csv: dataset, subset, metric, value, evaluator, date, tier) or the results/generated files exactly; (2) every cited source id exists in data/source-registry.csv and the URL is the primary source; re-open ≥ 10 URLs per document (prices, licences, lifecycle dates, model versions) and confirm they still say it; (3) tiers labelled correctly (vendor-reported = C); (4) no claim of tests run by us; (5) conditions stated, no incompatible measurements mixed; (6) AA labelling + no-AA comparison present; (7) consistency with the other deliverables (same model, same verdict, same dates); (8) the identity-and-conflicts residual issues (data/reconcile/identity-and-conflicts-summary.md §5) and open audit items are carried, not silently resolved.`

const MATHS = { key: 's2-maths', focus: 'VT-10 independent recomputation. Without importing scripts/score.py or scripts/derive_scores.py, re-implement from the documented method (01-research-plan.md §8, workstreams/_SCORING-BRIEF.md, data/scoring/wiring-decisions.md): (a) for 3 boards (cloud-batch, diarization, overall-production-local) recompute every ranked model\'s R1 score, coverage and confidence from data/scoring/inputs/*.csv and boards.json weights (renormalised over available criteria; tier factors) and compare with results.json to 4 decimals; (b) for 10 sampled sub-scores trace inputs back to derived/<board>--<criterion>.csv and the benchmark rows and recompute the transform (ratio / log2 k / bands / pct / identity, relevance weights, tier factors, route policy); (c) check the Spearman ρ(H0,R1) of 3 boards; (d) check the no-AA variant excluded exactly the AA evaluator rows. Report every mismatch as a finding with section_file "generated:score.py" or "generated:derive_scores.py".' }

const GROUPS = [
  { key: 'g-02', sections: '02a-executive-summary.md, 02b-decision-framework.md', match: ['02-'], targets: '02-executive-summary.md' },
  { key: 'g-03-04', sections: '03a-landscape.md, 03b-cloud-leaderboards.md, 03c-model-matrix.md, 04-local-asr.md', match: ['03-', '04-'], targets: '03-cloud-asr-models.md,04-local-asr-models.md' },
  { key: 'g-05-06', sections: '05-streaming-asr.md, 06a-diarization.md, 06b-combinations.md', match: ['05-', '06-'], targets: '05-streaming-asr.md,06-speaker-diarization.md' },
  { key: 'g-07-08', sections: '07a-benchmarks-datasets-pareto.md, 07b-leaderboards-e-f.md, 07c-benchmark-protocol.md, 08-device-compatibility.md', match: ['07-', '08-'], targets: '07-benchmark-analysis.md,08-device-compatibility.md' },
  { key: 'g-09-10-11', sections: '09a-pricing-byok-tco.md, 09b-licensing-security-privacy.md, 10a-meeting-audio.md, 10b-architecture.md, 10c-model-selection-ux.md, 11-integration-roadmap.md', match: ['09-', '10-', '11-'], targets: '09-pricing-and-licensing.md,10-recommended-architecture.md,11-integration-roadmap.md' },
  { key: 'g-readme-01', sections: 'README.md and 01-research-plan.md (edit these top-level files directly)', match: ['README', '01-'], targets: '' },
]

phase('Stage 1')
const s1 = await parallel(STAGE1.map(r => () => withRetry(`review:${r.key}`, 'Stage 1',
  (a) => `${CTX(r.key, a)}\n\nREVIEW STAGE 1 — SPECIFICATION COMPLIANCE.\nScope: ${r.focus}\nFor each requirement: present and substantive, present but thin, or missing. Return structured findings.`, FINDINGS)))
phase('Stage 2')
const s2 = await parallel([...STAGE2.map(r => () => withRetry(`review:${r.key}`, 'Stage 2',
  (a) => `${CTX(r.key, a)}\n\nREVIEW STAGE 2 — RESEARCH QUALITY AND EVIDENCE INTEGRITY.\n${s2Focus(r.files)}\nReturn structured findings.`, FINDINGS)),
  () => withRetry(`review:${MATHS.key}`, 'Stage 2', (a) => `${CTX(MATHS.key, a)}\n\nREVIEW STAGE 2 — MATHS.\n${MATHS.focus}\nReturn structured findings.`, FINDINGS)])
const all = [...s1, ...s2].filter(Boolean).flatMap(r => r.findings.map(f => ({ ...f, reviewer: r.reviewer })))
log(`findings: ${all.length} (critical ${all.filter(f => f.severity === 'critical').length}, major ${all.filter(f => f.severity === 'major').length})`)
const forGroup = (g) => all.filter(f => g.match.some(m => (f.file || '').startsWith(m)) || g.sections.split(', ').some(s => (f.section_file || '').includes(s)))
const unassigned = all.filter(f => !GROUPS.some(g => forGroup(g).includes(f)))

phase('Fix')
const fixes = await parallel(GROUPS.map(g => () => {
  const fs = forGroup(g)
  if (!fs.length) return Promise.resolve({ group: g.key, applied: [], rejected: [], escalated: [], summary: 'no findings' })
  return withRetry(`fix:${g.key}`, 'Fix', (a) => `${CTX(g.key, a)}\n\nYOU ARE THE FIXER for ${g.sections} (files in ${ROOT}\\drafts\\sections\\ unless stated). Apply every finding below that holds up when you check it (re-verify first; reject with a reason if the finding is wrong). Never change a generated table or a score in text — escalate data/scoring problems instead. Keep the synthesis-brief structure. After editing run ${g.targets ? `python -I scripts/assemble_docs.py --only ${g.targets}` : 'nothing (top-level files)'} (only your documents — other fixers run in parallel). Log every change in ${ROOT}\\drafts\\review\\fixes-${g.key}.md (finding id, what changed, where).\nFINDINGS:\n${JSON.stringify(fs).slice(0, 60000)}\nReturn the structured result.`, FIXED)
}))

phase('Re-review')
const rechecks = await parallel(GROUPS.map((g, i) => () => {
  const fx = fixes[i]
  if (!fx || !fx.applied.length) return Promise.resolve(fx ? { group: g.key, verified: [], not_fixed: [], regressions: [], verdict: 'PASS', summary: 'nothing to re-check' } : null)
  return withRetry(`recheck:${g.key}`, 'Re-review', (a) => `${CTX('re-' + g.key, a)}\n\nRE-REVIEW of ${g.sections}: verify each applied fix below is present in the assembled deliverable and correct, that rejected findings were rightly rejected, and that the edits introduced no new error (re-check numbers/citations in the edited passages). Findings: ${JSON.stringify(forGroup(g)).slice(0, 40000)}\nFixer log: ${JSON.stringify(fx).slice(0, 20000)}\nReturn the structured result.`, RECHECK)
}))

phase('Report')
const report = await withRetry('report:12', 'Report', (a) => `${CTX('report-12', a)}\n\nWRITE ${ROOT}\\drafts\\sections\\12-verification-report.md (deliverable 21 "Research audit findings" and 22 "Unresolved limitations and assumptions"; spec §17 and §18), then run python -I scripts/assemble_docs.py.
Contents: (1) method — the review stages actually run (this workflow: Stage 1 reviewers ${STAGE1.map(r => r.key).join(', ')}; Stage 2 reviewers ${STAGE2.map(r => r.key).join(', ')}, ${MATHS.key}; fixers; re-review) and, before them, the WS10 workstream audits (workstreams/WS10-audit/*.md verdicts), the WS11/WS12 reconciliation reviews (data/reconcile/*-review.md, identity-and-conflicts-summary.md) and the scoring-table reviews (data/scoring/tables/review-*.md) — summarise their verdicts and numbers; (2) validation tests VT-01…VT-10 (01-research-plan.md §7) each with status and evidence; (3) findings table: id, severity, document, issue, disposition (fixed / rejected with reason / escalated / open); (4) evidence-tier distribution of the benchmark rows and of the leaderboard evidence; (5) unresolved blockers and evidence gaps: sites blocked by the corporate filter during verification, open audit items, preserved contradictions, version-ambiguous evidence, criteria without evidence (e.g. measured overlap), shortfalls vs the spec targets; (6) compliance items: Artificial Analysis data terms (internal use, attribution, no-AA variant, no presets without consent) and the website Terms of Use §3.3 (no scraping) conflict with how AA rows were collected — state it plainly with the source ids S-WS03-040/S-WS03-041 and the recommended remediation (seek AA consent / licence or drop AA rows from anything shared outside the team); (7) assumptions; (8) statement of what was not done (no benchmarks executed, no installations, no device tests, no security audit).
Review results: Stage 1 ${JSON.stringify(s1.filter(Boolean).map(r => ({ r: r.reviewer, v: r.verdict, n: r.findings.length, s: r.summary }))).slice(0, 8000)}; Stage 2 ${JSON.stringify(s2.filter(Boolean).map(r => ({ r: r.reviewer, v: r.verdict, n: r.findings.length, s: r.summary }))).slice(0, 8000)}; all findings ${JSON.stringify(all.map(f => ({ id: f.id, sev: f.severity, file: f.file, issue: f.issue.slice(0, 160) }))).slice(0, 40000)}; fixes ${JSON.stringify(fixes.filter(Boolean).map(f => ({ g: f.group, applied: f.applied.map(x => x.id), rejected: f.rejected, escalated: f.escalated }))).slice(0, 20000)}; re-review ${JSON.stringify(rechecks.filter(Boolean)).slice(0, 15000)}; unassigned findings ${JSON.stringify(unassigned.map(f => f.id))}.
Return a short text summary.`, undefined)
return {
  stage1: s1.map((r, i) => r ? { reviewer: r.reviewer, verdict: r.verdict, findings: r.findings.length } : { reviewer: STAGE1[i].key, failed: true }),
  stage2: s2.map((r, i) => r ? { reviewer: r.reviewer, verdict: r.verdict, findings: r.findings.length } : { reviewer: (STAGE2[i] || MATHS).key, failed: true }),
  findings: all.length, critical: all.filter(f => f.severity === 'critical').length,
  fixes: fixes.map((f, i) => f ? { group: f.group, applied: f.applied.length, rejected: f.rejected.length, escalated: f.escalated } : { group: GROUPS[i].key, failed: true }),
  rechecks: rechecks.map((r, i) => r ? { group: r.group, verdict: r.verdict, not_fixed: r.not_fixed, regressions: r.regressions } : { group: GROUPS[i].key, failed: true }),
  unassigned: unassigned.map(f => `${f.id}: ${f.file} ${f.issue.slice(0, 120)}`),
  report,
}
