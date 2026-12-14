export const meta = {
  name: 'stt-workstream-audit',
  description: 'Adversarially audit completed speech-AI research workstreams (3 lenses), apply evidence-backed fixes, re-review',
  phases: [
    { title: 'Verify', detail: '3 independent lens verifiers per workstream re-check claims against live sources' },
    { title: 'Fix', detail: 'apply refuted/corrected findings to that workstream\'s files; record dispositions' },
    { title: 'Re-review', detail: 'scoped re-review of the fixes; file validity checks' },
  ],
}

const ROOT = args.root
const DATE = args.date

const COMMON = `
You are part of the independent research-audit stage (WS10) of a multi-agent speech-to-text research programme for an AI meeting-notes app.
Root directory: ${ROOT}
Today is ${DATE}. Training knowledge is stale (cutoff mid-2026) — never confirm or refute a current fact from memory; check a live public page.
Shared contract for all research outputs: ${ROOT}\\workstreams\\_AGENT-BRIEF.md (read sections 2 and 3: integrity rules, evidence tiers A/B/C/D, id conventions).
Specification: c:\\GitHub Repos\\NudgeNotes-AI\\Meeting Research.md (§10 auditor role, §17 review stages, §18 evidence tiers).
Web access notes: the WebSearch tool may fail with a proxy error in this environment. If it does, use WebFetch on official URLs directly, the Hugging Face API (https://huggingface.co/api/models/<repo>), raw GitHub files, the arXiv API (http://export.arxiv.org/api/query?search_query=...), or fetch a Bing/DuckDuckGo HTML results page purely for discovery. Record every URL you rely on.
Rules: do not accept a claim because a research agent wrote it; do not reject one without evidence. "Unverifiable" is a legitimate verdict — say what you tried. Never fabricate. Do not write application code.
Severity: critical = fabricated/incorrect model identity, wrong licence/commercial-use status, wrong lifecycle (e.g. retired model presented as available), or an error that would change a ranking/recommendation; important = materially wrong number, price, date, limit or policy that is not decision-changing alone; minor = missing caveat, imprecise wording, small numeric slip, formatting.
`

const LENSES = [
  {
    key: 'identity',
    focus: `LENS: IDENTITY, LIFECYCLE, AVAILABILITY AND CATEGORISATION.
Check: every model/system record's existence and exact name/API identifier/HF repo id/version; release dates; lifecycle (GA/preview/deprecated/retired + shutdown dates); whether it is callable/downloadable today; category conflation (dedicated ASR vs audio-LLM vs inference host vs runtime vs diarization vs speaker identification); duplicate records for the same underlying model inside this workstream; claims about native diarization, streaming, word timestamps and language counts. Verify ALL model/system identities if there are ≤45 records, otherwise all records marked high/medium confidence plus a 50% sample of the rest. Give extra scrutiny to anything released or changed after mid-2025 (most likely to be stale or hallucinated) and to every deprecation/shutdown claim.`,
  },
  {
    key: 'numbers',
    focus: `LENS: NUMERICAL CLAIMS AND BENCHMARK TRACEABILITY.
Check at least 30 numerical claims (or all if fewer), prioritising: numbers in the report's headline findings/summary, numbers attached to top-shortlisted models, and any comparison used to say one model beats another. For each, trace to the original source and confirm value, dataset + subset, metric, normalisation, evaluator, model revision, hardware/conditions, date and evidence tier. Flag: values not present at the cited URL, wrong tier (vendor numbers labelled independent), incompatible comparisons (different datasets/normalisers/scoring collars pooled), misleading averages, batch throughput presented as live latency, unit/conversion errors (e.g. per-minute→per-hour), and rows in the benchmarks CSV whose source_id does not support them. Spot-check at least 25 random rows of the benchmarks CSV in addition to headline claims.`,
  },
  {
    key: 'commercial',
    focus: `LENS: COMMERCIAL, LEGAL, PRIVACY AND PLATFORM FACTS.
Check: list prices and pricing units (and conversions to USD/hour), free tiers, diarization or feature surcharges, file/duration limits, rate limits, regions/data residency, data-retention and training-use policies, zero-retention options, BYOK feasibility and ToS restrictions on key sharing, licences of weights and code (read the licence/model card itself — is commercial use and redistribution really allowed? gated access?), and — where this workstream covers them — platform capture rules (iOS/Android/macOS/Windows/browser) and consent/legal statements (check they are hedged as not legal advice and match primary sources). Verify at least 25 such claims (or all if fewer), prioritising the ones a product team would act on.`,
  },
]

const FINDINGS_SCHEMA = {
  type: 'object',
  properties: {
    workstream: { type: 'string' },
    lens: { type: 'string' },
    claims_checked: { type: 'integer' },
    confirmed_count: { type: 'integer' },
    findings: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          finding_id: { type: 'string' },
          severity: { type: 'string', enum: ['critical', 'important', 'minor'] },
          location: { type: 'string', description: 'file + section / record model_id + field / CSV row id' },
          claim: { type: 'string' },
          issue_type: { type: 'string', enum: ['fabricated', 'incorrect', 'outdated', 'deprecated', 'duplicate', 'unsupported', 'misleading-comparison', 'wrong-tier', 'missing-source', 'license', 'pricing', 'privacy', 'category-conflation', 'platform', 'other'] },
          verdict: { type: 'string', enum: ['refuted', 'corrected', 'unverifiable', 'confirmed-with-caveat'] },
          evidence: { type: 'string' },
          evidence_url: { type: 'string' },
          proposed_correction: { type: 'string' },
        },
        required: ['finding_id', 'severity', 'location', 'claim', 'issue_type', 'verdict', 'evidence', 'proposed_correction'],
      },
    },
    confirmed_samples: {
      type: 'array',
      items: { type: 'object', properties: { claim: { type: 'string' }, evidence_url: { type: 'string' } }, required: ['claim'] },
    },
    notes: { type: 'string' },
  },
  required: ['workstream', 'lens', 'claims_checked', 'confirmed_count', 'findings', 'notes'],
}

const REREVIEW_SCHEMA = {
  type: 'object',
  properties: {
    workstream: { type: 'string' },
    findings_total: { type: 'integer' },
    critical: { type: 'integer' },
    important: { type: 'integer' },
    minor: { type: 'integer' },
    applied: { type: 'integer' },
    rejected_with_evidence: { type: 'integer' },
    unresolved: { type: 'integer' },
    fixes_verified: { type: 'boolean' },
    files_valid: { type: 'boolean' },
    open_critical: { type: 'array', items: { type: 'string' } },
    regressions: { type: 'array', items: { type: 'string' } },
    summary: { type: 'string' },
  },
  required: ['workstream', 'findings_total', 'critical', 'important', 'minor', 'applied', 'rejected_with_evidence', 'unresolved', 'fixes_verified', 'files_valid', 'open_critical', 'regressions', 'summary'],
}

function filesList(ws) {
  return ws.files.map(f => `${ROOT}\\${f}`).join('\n  ')
}

const results = await pipeline(
  args.workstreams,
  // Stage 1: three independent lens verifiers (barrier only within this workstream)
  (ws) => parallel(LENSES.map(lens => () => agent(
    `${COMMON}
WORKSTREAM UNDER AUDIT: ${ws.code} — ${ws.title}
Files produced by that workstream (read the report fully; read the data files as needed):
  ${filesList(ws)}
${lens.focus}

Work method: (1) list the claims you will check before checking them; (2) verify each against live primary sources; (3) record every non-confirmed claim as a finding with evidence; (4) record a sample of confirmed claims with URLs.
Write your raw results incrementally to ${ROOT}\\data\\audit\\${ws.code}-${lens.key}.json (create the folder if needed) as you go, so progress survives interruption. Do NOT edit the workstream's own files — a separate fixer applies corrections.
Return the structured result.`,
    { label: `verify:${ws.code}:${lens.key}`, phase: 'Verify', schema: FINDINGS_SCHEMA, agentType: 'general-purpose' },
  ))).then(r => r.filter(Boolean)),
  // Stage 2: fixer applies evidence-backed corrections to this workstream's files only
  (lensResults, ws) => {
    const findings = lensResults.flatMap(r => (r.findings || []).map(f => ({ ...f, lens: r.lens })))
    const stats = lensResults.map(r => `${r.lens}: checked ${r.claims_checked}, confirmed ${r.confirmed_count}, findings ${(r.findings || []).length}`).join('; ')
    return agent(
      `${COMMON}
ROLE: FIXER for workstream ${ws.code} — ${ws.title} (receiving-code-review discipline: evaluate each finding on its evidence; do not blindly accept).
Files you may edit (and only these):
  ${filesList(ws)}
  ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md   (create; your audit disposition log)
Independent verifiers produced ${findings.length} findings (${stats}). Findings JSON:
${JSON.stringify(findings, null, 1)}

For EACH finding decide a disposition:
- APPLIED: the evidence is convincing → correct the report text and the data files (models JSON fields, benchmark CSV rows — fix value/tier/notes or delete a row that is unsupported, sources CSV). Keep ids stable; never renumber. If a record is fabricated, remove it and note the removal. If a model is retired/deprecated, set lifecycle and deprecation_notes accordingly rather than deleting it.
- REJECTED-WITH-EVIDENCE: you re-checked the source yourself and the original claim stands → explain with URL.
- UNRESOLVED: evidence insufficient either way → add an explicit caveat ("Not Independently Verified" / "conflicting sources: …") in the report and the relevant data field/notes.
For critical findings you MUST re-check the evidence URL yourself before applying or rejecting.
After edits: confirm the JSON parses and both CSVs keep the exact headers from the brief with consistent column counts (you may run a short python -I -c check).
Add a section "## Audit corrections (WS10, ${DATE})" at the end of the workstream report summarising what changed.
Write ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md containing: verifier statistics, a table of every finding (id, severity, lens, location, claim, verdict, disposition, evidence URL, change made), and a list of open items.
Return a concise plain-text summary (≤200 words) of dispositions and any open critical items.`,
      { label: `fix:${ws.code}`, phase: 'Fix', agentType: 'general-purpose' },
    ).then(summary => ({ summary, findingsCount: findings.length }))
  },
  // Stage 3: scoped re-review of the fixes
  (fix, ws) => agent(
    `${COMMON}
ROLE: RE-REVIEWER for workstream ${ws.code} — ${ws.title}. A fixer just applied audit corrections. Your job is a scoped re-review of those fixes (not a fresh audit).
Read ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md (the disposition log), the "Audit corrections" section of the report, and the edited data files:
  ${filesList(ws)}
Fixer summary: ${fix ? fix.summary : '(fixer returned nothing — treat all findings as unresolved)'}
Check: (1) every APPLIED item is actually reflected consistently in the report AND the data files; (2) every REJECTED item's justification holds — re-check critical ones against the URL; (3) no regression was introduced (broken JSON/CSV, deleted valid data, renumbered ids, new unsourced claims); (4) critical findings are not left open without a caveat. Validate files: JSON parses; CSV headers exactly match the brief; consistent column counts (run python -I checks). If you find a small mechanical problem (e.g. a malformed CSV row the fixer introduced) you may fix it and say so; otherwise report it.
Append a "## Re-review verdict" section to ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md. Return the structured result.`,
    { label: `rereview:${ws.code}`, phase: 'Re-review', schema: REREVIEW_SCHEMA, agentType: 'general-purpose' },
  ),
)

return results.filter(Boolean)
