export const meta = {
  name: 'stt-scoring-tables',
  description: 'Fill the scoring tables and checklists (prices, integration, language coverage, streaming attribution, diarization compute) in developer shards, then verify each table adversarially',
  phases: [
    { title: 'Fill', detail: 'one agent per developer shard writes its rows of every table its models need' },
    { title: 'Verify', detail: 'one adversarial reviewer per table family across all shards' },
  ],
}
// Launch:  Workflow({scriptPath: '<root>/workflows/scripts/stt-scoring-tables.js', args: {root, date, shards}})
// where shards = [{key, developers, n}] for each shard of data/scoring/tables/_plan.json (from python -I scripts/plan_table_shards.py);
// each fill agent reads its own model/table list from _plan.json (keeps the args small)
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

const FILL_SCHEMA = { type: 'object', properties: {
  shard: { type: 'string' },
  rows_written: { type: 'object', additionalProperties: { type: 'integer' } },
  models_skipped: { type: 'array', items: { type: 'object', properties: { model_id: { type: 'string' }, table: { type: 'string' }, reason: { type: 'string' } }, required: ['model_id', 'table', 'reason'] } },
  high_impact: { type: 'array', items: { type: 'string' } },
  summary: { type: 'string' } },
  required: ['shard', 'rows_written', 'models_skipped', 'high_impact', 'summary'] }

const VERIFY_SCHEMA = { type: 'object', properties: {
  family: { type: 'string' }, rows_checked: { type: 'integer' }, rows_changed: { type: 'integer' },
  problems: { type: 'array', items: { type: 'string' } },
  verdict: { type: 'string', enum: ['PASS', 'PASS-WITH-FIXES', 'FAIL'] }, summary: { type: 'string' } },
  required: ['family', 'rows_checked', 'rows_changed', 'problems', 'verdict', 'summary'] }

const CTX = (label, attempt) => `You are part of the scoring stage of an evidence-based speech-to-text research programme for an AI meeting-notes app.
Root: ${ROOT}  ·  Date: ${DATE}
Authoritative rules: ${ROOT}\\workstreams\\_SCORING-BRIEF.md section 5 (table headers, exact checklist item names, rubrics, price definition) — read it fully before writing. Integrity rules and evidence tiers: ${ROOT}\\workstreams\\_AGENT-BRIEF.md sections 2–3. Data terms: ${ROOT}\\data\\scoring\\wiring-decisions.md (Artificial Analysis rows are internal-use only; never use an AA price as a list price when the vendor's own page is available).
"unknown" is the honest default; a "yes" needs an official source; leave a value-table row out when the value cannot be established. Never guess a price, a language count or a capability.
Use python -I. Scratch files only under %TEMP%\\stt-${label} (never inside the repo); delete it at the end. curl needs --ssl-no-revoke. Some vendor sites are blocked by a corporate filter (HTTP 503 / curl exit 35): use the catalogue's recorded evidence and say "not re-verified (blocked)".
Do NOT edit data/model-catalog.json, data/model-benchmarks.csv, data/source-registry.csv or any data/partials file other than your own new sources file. Do not run scripts/merge_data.py.
${attempt > 1 ? `THIS IS ATTEMPT ${attempt}: an earlier attempt was interrupted and may have written part of your files. Read them first, keep correct rows, continue; never duplicate rows.` : ''}`

const fillPrompt = (s) => (attempt) => `${CTX('tables-' + s.key, attempt)}

TASK: fill the scoring tables for shard ${s.key} (developers: ${s.developers.join(', ')}). Your models and the tables each needs are the "models" list of the shard with key "${s.key}" in ${ROOT}\\data\\scoring\\tables\\_plan.json (read it with python -I; ${s.n} models). Cover exactly those models and tables.

Start by dumping your models' records (all fields, including every route's price_batch_usd_per_hour, price_stream_usd_per_hour, price_notes, free_tier, max_duration, regions_residency, data_retention, training_use, byok, auth, sdks, rate_limits, source_ids) from data/model-catalog.json with a short python -I snippet into your scratch folder. Licence evidence: data/partials/WS09-licenses.csv. Sources: data/source-registry.csv (source ids → URLs). Workstream reports (grep only, they are large): workstreams/WS01A…WS09*.md and their audit corrections in workstreams/WS10-audit/.
Re-check the official page (live) for: every price of a GA model; every checklist "yes" that the catalogue does not already source; every licence item; streaming speaker-label claims. Convert non-USD prices at the ECB reference rate (cite the ECB page as a source and state rate and date in the note). Include a mandatory diarization surcharge in the price (as the brief says) and say so in the note. Deprecated/preview models still get rows (lifecycle items reflect that).
diar-overlap (0–6 documented overlapping-speech handling) and the side table licence-openness (verified open-source vs open-weight class, brief §5 rule) are new on ${DATE}: follow their definitions in the brief exactly.
Write one shard file per table you have rows for, with the exact header from the brief:
  ${ROOT}\\data\\scoring\\tables\\<table>.d\\${s.key}.csv   (e.g. price-cloud-batch.d\\${s.key}.csv, integration-cloud.d\\${s.key}.csv)
New sources: ${ROOT}\\data\\partials\\WS13-tables${s.key}-sources.csv (standard *-sources.csv header: source_id,title,publisher,url,source_type,tier,published_or_updated,accessed,notes; ids S-WS13TAB${s.key}-001…). Cite only ids that exist there or in data/source-registry.csv.
Write incrementally (after each model) — your session can end without warning.
Self-check at the end: python -I scripts/derive_scores.py --check must print no problem that names your shard files or your models' table rows (missing other shards is fine).
Return the structured result (rows_written keyed by table name).`

const FAMILIES = [
  { key: 'prices', tables: ['price-cloud-batch', 'price-cloud-stream'], focus: 'Recompute every price from its cited page or the route fields; check per-hour conversion (per-minute ×60, per-second ×3600, token-priced audio LLMs: the token-per-second rate the vendor documents), the diarization surcharge rule, currency conversion, and that free tiers/volume discounts/AA prices are not used. Re-open the vendor pricing page for the 15 cheapest and the 10 most expensive models of each table and for every model whose price differs from its catalogue route field.' },
  { key: 'cloud-checklist', tables: ['integration-cloud'], focus: 'Check every row uses exactly the 12 item names and statuses yes|no|unknown|n/a; consistency for models of the same vendor/route (e.g. retention, training, residency, SLA, compliance are usually vendor-wide); re-verify every zero_retention_option, no_training_default, byok_feasible and compliance_attestations "yes" for models that will rank in the top 20 of cloud boards (official pages), and a 20% sample of the rest.' },
  { key: 'local', tables: ['integration-local', 'licence-openness'], focus: 'Check item names/status values; re-verify licence_commercial_clear and licence_redistribution against the licence text (HF API https://huggingface.co/api/models/<id> and the LICENSE file) for every model marked yes; check no_default_telemetry, ungated_download (HF gating), active_maintenance dates (within 6 months of the date above). licence-openness: apply the brief rule exactly (open-source only when weights AND code licences are both OSI-approved without added conditions; CC-BY-*, NC, custom/community/model licences, "with additional conditions" or an unestablished code licence = open-weight); make it consistent across sibling checkpoints of one family; re-verify every open-source row of a model that ranks on a local board and a 25% sample of the rest.' },
  { key: 'diarization', tables: ['integration-diarization', 'diar-compute', 'diar-overlap'], focus: 'Check item names/status values; licence and telemetry items (e.g. pyannote 4.x telemetry, Sortformer/NVIDIA licence wording); check diar-compute and diar-overlap scores against their rubrics and evidence (diar-overlap 4 needs an overlap-aware mechanism AND overlapping output segments documented; 6 needs documented multi-talker transcription or an official overlap-region metric); re-open the documentation for every diar-overlap score of 4 or 6.' },
  { key: 'coverage-and-attribution', tables: ['language-coverage', 'attribution-stream'], focus: 'Recount languages for every model above 50 languages and a 25% sample of the rest from the official page (count transcription languages only, not translation targets); check attribution-stream scores against the 0–6 rubric (only official documentation of streaming speaker labels counts; batch-only diarization scores 0 here).' },
]

const verifyPrompt = (fam, fills) => (attempt) => `${CTX('tables-review-' + fam.key, attempt)}

TASK: adversarial review of the tables ${fam.tables.join(', ')} across all shards (${ROOT}\\data\\scoring\\tables\\<table>.d\\*.csv). You may edit any shard of these tables to fix errors; log every edit.
Focus: ${fam.focus}
Also: every model listed for these tables in data/scoring/tables/_plan.json either has a row or is explained in a shard agent's skipped list (below); every evidence id resolves (data/source-registry.csv or data/partials/WS13-tables*-sources.csv); headers exact; no duplicate (model_id[, item]) rows across shards.
Shard agents' skipped models and notes: ${JSON.stringify(fills.filter(Boolean).map(f => ({ shard: f.shard, skipped: f.models_skipped.filter(x => fam.tables.includes(x.table)).slice(0, 60), high_impact: f.high_impact.slice(0, 10) }))).slice(0, 20000)}
Write ${ROOT}\\data\\scoring\\tables\\review-${fam.key}.md (method, problems, every edit). Then run python -I scripts/derive_scores.py --check and confirm no problem concerns these tables. Return the structured result.`

phase('Fill')
const fills = await parallel(args.shards.map(s => () => withRetry(`fill:${s.key}`, 'Fill', fillPrompt(s), FILL_SCHEMA)))
const missing = args.shards.filter((s, i) => !fills[i]).map(s => s.key)
if (missing.length) log(`shards without a result (re-run them before trusting the tables): ${missing.join(', ')}`)
phase('Verify')
const reviews = await parallel(FAMILIES.map(f => () => withRetry(`verify:${f.key}`, 'Verify', verifyPrompt(f, fills), VERIFY_SCHEMA)))
return {
  fills: fills.map((f, i) => f ? { shard: f.shard, rows_written: f.rows_written, skipped: f.models_skipped.length, high_impact: f.high_impact } : { shard: args.shards[i].key, failed: true }),
  reviews: reviews.map((r, i) => r || { family: FAMILIES[i].key, failed: true }),
  missing,
}
