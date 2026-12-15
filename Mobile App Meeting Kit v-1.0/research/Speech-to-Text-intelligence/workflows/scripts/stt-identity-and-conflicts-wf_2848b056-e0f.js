export const meta = {
  name: 'stt-identity-and-conflicts',
  description: 'Adjudicate duplicate records, orphan benchmark ids and cross-workstream field conflicts, verify adversarially, then re-merge',
  phases: [
    { title: 'Adjudicate', detail: '3 dedupe batches + 2 orphan batches + 3 conflict shards in parallel' },
    { title: 'Verify', detail: 'adversarial identity reviewer and conflict reviewer' },
    { title: 'Merge', detail: 'final merge, post-merge conflicts, residual report' },
  ],
}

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

const CTX = (label, attempt) => `You are part of the data-reconciliation stage of an evidence-based speech-to-text research programme for an AI meeting-notes app.
Root: ${ROOT}  ·  Date: ${DATE}
Contract: ${ROOT}\\workstreams\\_AGENT-BRIEF.md — read sections 2 and 3 (integrity rules, evidence tiers, id conventions, record schema and category taxonomy). Every claim needs a source id; never invent facts; unknown stays unknown.
Use python -I for scripts. Keep scratch files under %TEMP%\\stt-${label} (never inside the repo) and delete that folder at the end. curl needs --ssl-no-revoke on this machine. Some vendor sites are blocked by a corporate filter (HTTP 503 or curl exit 35): record "not re-verified (blocked)" rather than guessing.
Do NOT run scripts/merge_data.py and do NOT edit data/model-catalog.json, data/model-benchmarks.csv, data/source-registry.csv or any existing data/partials/* file — other agents are reading them concurrently. Write only the files assigned to you.
How the merge works: scripts/merge_data.py builds the catalog from data/partials/*-models.json, *-benchmarks.csv and *-sources.csv. It applies aliases from data/model-aliases.json + data/aliases/*.json (format {"aliases": {"variant_id": "canonical_id"}}; chains are followed; an aliased record is merged into the canonical one, the first non-empty field wins and conflicts are logged), field overrides from data/catalog-overrides.json + data/overrides/*.json (format {"model_id": {"field": value}}; replaces the field wholesale; later files win), and row re-keys from data/benchmark-rekeys.csv + data/rekeys/*.csv (header benchmark_id,new_model_id,note).
Read-only inputs (current merged state): data/model-catalog.json (records under "models"; large — slice it with python), data/model-benchmarks.csv, data/source-registry.csv, data/reconcile/conflicts.json, data/reconcile/alias-verdicts.json, data/merge-report.md, data/reconcile/dedupe-candidates.csv, data/reconcile/orphan-candidates.csv.
${attempt > 1 ? `THIS IS ATTEMPT ${attempt}: an earlier attempt was interrupted (network failure) and may already have written some of your files. Inspect them first, keep what is correct, and continue; never duplicate entries.` : ''}`

const DEDUPE_SCHEMA = { type: 'object', properties: {
  batch: { type: 'string' },
  decisions: { type: 'array', items: { type: 'object', properties: {
    ids: { type: 'array', items: { type: 'string' } },
    decision: { type: 'string', enum: ['same', 'distinct', 'route-fix', 'partial', 'mixed', 'uncertain'] },
    canonical: { type: 'string' }, aliases: { type: 'array', items: { type: 'string' } },
    reason: { type: 'string' }, evidence: { type: 'string' } }, required: ['ids', 'decision', 'reason'] } },
  files_written: { type: 'array', items: { type: 'string' } }, summary: { type: 'string' } },
  required: ['batch', 'decisions', 'files_written', 'summary'] }

const ORPHAN_SCHEMA = { type: 'object', properties: {
  batch: { type: 'string' },
  decisions: { type: 'array', items: { type: 'object', properties: {
    orphan_id: { type: 'string' }, rows: { type: 'integer' },
    decision: { type: 'string', enum: ['alias', 'rekey', 'new-record', 'leave', 'uncertain'] },
    target: { type: 'string' }, verification_status: { type: 'string' }, reason: { type: 'string' }, evidence: { type: 'string' } },
    required: ['orphan_id', 'decision', 'reason'] } },
  new_records: { type: 'integer' }, files_written: { type: 'array', items: { type: 'string' } }, summary: { type: 'string' } },
  required: ['batch', 'decisions', 'new_records', 'files_written', 'summary'] }

const CONFLICT_SCHEMA = { type: 'object', properties: {
  shard: { type: 'string' }, models_done: { type: 'integer' }, conflicts_decided: { type: 'integer' }, fields_overridden: { type: 'integer' },
  high_impact: { type: 'array', items: { type: 'object', properties: {
    model_id: { type: 'string' }, field: { type: 'string' }, final_value: { type: 'string' }, reason: { type: 'string' }, source_ids: { type: 'string' } },
    required: ['model_id', 'field', 'final_value', 'reason'] } },
  unresolved: { type: 'array', items: { type: 'string' } }, files_written: { type: 'array', items: { type: 'string' } }, summary: { type: 'string' } },
  required: ['shard', 'models_done', 'conflicts_decided', 'fields_overridden', 'high_impact', 'unresolved', 'files_written', 'summary'] }

const VERIFY_SCHEMA = { type: 'object', properties: {
  track: { type: 'string' }, checked: { type: 'integer' },
  refuted: { type: 'array', items: { type: 'object', properties: {
    item: { type: 'string' }, problem: { type: 'string' }, fix_applied: { type: 'boolean' } }, required: ['item', 'problem', 'fix_applied'] } },
  verdict: { type: 'string', enum: ['PASS', 'PASS-WITH-FIXES', 'FAIL'] }, summary: { type: 'string' } },
  required: ['track', 'checked', 'refuted', 'verdict', 'summary'] }

const MERGE_SCHEMA = { type: 'object', properties: {
  stats: { type: 'object', properties: {
    models: { type: 'integer' }, cloud_verified_not_retired: { type: 'integer' }, local_verified: { type: 'integer' },
    benchmark_rows: { type: 'integer' }, rekeys_applied: { type: 'integer' }, orphan_rows: { type: 'integer' }, orphan_ids: { type: 'integer' },
    conflicts_total: { type: 'integer' }, route_duplicates: { type: 'integer' }, name_duplicates: { type: 'integer' }, excluded_records: { type: 'integer' } } },
  postmerge_overrides: { type: 'integer' }, derive_check: { type: 'string' },
  remaining_issues: { type: 'array', items: { type: 'string' } }, summary: { type: 'string' } },
  required: ['stats', 'postmerge_overrides', 'remaining_issues', 'summary'] }

const dedupePrompt = (b) => (attempt) => `${CTX('dedupe-' + b.key, attempt)}

TASK: adjudicate candidate duplicate catalog records — batch ${b.key}. The pairs come from scripts/dedupe_candidates.py (data/reconcile/dedupe-candidates.csv); they are string-similarity leads, not facts. Your components (each is a set of ids that might refer to the same underlying model):
${b.components.map((c, i) => `  ${i + 1}. ${c.join(', ')}`).join('\n')}

For each component (split it into sub-groups where needed) decide:
- same: one underlying model (same weights, or the same vendor API model version). A different host/endpoint of the same model is a route, not a record. Choose the canonical id by the brief's convention (lower-case HF repo id for open weights; vendor/api-model-name for APIs; the id the vendor uses today; prefer the official-verified record) and alias every other id to it.
- distinct: different models — e.g. size variants, v2 vs v3, English-only vs multilingual, a forced aligner vs an ASR model, a batch and a realtime product that are documented as different models, different teams' challenge systems. Keep separate.
- route-fix: the records are distinct but one carries a route of the other (see data/reconcile/conflicts.json["route_duplicates"]). Write an override of that record's "routes" list with the wrong route removed (copy every other route object exactly).
- partial: some benchmark rows filed under one id belong to another (e.g. a leaderboard label whose meaning changed by run date) → list those benchmark_ids in your rekeys file.
- mixed / uncertain: explain; when uncertain keep records separate and say what evidence would settle it.
Check the records' fields and source_ids, the benchmark rows (evaluator, dates, model_revision, notes) and — for any merge that touches a model with benchmark rows or prices — the official page. A product name is not a model (earlier analysis: Coval's "grok-stt" rows measure grok-voice-transcribe-2.0 — verify). Vendor-equivalent namespaces: aws=amazon, azure=microsoft, xai=spacexai, facebook=meta, usefulsensors=moonshine-ai, mistral=mistralai. Note: data/model-aliases.json already holds 27 confirmed aliases; do not contradict them without evidence.
Also sweep the catalog within the vendors of your components for duplicates the candidate list missed, and add them.

Write exactly these files (create directories if needed):
  ${ROOT}\\data\\aliases\\dedupe-${b.key}.json   {"aliases": {variant: canonical}, "_note": "WS12 dedupe batch ${b.key}, ${DATE}"}
  ${ROOT}\\data\\rekeys\\dedupe-${b.key}.csv     header benchmark_id,new_model_id,note (header only if none)
  ${ROOT}\\data\\overrides\\dedupe-${b.key}.json {"model_id": {"field": value}} — route fixes, or fields of the canonical record that must change because of the merge; {} if none
  ${ROOT}\\data\\reconcile\\dedupe-${b.key}.md   one table row per decision: ids | decision | canonical | reason | evidence (source ids / URLs)
Return the structured result.`

const orphanPrompt = (b) => (attempt) => `${CTX('orphans-' + b.key, attempt)}

TASK: resolve benchmark rows whose model_id has no catalog record ("orphans") — batch ${b.key}. Orphan ids (row counts): ${b.ids.join('; ')}.
data/reconcile/orphan-candidates.csv lists each orphan's evaluators and the 4 most similar catalog ids (string similarity only). Decide for each orphan:
- alias: the same underlying model as an existing catalog id (verify with the evaluator page / run date / configuration and the record) → aliases file.
- rekey: only some rows map to an existing id (e.g. by run date) → rekeys file.
- new-record: a real, distinct model or product with no record. Write a complete record (same keys as the records in data/partials/WS11-cloud2b-models.json; unknown where not known; routes with prices only if an official page states them) into ${ROOT}\\data\\partials\\WS12-orphans${b.key}-models.json (a JSON list) and its sources into ${ROOT}\\data\\partials\\WS12-orphans${b.key}-sources.csv (same header as other *-sources.csv; ids S-WS12ORPH${b.key}-001…). verification_status "official-verified" only if an official vendor/developer page confirms the model id; "leaderboard-only" if only a leaderboard/paper names it. Never guess prices or capabilities. Lifecycle matters: preview/experimental models may already be shut down.
- leave: not a model (aggregate, an "unspecified" version that cannot be pinned, a paper's anonymous variant, challenge participants) → remains an orphan; such rows are never ranked. Say why.
- uncertain.
Priority by row count. Hints: the catalog has google/gemini-3-pro and google/gemini-transcribe-live-1 — check whether the orphan labels are the same model or a different snapshot. Some of these ids already appear in data/catalog "excluded_records" (verification not-found): keep them as leave unless you find the model.

Write exactly these files (create directories if needed):
  ${ROOT}\\data\\aliases\\orphans-${b.key}.json  {"aliases": {...}, "_note": "WS12 orphans batch ${b.key}, ${DATE}"}
  ${ROOT}\\data\\rekeys\\orphans-${b.key}.csv    header benchmark_id,new_model_id,note
  ${ROOT}\\data\\partials\\WS12-orphans${b.key}-models.json and -sources.csv (only if you create records; "[]" and a header-only CSV otherwise)
  ${ROOT}\\data\\reconcile\\orphans-${b.key}.md  one row per orphan: id | rows | decision | target | reason | evidence
Return the structured result.`

const conflictPrompt = (s) => (attempt) => `${CTX('conflicts-' + s.key, attempt)}

TASK: resolve field conflicts between workstreams — shard ${s.key} (${s.n} conflicts) for these models: ${s.models.join(', ')}.
data/reconcile/conflicts.json["conflicts"][model_id] lists each conflict: field, kept (value now in the catalog), kept_from (workstream), other, from. The merge keeps the first non-empty value in file order, which is arbitrary, so decide each one on evidence:
1. Same fact, different wording: keep the clearer value. Free-text fields (notes, diarization_notes, deprecation_notes, hallucination_notes, strengths, weaknesses): write a merged text that keeps every distinct sourced fact (with its source id) and drops contradictions you resolved.
2. category follows the taxonomy in _AGENT-BRIEF.md (what the artefact IS). An ASR product that also offers diarization stays dedicated-asr (or audio-llm) with native_diarization "yes"; asr+diarization-service is for systems whose primary output is speaker-attributed transcripts from one joint model or pipeline (say which). WhisperX (m-bain/whisperx): decide between alignment / os-engine / asr+diarization-service and weights_available on the evidence (it is code that downloads third-party weights), and write the decision prominently in your log so the WS05 and WS06 texts can be reconciled later.
3. lifecycle describes the underlying model. For an open-weight model whose weights remain downloadable while a vendor's hosted API route is deprecated or shut down (e.g. Mistral's hosted Voxtral Mini 4B Realtime 2602: deprecated 2026-10-31, retires 2027-04-30; OpenAI whisper-1 = large-v2 API shutdown 2027-02-26), keep the record lifecycle for the weights and put the route deprecation into that route's text (price_notes / endpoint) and deprecation_notes; override "routes" only if needed and then copy every other route field exactly. For API-only models the lifecycle is the vendor's status.
4. license_weights / license_code / weights_available / openness / commercial_use: verify on the official model card or licence file (the HF API https://huggingface.co/api/models/<id> works with curl --ssl-no-revoke) and data/partials/WS09-licenses.csv; the most recent official text wins.
5. languages: use the official current list; if the two values are different scopes (supported vs benchmarked), keep the supported list and mention the other in notes. Keep the field's format and type.
6. name / developer / version / release_date / parameters / architecture / long_form / timestamps / batch / keyword_prompting: prefer the official vendor page or model card; if both are official and differ, use the newest and note the other.
7. confidence: set per the brief if you re-verified; otherwise the lower of the two.
Write ${ROOT}\\data\\overrides\\conflicts-${s.key}.json ({"model_id": {"field": value}}) with only the fields whose final value differs from the kept value (same JSON type as the original field), and ${ROOT}\\data\\reconcile\\conflict-resolutions-${s.key}.md with one line per conflict: model | field | decision (kept / other / merged / new) | final value (short) | evidence. Cite only source ids that exist in data/source-registry.csv or that you add to ${ROOT}\\data\\partials\\WS12-conflicts${s.key}-sources.csv (ids S-WS12CONF${s.key}-001…; same header as other *-sources.csv; header-only if none). Report category, lifecycle, licence, weights_available, commercial_use and language-count changes as high_impact.
Return the structured result.`

const identityVerifyPrompt = (dres, ores) => (attempt) => `${CTX('identity-review', attempt)}

TASK: adversarial review of the identity decisions just made (you may edit the files listed below to fix errors; log every edit).
Files: data/aliases/dedupe-{A,B,C}.json, data/rekeys/dedupe-{A,B,C}.csv, data/overrides/dedupe-{A,B,C}.json, data/reconcile/dedupe-{A,B,C}.md, data/aliases/orphans-{A,B}.json, data/rekeys/orphans-{A,B}.csv, data/partials/WS12-orphans{A,B}-models.json and -sources.csv, data/reconcile/orphans-{A,B}.md.
Agent summaries: ${JSON.stringify([...dres, ...ores].map(r => r ? { batch: r.batch, summary: (r.summary || '').slice(0, 1200) } : null))}
Checks:
1. Try to refute EVERY "same"/"alias" decision that merges models with benchmark rows or prices, and every new record (identity, id string, verification_status, lifecycle, prices). Re-open official pages where needed. Sample at least a third of "distinct"/"leave" decisions.
2. Across all alias files together: no cycles, no id aliased to two different canonicals, no alias whose target is neither a catalog id nor another alias target, no alias that contradicts data/model-aliases.json without a logged reason. Canonical ids follow the brief's convention.
3. New records: valid JSON list, every schema key present, enums valid, source ids resolve to the new sources CSV or data/source-registry.csv; sources CSV parses with the standard header.
4. Overrides: route lists copied exactly except the intended change; valid JSON.
Write data/reconcile/identity-review.md (method, each refuted item and the fix). Return the structured result (track "identity").`

const conflictVerifyPrompt = (cres) => (attempt) => `${CTX('conflict-review', attempt)}

TASK: adversarial review of the field-conflict resolutions just made (you may edit the files to fix errors; log every edit).
Files: data/overrides/conflicts-{A,B,C}.json, data/reconcile/conflict-resolutions-{A,B,C}.md, data/partials/WS12-conflicts{A,B,C}-sources.csv. Original conflicts: data/reconcile/conflicts.json.
Agent summaries: ${JSON.stringify(cres.map(r => r ? { shard: r.shard, high_impact: r.high_impact, unresolved: r.unresolved } : null)).slice(0, 12000)}
Checks:
1. Re-verify EVERY category, lifecycle, licence/weights_available/openness/commercial_use and language-count decision against its cited source (open the URL); sample at least 20% of the other decisions.
2. Each override value has the same JSON type as the original field and keeps valid enum values; free-text merges keep the sourced facts of both sides; no new unsourced claim.
3. Consistency across shards (e.g. the same rule applied to all ASR-with-diarization products; WhisperX decision is explicit and justified).
4. Every conflict in conflicts.json for the 42 models has a line in one of the three logs.
Write data/reconcile/conflict-review.md. Return the structured result (track "conflicts").`

const mergePrompt = (summaries) => (attempt) => `You are the final merge step of the data-reconciliation stage of an evidence-based speech-to-text research programme. Root: ${ROOT}. Date: ${DATE}.
Contract: ${ROOT}\\workstreams\\_AGENT-BRIEF.md (sections 2–3). Use python -I. Scratch under %TEMP%\\stt-merge only. curl needs --ssl-no-revoke.
${attempt > 1 ? `THIS IS ATTEMPT ${attempt}: inspect files from the earlier attempt first and continue.` : ''}
Earlier steps wrote alias files (data/aliases/), row re-keys (data/rekeys/), overrides (data/overrides/), new partials (data/partials/WS12-*) and logs (data/reconcile/dedupe-*.md, orphans-*.md, conflict-resolutions-*.md, identity-review.md, conflict-review.md). Summaries: ${JSON.stringify(summaries).slice(0, 8000)}
Steps:
1. Validate every JSON/CSV file in data/aliases, data/rekeys, data/overrides and data/partials/WS12-* (parse them; fix syntax errors only).
2. Run: python -I scripts/merge_data.py  then  python -I scripts/dedupe_candidates.py. Read data/merge-report.md and data/reconcile/conflicts.json.
3. New conflicts created by the merges (models whose records were merged): resolve them with the same rules as the shard resolvers (see data/reconcile/conflict-resolutions-A.md for the rule set: wording → clearer value; free text → merged sourced facts; category per taxonomy, ASR with diarization stays dedicated-asr/audio-llm with native_diarization yes; lifecycle = the underlying model, route deprecations go to the route text; licences from official cards; languages from the current official list) into data/overrides/conflicts-postmerge.json and data/reconcile/conflict-resolutions-postmerge.md. Do not re-decide conflicts the shard logs already decided unless the merge changed them. Re-run the merge.
4. Check: remaining route duplicates and display-name duplicates (explain each that is legitimately distinct), orphan ids (each should be a documented "leave" or "uncertain"), records excluded, rows re-keyed, spec targets (cloud verified not retired ≥ 30; local verified ≥ 10).
5. Run: python -I scripts/derive_scores.py --check and summarise its problem list in one paragraph (missing scoring tables are expected).
6. Write data/reconcile/identity-and-conflicts-summary.md: final stats, what changed, links to every log, remaining issues.
Return the structured result.`

phase('Adjudicate')
const [identity, conflicts] = await parallel([
  async () => {
    const res = await parallel([
      ...args.dedupe.map(b => () => withRetry(`dedupe:${b.key}`, 'Adjudicate', dedupePrompt(b), DEDUPE_SCHEMA)),
      ...args.orphans.map(b => () => withRetry(`orphans:${b.key}`, 'Adjudicate', orphanPrompt(b), ORPHAN_SCHEMA)),
    ])
    const dres = res.slice(0, args.dedupe.length)
    const ores = res.slice(args.dedupe.length)
    const review = await withRetry('verify:identity', 'Verify', identityVerifyPrompt(dres, ores), VERIFY_SCHEMA)
    return { dedupe: dres, orphans: ores, review }
  },
  async () => {
    const cres = await parallel(args.conflicts.map(s => () => withRetry(`conflicts:${s.key}`, 'Adjudicate', conflictPrompt(s), CONFLICT_SCHEMA)))
    const review = await withRetry('verify:conflicts', 'Verify', conflictVerifyPrompt(cres), VERIFY_SCHEMA)
    return { shards: cres, review }
  },
])

phase('Merge')
const summaries = {
  dedupe: (identity?.dedupe || []).map(r => r && { batch: r.batch, summary: (r.summary || '').slice(0, 600) }),
  orphans: (identity?.orphans || []).map(r => r && { batch: r.batch, new_records: r.new_records, summary: (r.summary || '').slice(0, 600) }),
  identity_review: identity?.review && { verdict: identity.review.verdict, summary: (identity.review.summary || '').slice(0, 800) },
  conflicts: (conflicts?.shards || []).map(r => r && { shard: r.shard, decided: r.conflicts_decided, overridden: r.fields_overridden, unresolved: r.unresolved }),
  conflict_review: conflicts?.review && { verdict: conflicts.review.verdict, summary: (conflicts.review.summary || '').slice(0, 800) },
}
const merge = await withRetry('merge', 'Merge', mergePrompt(summaries), MERGE_SCHEMA)
const missing = [
  ...(identity?.dedupe || []).map((r, i) => r ? null : `dedupe:${args.dedupe[i].key}`),
  ...(identity?.orphans || []).map((r, i) => r ? null : `orphans:${args.orphans[i].key}`),
  ...(conflicts?.shards || []).map((r, i) => r ? null : `conflicts:${args.conflicts[i].key}`),
  identity?.review ? null : 'verify:identity', conflicts?.review ? null : 'verify:conflicts', merge ? null : 'merge',
].filter(Boolean)
if (missing.length) log(`Steps without a result: ${missing.join(', ')}`)
return { summaries, identity_review: identity?.review, conflict_review: conflicts?.review, merge, missing }
