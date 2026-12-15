export const meta = {
  name: 'stt-reconcile-resume',
  description: 'Finish model-id reconciliation and supplementary discovery with sharded batches and retries',
  phases: [
    { title: 'Check-map', detail: 'adversarial check of alias proposals' },
    { title: 'Discover', detail: 'verify unmatched models on official pages in small shards' },
    { title: 'Check-discovery', detail: 'skeptic pass per batch' },
  ],
}
const ROOT = args.root
const DATE = args.date
const COMMON = `
You are part of a multi-agent speech-to-text research programme for an AI meeting-notes app. Root: ${ROOT}
Today is ${DATE}; your training knowledge is stale (mid-2026) — verify current facts on live public pages.
Contract for all records: ${ROOT}\\workstreams\\_AGENT-BRIEF.md (read §2 integrity rules, §3 id conventions, §4.2 model JSON schema, §4.4 sources CSV). Never fabricate; "Unknown"/null is acceptable.
Web notes: WebSearch may fail with a proxy error; use WebFetch on official URLs, https://huggingface.co/api/models/<repo>, raw GitHub, arXiv API, or a Bing/DuckDuckGo HTML results page for discovery only. A corporate web filter blocks some sites — never circumvent it; mark such items unverifiable. The network is occasionally unreachable for minutes: wait and retry rather than giving up.
One underlying model = one record. A vendor's separately-named streaming model with its own API id is a separate record unless official docs say it is the same model as the batch one. Different sizes/versions/snapshots are different records.
Scratch files go in the OS temp directory (e.g. %TEMP%\\ws11-<batch>), never inside ${ROOT}; delete them when finished.
`
const CHECK_SCHEMA = {
  type: 'object',
  properties: { verdicts: { type: 'array', items: { type: 'object', properties: {
    orphan_id: { type: 'string' }, catalog_id: { type: 'string' }, verdict: { type: 'string', enum: ['confirmed', 'refuted', 'uncertain'] }, reason: { type: 'string' } },
    required: ['orphan_id', 'catalog_id', 'verdict', 'reason'] } } },
  required: ['verdicts'],
}
const BATCH_SCHEMA = {
  type: 'object',
  properties: { batch: { type: 'string' }, records_written: { type: 'integer' }, verified_official: { type: 'integer' }, leaderboard_only: { type: 'integer' },
    not_found: { type: 'array', items: { type: 'string' } }, notes: { type: 'string' } },
  required: ['batch', 'records_written', 'verified_official', 'leaderboard_only', 'not_found', 'notes'],
}
async function retry(label, fn, tries) {
  for (let i = 1; i <= tries; i++) {
    try { const r = await fn(i); if (r) return r; log(`${label}: attempt ${i}/${tries} returned nothing`) }
    catch (e) { log(`${label}: attempt ${i}/${tries} failed: ${String(e && e.message || e).slice(0, 120)}`) }
  }
  return null
}

const aliasP = retry('check:aliases', (i) => agent(`${COMMON}
TASK: adversarially verify alias proposals (attempt ${i}; if ${ROOT}\\data\\reconcile\\alias-verdicts.json already exists, a previous attempt got part-way — reuse its verdicts and finish the rest). A false merge silently corrupts the catalog (two different models' benchmarks attributed to one), so default to "refuted" or "uncertain" unless convinced it is the same underlying model AND version/snapshot.
Proposals: the "aliases" array in ${ROOT}\\data\\reconcile\\map-proposal.json (31 proposals; each has orphan_id, catalog_id, confidence, reason).
Inputs: ${ROOT}\\data\\reconcile\\catalog-ids.csv, ${ROOT}\\data\\reconcile\\orphans.csv, ${ROOT}\\data\\model-catalog.json (records incl. routes and model_identifier strings), ${ROOT}\\data\\model-benchmarks.csv. Other WS11 discovery records (data\\partials\\WS11-*-models.json) may carry alias_of / merge_hint fields — treat those as further claims to check, not facts.
For each: try to refute (different size? version? release date? streaming vs batch product? language variant? A host serving a quantized/modified variant is still the same underlying model). Check official pages where files are insufficient.
Then WRITE ${ROOT}\\data\\model-aliases.json as a flat JSON object {"orphan_id": "catalog_id", ...} containing ONLY confirmed aliases, and ${ROOT}\\data\\reconcile\\alias-verdicts.json with all verdicts (write the verdict file incrementally as you go). Return the structured result.`,
  { label: 'check:aliases', phase: 'Check-map', schema: CHECK_SCHEMA, agentType: 'general-purpose' }), 3)

const discoveryP = pipeline(
  args.discover,
  (name) => retry(`discover:${name}`, (i) => agent(`${COMMON}
TASK: supplementary discovery batch ${name} (attempt ${i}; if ${ROOT}\\data\\partials\\WS11-${name}-models.json already holds records, a previous attempt got part-way — keep those records, verify them if needed and add the missing ones). The model ids to process are in ${ROOT}\\data\\reconcile\\batches\\${name}.json (keys: batch, kind, items[] with orphan_id, klass, vendor, suggested_name, note). They appear in independent leaderboards/benchmarks but have no catalog record. For EACH id, verify identity on an OFFICIAL page (vendor docs/pricing/changelog for APIs; Hugging Face model card + https://huggingface.co/api/models/<repo> for open weights) and write a full model record using the brief's §4.2 schema.
Rules:
- model_id must be EXACTLY the orphan id given (so benchmark rows join) unless you find it is wrong — then still use the orphan id and explain in notes.
- Add "verification_status": "official-verified" (identity + availability confirmed on an official page), "leaderboard-only" (only third-party benchmark evidence it exists/is callable; official page not found or blocked) or "not-found". If an id denotes the same underlying model as another record (alias), set "alias_of": "<other id>" and a "merge_hint" explaining which benchmark rows to re-key.
- Cloud APIs: capture exact API model identifier, endpoint, streaming/batch, native diarization, word timestamps, languages, price (USD/hour with conversion), retention/training policy, lifecycle/deprecations (check the vendor's deprecation page/changelog — many models shut down in 2026), BYOK. Open weights: HF repo, params, licence (as stated on the card), runtimes, size, lifecycle.
- ${name.startsWith('baseline') ? 'These are academic baselines: a compact record is enough (identity, developer, params, licence, release date, category, lifecycle "research" or "legacy"). Variant-per-paper placeholder ids (containing "(variant-per-paper)") are not real models: record them as verification_status "not-found" with a note, no further research.' : 'Each model needs a thorough check — these may enter the cloud leaderboard.'}
Write ${ROOT}\\data\\partials\\WS11-${name}-models.json (JSON array) and ${ROOT}\\data\\partials\\WS11-${name}-sources.csv (exact header from the brief; source ids S-WS11${name.toUpperCase()}-NNN). WRITE INCREMENTALLY after each model (rewrite the whole JSON array with a short python -I script each time) so progress survives interruption. Validate JSON parses and the CSV header is exact. Return the structured result.`,
    { label: `discover:${name}`, phase: 'Discover', schema: BATCH_SCHEMA, agentType: 'general-purpose' }), 3),
  (res, name) => retry(`skeptic:${name}`, (i) => agent(`${COMMON}
TASK: skeptic pass on supplementary discovery batch ${name} (attempt ${i}). Read ${ROOT}\\data\\partials\\WS11-${name}-models.json and ${ROOT}\\data\\partials\\WS11-${name}-sources.csv (discovery summary: ${res ? JSON.stringify(res).slice(0, 600) : 'none'}).
Try to REFUTE each record's identity and its key capability claims (lifecycle, streaming, native diarization, price): re-open the cited official page; check the model id/API identifier string; check that "official-verified" is justified (a leaderboard listing alone is NOT official verification); check deprecation/shutdown status on the vendor's changelog. Correct the file in place where evidence is clear (downgrade verification_status, fix fields, set null where unsupported); keep model_id unchanged. Ensure the JSON parses and the CSV header is exact.
Write a short log to ${ROOT}\\data\\reconcile\\WS11-${name}-skeptic.md listing every change (write it incrementally). Return a ≤120-word plain-text summary.`,
    { label: `skeptic:${name}`, phase: 'Check-discovery', agentType: 'general-purpose' }), 3).then(s => ({ batch: name, discovery: res, skeptic: s })),
)

const skepticOnlyP = parallel(args.skepticOnly.map(name => () => retry(`skeptic:${name}`, (i) => agent(`${COMMON}
TASK: skeptic pass on supplementary discovery batch ${name} (attempt ${i}). Read ${ROOT}\\data\\partials\\WS11-${name}-models.json and ${ROOT}\\data\\partials\\WS11-${name}-sources.csv.
Try to REFUTE each record's identity and its key capability claims (lifecycle, streaming, native diarization, price): re-open the cited official page; check the model id/API identifier string; check that "official-verified" is justified (a leaderboard listing alone is NOT official verification); check deprecation/shutdown status on the vendor's changelog. Correct the file in place where evidence is clear (downgrade verification_status, fix fields, set null where unsupported); keep model_id unchanged. Ensure the JSON parses and the CSV header is exact.
Write a short log to ${ROOT}\\data\\reconcile\\WS11-${name}-skeptic.md listing every change (write it incrementally). Return a ≤120-word plain-text summary.`,
  { label: `skeptic:${name}`, phase: 'Check-discovery', agentType: 'general-purpose' }), 3).then(s => ({ batch: name, skeptic: s }))))

const [aliases, discovered, skeptics] = await Promise.all([aliasP, discoveryP, skepticOnlyP])
return {
  alias_verdicts: aliases ? aliases.verdicts.reduce((a, v) => { a[v.verdict] = (a[v.verdict] || 0) + 1; return a }, {}) : null,
  discovered: discovered.filter(Boolean).map(d => ({ batch: d.batch, written: d.discovery && d.discovery.records_written, skeptic: !!d.skeptic })),
  skeptics: skeptics.filter(Boolean).map(s => ({ batch: s.batch, done: !!s.skeptic })),
}