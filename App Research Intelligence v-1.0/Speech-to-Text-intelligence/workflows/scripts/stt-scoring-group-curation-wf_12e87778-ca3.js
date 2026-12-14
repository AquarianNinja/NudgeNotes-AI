export const meta = {
  name: 'stt-scoring-group-curation',
  description: 'Curate comparable benchmark groups per evaluator family, then close coverage gaps and adversarially review them',
  phases: [
    { title: 'Curate', detail: 'one curator per evaluator family writes groups' },
    { title: 'Coverage', detail: 'critic lists uncovered benchmark keys and adds groups or documents exclusions' },
    { title: 'Review', detail: 'adversarial review of groups: comparability, double counting, relevance levels' },
  ],
}
const ROOT = args.root
const DATE = args.date
const COMMON = `
You are part of the scoring-design stage of a speech-to-text research programme for an AI meeting-notes app.
Root directory: ${ROOT}   Today is ${DATE}.
READ FIRST, completely: ${ROOT}\\workstreams\\_SCORING-BRIEF.md (rules for comparison groups, relevance levels, tags, validation commands) and skim ${ROOT}\\workstreams\\_AGENT-BRIEF.md §2 (integrity rules).
Data: ${ROOT}\\data\\model-benchmarks.csv (merged benchmark rows), ${ROOT}\\data\\model-catalog.json (catalogued models), ${ROOT}\\data\\scoring\\boards.json (boards, eligibility) and ${ROOT}\\data\\scoring\\groups\\_board-criteria.json (which tags feed which board criterion — read it so your tags land where intended). Source reports: ${ROOT}\\workstreams\\WS*.md explain how rows were collected (consult them when a condition/normaliser is unclear). All python must run as: python -I <script> (the -I flag is mandatory). Use the standard library only. Scratch files go to %TEMP%\\scoring-<family>, never inside ${ROOT}.
You may be resumed after an interruption: if your output file already exists, load it, validate it and continue rather than starting over. Write incrementally.
Never invent data. A group must select only rows that really are mutually comparable (same evaluator, dataset/subset, metric definition, normaliser, configuration). When in doubt, split the group or leave the rows out and say why.
`
const SUMMARY_SCHEMA = {
  type: 'object',
  properties: {
    family: { type: 'string' },
    file: { type: 'string' },
    groups_created: { type: 'integer' },
    groups_by_tag: { type: 'object', additionalProperties: { type: 'integer' } },
    rows_covered: { type: 'integer' },
    excluded_evidence: { type: 'array', items: { type: 'string' }, description: 'rows/keys deliberately left out, each with the reason' },
    open_doubts: { type: 'array', items: { type: 'string' } },
    check_clean: { type: 'boolean', description: 'derive_scores.py --check reports no problem concerning your groups' },
  },
  required: ['family', 'file', 'groups_created', 'groups_by_tag', 'rows_covered', 'excluded_evidence', 'open_doubts', 'check_clean'],
}
async function retry(label, fn, tries) {
  for (let i = 1; i <= tries; i++) {
    try { const r = await fn(i); if (r) return r; log(`${label}: attempt ${i}/${tries} returned nothing`) }
    catch (e) { log(`${label}: attempt ${i}/${tries} failed: ${String(e && e.message || e).slice(0, 120)}`) }
  }
  return null
}

phase('Curate')
const curated = await parallel(args.families.map(f => () => retry(`curate:${f.key}`, (i) => agent(`${COMMON}
ROLE: GROUP CURATOR for the evaluator family "${f.key}" (attempt ${i}).
Your family: ${f.scope}
Evaluator filter (a regex over the CSV column "evaluator"; you are responsible for exactly the rows it selects, nobody else touches them): ${f.evaluators}
Output file (yours alone): ${ROOT}\\data\\scoring\\groups\\${f.key}.json — JSON object {"groups": [...]} in the schema of the scoring brief.
Method: (1) run \`python -I scripts/derive_scores.py --inventory\` from ${ROOT} and read data\\scoring\\derived\\benchmark-inventory.csv rows whose evaluator matches your filter; also look at the raw rows for conditions (the inventory truncates). (2) decide which keys are mutually comparable groups and which board criteria they should feed (tags); assign the meeting-relevance level from what the dataset is. (3) write the groups, then validate each with --preview and --check as described in the brief; fix what they report. (4) look at the preview for outliers and explain or exclude them. (5) record every deliberately excluded key in your summary.
Focus guidance: ${f.guidance}
Return the structured summary.`,
  { label: `curate:${f.key}`, phase: 'Curate', schema: SUMMARY_SCHEMA, agentType: 'general-purpose' }), 3)))

phase('Coverage')
const done = curated.filter(Boolean)
log(`curators finished: ${done.length}/${args.families.length}`)
const coverage = await retry('coverage', (i) => agent(`${COMMON}
ROLE: COVERAGE CRITIC (attempt ${i}). The family curators wrote ${ROOT}\\data\\scoring\\groups\\*.json (families: ${args.families.map(f => f.key).join(', ')}). Curator summaries (JSON): ${JSON.stringify(done).slice(0, 6000)}
Task: (1) run \`python -I scripts/derive_scores.py --uncovered\` and read data\\scoring\\derived\\uncovered.csv — benchmark keys with ≥3 catalogued models that no group selects. For each key decide: add a group (write it to ${ROOT}\\data\\scoring\\groups\\zz-coverage.json — your file alone), or document why it must stay out (different task, composite duplicating components, price/hardware rows handled by tables, retired evidence, etc.). (2) run \`python -I scripts/derive_scores.py --overlaps\`: any row selected by two groups that share a tag is double counting — fix it by editing the offending family file (minimal edit to an include/exclude clause, noting it in your report) or the tags. (3) Ensure every tag used by data\\scoring\\groups\\_board-criteria.json has at least one contributing group, or report the gap with the evidence that is missing. Write ${ROOT}\\data\\scoring\\derived\\coverage-notes.md (decisions per key, remaining gaps). Return a ≤250-word summary.`,
  { label: 'coverage', phase: 'Coverage', agentType: 'general-purpose' }), 3)

phase('Review')
const REVIEW_SCHEMA = {
  type: 'object',
  properties: {
    reviewed_groups: { type: 'integer' }, defects_found: { type: 'integer' }, defects_fixed: { type: 'integer' },
    unresolved: { type: 'array', items: { type: 'string' } }, summary: { type: 'string' },
  },
  required: ['reviewed_groups', 'defects_found', 'defects_fixed', 'unresolved', 'summary'],
}
const reviews = await parallel(args.reviewSlices.map(sl => () => retry(`review:${sl.key}`, (i) => agent(`${COMMON}
ROLE: ADVERSARIAL GROUP REVIEWER (attempt ${i}) for group files: ${sl.files.join(', ')} (all in ${ROOT}\\data\\scoring\\groups\\). Try to break each group: run \`python -I scripts/derive_scores.py --groups data\\scoring\\groups --preview <group_id>\` for every group in your files and look for (a) rows that are not mutually comparable (different split/normaliser/configuration/delay/hardware/language hidden by a loose regex), (b) outlier values (e.g. a model 5× off its peers) caused by mismatched conditions, (c) wrong direction or unit, (d) wrong relevance level for what the dataset is, (e) wrong tag (e.g. a latency group tagged as speed, a read-speech group tagged farfield), (f) vendor-run (tier C) rows mixed with independent rows, (g) several hosting routes handled with "best" where "median" is right, (h) models appearing under two ids (alias duplicates) in one group, (i) composite and component double counting. Check conditions against the source report when unsure. FIX defects in the group files with minimal, targeted edits (note each in ${ROOT}\\data\\scoring\\derived\\group-review-${sl.key}.md, which you write incrementally); do not delete a group unless it is unsalvageable (then say why). Return the structured result.`,
  { label: `review:${sl.key}`, phase: 'Review', schema: REVIEW_SCHEMA, agentType: 'general-purpose' }), 3)))
return { curated: done.map(d => ({ family: d.family, groups: d.groups_created, clean: d.check_clean })), coverage: !!coverage, reviews: reviews.filter(Boolean) }