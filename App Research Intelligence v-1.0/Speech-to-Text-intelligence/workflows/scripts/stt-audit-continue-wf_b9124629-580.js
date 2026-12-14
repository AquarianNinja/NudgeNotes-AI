export const meta = {
  name: 'stt-audit-continue',
  description: 'Continue interrupted audit fix/re-review stages from saved verifier findings',
  phases: [
    { title: 'Fix', detail: 'apply evidence-backed corrections; resume from any partial edits' },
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
Specification: c:\\GitHub Repos\\NudgeNotes-AI\\Meeting Research.md (§10 auditor role, §17 review stages, §18 evidence tiers).
Web access notes: WebSearch may fail with a proxy error. If so use WebFetch on official URLs, the Hugging Face API (https://huggingface.co/api/models/<repo>), raw GitHub files, the arXiv API, or a Bing/DuckDuckGo HTML results page purely for discovery. A corporate web filter blocks some sites — never try to circumvent it; mark such items unverifiable. If the network is briefly unreachable, wait and retry rather than giving up.
Rules: do not accept a claim because a research agent wrote it; do not reject one without evidence. "Unverifiable" is a legitimate verdict. Never fabricate. Do not write application code.
Severity: critical = fabricated/incorrect model identity, wrong licence/commercial-use status, wrong lifecycle, or an error that would change a ranking/recommendation; important = materially wrong number, price, date, limit or policy; minor = missing caveat, imprecise wording, small numeric slip.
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

const results = await pipeline(
  args.workstreams,
  (ws) => ws.skipFix ? Promise.resolve({ summary: ws.fixSummary || '(fix stage completed earlier; see disposition log)' }) : agent(
    `${COMMON}
ROLE: FIXER for workstream ${ws.code} — ${ws.title} (receiving-code-review discipline: evaluate each finding on its evidence; do not blindly accept).
IMPORTANT — RESUMED TASK: an earlier fixer for this workstream was interrupted by a network outage after possibly editing some files. Before applying anything, inspect the current state of the files (and ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md if it exists) to see what is already corrected; do NOT apply a correction twice, do NOT renumber ids, and finish the remaining findings.
Files you may edit (and only these):
  ${filesList(ws)}
  ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md   (create/complete; your audit disposition log)
The independent verifiers' findings (3 lenses) are in ${ROOT}\\data\\audit\\${ws.code}-findings.json (keys: verifier_stats, findings[]; each finding has finding_id, severity, lens, location, claim, issue_type, verdict, evidence, evidence_url, proposed_correction). Read the whole file first.
For EACH finding decide a disposition:
- APPLIED: the evidence is convincing → correct the report text and data files (models JSON fields, benchmark CSV rows — fix value/tier/notes or delete an unsupported row, sources CSV). Keep ids stable. If a record is fabricated remove it and note the removal. If a model is retired/deprecated set lifecycle and deprecation_notes rather than deleting it.
- REJECTED-WITH-EVIDENCE: you re-checked the source yourself and the original claim stands → explain with URL.
- UNRESOLVED: evidence insufficient either way → add an explicit caveat ("Not Independently Verified" / "conflicting sources: …") in the report and relevant data field/notes.
For critical findings you MUST re-check the evidence URL yourself before applying or rejecting. Write the disposition log incrementally (table row per finding as you go) so progress survives interruption.
After edits: confirm the JSON parses and both CSVs keep the exact headers from the brief with consistent column counts (short python -I check).
Add a section "## Audit corrections (WS10, ${DATE})" at the end of the workstream report summarising what changed (if one exists, update it).
The log ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md must contain: verifier statistics, a table of every finding (id, severity, lens, location, claim, verdict, disposition, evidence URL, change made), and a list of open items.
Return a concise plain-text summary (≤200 words) of dispositions and any open critical items.`,
    { label: `fix:${ws.code}`, phase: 'Fix', agentType: 'general-purpose' },
  ).then(summary => ({ summary })),
  (fix, ws) => agent(
    `${COMMON}
ROLE: RE-REVIEWER for workstream ${ws.code} — ${ws.title}. A fixer applied audit corrections. Your job is a scoped re-review of those fixes (not a fresh audit).
Read ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md (the disposition log), the "Audit corrections" section of the report, the verifier findings in ${ROOT}\\data\\audit\\${ws.code}-findings.json (if present), and the edited data files:
  ${filesList(ws)}
Fixer summary: ${fix ? fix.summary : '(fixer returned nothing — treat all findings as unresolved)'}
Check: (1) every APPLIED item is reflected consistently in the report AND the data files; (2) every REJECTED item's justification holds — re-check critical ones against the URL; (3) no regression (broken JSON/CSV, deleted valid data, renumbered ids, new unsourced claims); (4) critical findings are not left open without a caveat. Validate files: JSON parses; CSV headers exactly match the brief; consistent column counts (python -I checks). Small mechanical problems introduced by the fixer you may fix and say so; otherwise report them.
Append a "## Re-review verdict" section to ${ROOT}\\workstreams\\WS10-audit\\${ws.code}.md. Return the structured result.`,
    { label: `rereview:${ws.code}`, phase: 'Re-review', schema: REREVIEW_SCHEMA, agentType: 'general-purpose' },
  ),
)
return results.filter(Boolean)