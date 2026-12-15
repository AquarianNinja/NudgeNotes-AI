export const meta = {
  name: 'stt-id-reconcile-and-supplementary-discovery',
  description: 'Reconcile orphan benchmark model ids to catalog records, then verify and catalogue leaderboard-only models',
  phases: [
    { title: 'Map', detail: 'propose aliases orphan->catalog and classify the rest' },
    { title: 'Check-map', detail: 'adversarially refute alias proposals; write model-aliases.json' },
    { title: 'Discover', detail: 'verify identity of unmatched models on official pages; write WS11 records' },
    { title: 'Check-discovery', detail: 'skeptic pass on each batch of new records' },
  ],
}

const ROOT = args.root
const DATE = args.date
const COMMON = `
You are part of a multi-agent speech-to-text research programme for an AI meeting-notes app. Root: ${ROOT}
Today is ${DATE}; your training knowledge is stale (mid-2026) — verify current facts on live public pages.
Contract for all records: ${ROOT}\\workstreams\\_AGENT-BRIEF.md (read §2 integrity rules, §3 id conventions, §4.2 model JSON schema, §4.4 sources CSV). Never fabricate; "Unknown"/null is acceptable.
Web notes: WebSearch may fail with a proxy error; use WebFetch on official URLs, https://huggingface.co/api/models/<repo>, raw GitHub, arXiv API, or a Bing/DuckDuckGo HTML results page for discovery only. A corporate web filter blocks some sites — never try to circumvent it; mark such items unverifiable.
One underlying model = one record. A vendor's separately-named streaming model with its own API id is a separate record unless official docs say it is the same model as the batch one. Different sizes/versions/snapshots are different records.
`

const MAP_SCHEMA = {
  type: 'object',
  properties: {
    aliases: { type: 'array', items: { type: 'object', properties: {
      orphan_id: { type: 'string' }, catalog_id: { type: 'string' }, confidence: { type: 'string', enum: ['high', 'medium', 'low'] }, reason: { type: 'string' } },
      required: ['orphan_id', 'catalog_id', 'confidence', 'reason'] } },
    unmatched: { type: 'array', items: { type: 'object', properties: {
      orphan_id: { type: 'string' },
      klass: { type: 'string', enum: ['cloud-api', 'open-weight', 'academic-baseline', 'system-or-pipeline', 'unknown'] },
      vendor: { type: 'string' }, suggested_name: { type: 'string' }, note: { type: 'string' } },
      required: ['orphan_id', 'klass', 'vendor', 'suggested_name'] } },
  },
  required: ['aliases', 'unmatched'],
}

const CHECK_SCHEMA = {
  type: 'object',
  properties: {
    verdicts: { type: 'array', items: { type: 'object', properties: {
      orphan_id: { type: 'string' }, catalog_id: { type: 'string' }, verdict: { type: 'string', enum: ['confirmed', 'refuted', 'uncertain'] }, reason: { type: 'string' } },
      required: ['orphan_id', 'catalog_id', 'verdict', 'reason'] } },
  },
  required: ['verdicts'],
}

const BATCH_SCHEMA = {
  type: 'object',
  properties: {
    batch: { type: 'string' },
    records_written: { type: 'integer' },
    verified_official: { type: 'integer' },
    leaderboard_only: { type: 'integer' },
    not_found: { type: 'array', items: { type: 'string' } },
    notes: { type: 'string' },
  },
  required: ['batch', 'records_written', 'verified_official', 'leaderboard_only', 'not_found', 'notes'],
}

// ---------------- Map
phase('Map')
const mapped = await agent(`${COMMON}
TASK: reconcile model identifiers.
Inputs: ${ROOT}\\data\\reconcile\\catalog-ids.csv (209 catalog records) and ${ROOT}\\data\\reconcile\\orphans.csv (220 model ids used in benchmark rows but with no catalog record; includes evaluator, display names and a sample condition). You may grep ${ROOT}\\data\\model-benchmarks.csv for more context on any id.
For each orphan id decide:
(a) ALIAS — it denotes exactly the same underlying model AND version/snapshot as an existing catalog record (typical cases: spelling/format variants like scribe_v2 vs scribe-v2, vendor slug differences, HF id vs API id of the same model, a host-specific route id of a catalogued model). Do NOT alias different sizes, versions, dates, .en vs multilingual, turbo vs non-turbo, streaming-specific products vs batch products, or "family" ids to a specific member.
(b) otherwise classify it: cloud-api (a vendor API model), open-weight (downloadable model), academic-baseline (older research checkpoints, e.g. wav2vec2/hubert/data2vec fine-tunes), system-or-pipeline (challenge systems, pipelines, ensembles, product tiers that are not a distinct model), unknown.
Write your result also to ${ROOT}\\data\\reconcile\\map-proposal.json. Return the structured result.`,
  { label: 'map:aliases', phase: 'Map', schema: MAP_SCHEMA, agentType: 'general-purpose' })

if (!mapped) { return { error: 'mapper failed' } }
log(`Mapper: ${mapped.aliases.length} alias proposals, ${mapped.unmatched.length} unmatched`)

// ---------------- Check-map (adversarial) and discovery run concurrently (independent)
const checkP = agent(`${COMMON}
TASK: adversarially verify alias proposals. A false merge silently corrupts the catalog (two different models' benchmarks attributed to one), so default to "refuted" or "uncertain" unless you are convinced it is the same underlying model and version.
Inputs: ${ROOT}\\data\\reconcile\\catalog-ids.csv, ${ROOT}\\data\\reconcile\\orphans.csv, ${ROOT}\\data\\model-catalog.json (catalog records incl. routes and model_identifier strings), ${ROOT}\\data\\model-benchmarks.csv.
Proposals:
${JSON.stringify(mapped.aliases, null, 1)}
For each: try to refute (different size? version? release date? streaming vs batch product? language variant? host serving a quantized/modified variant is still the same underlying model). Check official pages where the evidence in files is insufficient.
Then WRITE ${ROOT}\\data\\model-aliases.json as a flat JSON object {"orphan_id": "catalog_id", ...} containing ONLY confirmed aliases, and write ${ROOT}\\data\\reconcile\\alias-verdicts.json with all verdicts. Return the structured result.`,
  { label: 'check:aliases', phase: 'Check-map', schema: CHECK_SCHEMA, agentType: 'general-purpose' })

// batch unmatched by vendor (plain code, no agent)
const groups = {}
for (const u of mapped.unmatched) {
  const kind = (u.klass === 'cloud-api') ? 'cloud' : (u.klass === 'open-weight' ? 'open' : (u.klass === 'unknown' ? 'cloud' : 'baseline'))
  const key = kind === 'baseline' ? 'baseline' : `${kind}:${(u.vendor || 'misc').toLowerCase()}`
  ;(groups[key] = groups[key] || []).push(u)
}
// pack vendor groups into batches of <= 12 ids, keeping a vendor together where possible
const batches = []
const packs = { cloud: [], open: [], baseline: [] }
for (const [key, items] of Object.entries(groups)) {
  const kind = key.split(':')[0]
  let cur = packs[kind].length ? packs[kind][packs[kind].length - 1] : null
  if (!cur || cur.length + items.length > 12) { cur = []; packs[kind].push(cur) }
  cur.push(...items)
}
for (const kind of ['cloud', 'open', 'baseline']) {
  packs[kind].forEach((items, i) => { if (items.length) batches.push({ name: `${kind}${i + 1}`, kind, items }) })
}
log(`Discovery batches: ${batches.map(b => `${b.name}(${b.items.length})`).join(', ')}`)

const discovered = await pipeline(
  batches,
  (b) => agent(`${COMMON}
TASK: supplementary discovery batch ${b.name} (${b.kind}). These model ids appear in independent leaderboards/benchmarks but have no catalog record. For EACH id below, verify identity on an OFFICIAL page (vendor docs/pricing/changelog for APIs; Hugging Face model card + https://huggingface.co/api/models/<repo> for open weights) and write a full model record using the brief's §4.2 schema.
Ids:
${JSON.stringify(b.items, null, 1)}
Rules:
- model_id must be EXACTLY the orphan id given (so benchmark rows join) unless you find it is wrong — then still use the orphan id and explain in notes.
- Add a field "verification_status": "official-verified" (identity + availability confirmed on an official page), "leaderboard-only" (only third-party benchmark evidence that it exists/is callable; official page not found or blocked), or "not-found".
- For cloud APIs capture: exact API model identifier, endpoint, streaming/batch, native diarization, word timestamps, languages, price (USD/hour with conversion), retention/training policy, lifecycle/deprecations, BYOK — as far as official pages allow. For open weights: HF repo, params, licence (as stated on card), runtimes, size.
- For ${b.kind === 'baseline' ? 'these academic baselines a compact record is enough (identity, developer, params, licence, release date, category, lifecycle "research" or "legacy")' : 'each model do a thorough check — these may enter the cloud leaderboard'}.
Write ${ROOT}\\data\\partials\\WS11-${b.name}-models.json (JSON array) and ${ROOT}\\data\\partials\\WS11-${b.name}-sources.csv (exact header from the brief; source ids S-WS11${b.name.toUpperCase()}-NNN). Write incrementally. Return the structured result.`,
    { label: `discover:${b.name}`, phase: 'Discover', schema: BATCH_SCHEMA, agentType: 'general-purpose' }),
  (res, b) => agent(`${COMMON}
TASK: skeptic pass on supplementary discovery batch ${b.name}. Read ${ROOT}\\data\\partials\\WS11-${b.name}-models.json and ${ROOT}\\data\\partials\\WS11-${b.name}-sources.csv.
Try to REFUTE each record's identity and its key capability claims (lifecycle, streaming, native diarization, price): re-open the cited official page; check the model id/API identifier string; check that "official-verified" is justified (a leaderboard listing alone is NOT official verification). Correct the file in place where evidence is clear (downgrade verification_status, fix fields, set null where unsupported); keep model_id unchanged. Ensure the JSON parses and the CSV header is exact.
Write a short log to ${ROOT}\\data\\reconcile\\WS11-${b.name}-skeptic.md listing every change. Return a ≤120-word plain-text summary.`,
    { label: `skeptic:${b.name}`, phase: 'Check-discovery', agentType: 'general-purpose' }).then(s => ({ batch: b.name, discovery: res, skeptic: s })),
)

const checked = await checkP
return {
  aliases_proposed: mapped.aliases.length,
  alias_verdicts: checked ? checked.verdicts.reduce((a, v) => { a[v.verdict] = (a[v.verdict] || 0) + 1; return a }, {}) : null,
  batches: discovered.filter(Boolean),
}
