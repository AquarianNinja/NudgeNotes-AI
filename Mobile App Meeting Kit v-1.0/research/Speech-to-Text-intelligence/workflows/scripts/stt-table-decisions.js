export const meta = {
  name: 'stt-table-decisions',
  description: 'Apply coordinator decisions W17-W29 to the scoring tables (prices, integration checklists, language/diarization values) with live checks, then verify each family adversarially',
  phases: [{ title: 'Apply' }, { title: 'Verify' }],
}

const ROOT = args.root
const DATE = args.date

const CTX = `You are part of the scoring stage of an evidence-based speech-to-text research programme for an AI meeting-notes app.
Root: ${ROOT}  ·  Date: ${DATE}
BINDING RULES — read these first:
1. ${ROOT}\\data\\scoring\\wiring-decisions.md, section "Table decisions after the scoring-tables reviews (2026-12-14, W17–W30)". These are coordinator decisions. Apply them exactly; do not re-litigate them.
2. ${ROOT}\\workstreams\\_SCORING-BRIEF.md section 5 (table headers, item names, rubrics, price definition).
3. The review that raised each item: ${ROOT}\\data\\scoring\\tables\\review-prices.md, review-cloud-checklist.md, review-local.md, review-diarization.md, review-coverage-and-attribution.md (read only the parts relevant to your family).
4. ${ROOT}\\data\\scoring\\tables\\_plan.json tells you which shard (T01..T41) holds each model for each table. A NEW row goes into the shard the plan assigns for that model and table.
Environment: Windows, Git Bash. Use python -I. Fetch pages with curl -s --ssl-no-revoke -A "Mozilla/5.0" -m 40 (or WebFetch). The corporate network returns HTTP 503 for some sites (deepgram.com, developers.deepgram.com, together.ai, docs.sarvam.ai, docs.inworld.ai, modelscope.cn and others): try a blocked site once, then record it as "not re-verified ${DATE} (HTTP 503)" and keep the recorded catalogue evidence. Scratch files go in a NEW folder under %TEMP% (outside the repo); delete it at the end.
EDITING RULES:
- Edit ONLY the shard files of the tables your family owns (listed below). Never edit data/model-catalog.json, data/model-benchmarks.csv, data/source-registry.csv, other partials, scripts or groups.
- Use a Python script with the csv module. Before writing, assert the old value you expect. Keep each file's header, column order and line ending (CRLF or LF, whichever the file uses), with no BOM. Back up the files you touch to your %TEMP% scratch folder first.
- Every edited or added row: the note starts "[W<n> ${DATE}] was <old value or 'absent'>; " followed by the reason and the quoted official statement. Append any new evidence ids. Official vendor documentation = tier C.
- New sources go to ${ROOT}\\data\\partials\\WS13-tablesDEC<FAM>-sources.csv with header source_id,title,publisher,url,source_type,tier,published_or_updated,accessed,notes and ids S-WS13TABDEC<FAM>-001, -002 … (FAM given below). Reuse existing source ids where the page is already registered (grep data/source-registry.csv and data/partials/WS13-tables*-sources.csv by URL).
- Integrity: never guess. If a value cannot be established, leave the model out of a value table, or use "unknown" in a checklist. Never use an Artificial Analysis figure as a list price. Do not claim checks you did not run.
- At the end, run python -I scripts/derive_scores.py --check (it writes nothing) and report its problem count. Do NOT run any other script, and do not run derive_scores.py without --check (even --help runs it for real).
- If this is attempt 2 or later: first read your log file and the shard files. Continue from where the earlier attempt stopped; do not redo edits that are already there (the [W<n>] note prefix shows them).`

const FAMILIES = [
  {
    key: 'prices', fam: 'PRC',
    tables: 'price-cloud-batch.d, price-cloud-stream.d, and attribution-stream.d (attribution-stream ONLY for the W22 AssemblyAI universal-streaming-english row)',
    log: 'decisions-prices.md',
    tasks: `Apply W17-W23 (price parts):
(a) W17: add speechmatics/linden-1 to price-cloud-stream (price it at its regular, non-introductory rate per W21; re-check the Speechmatics pricing page live). Add alibaba/qwen3.5-omni-flash to price-cloud-batch: re-read its live token rates and tokens-per-second, and use the same output-token assumption the other token-billed rows use (find it in their notes and quote it). Then go through EVERY price row in both tables. Where the catalogue 'timestamps' field (data/model-catalog.json) or the row's own note shows the model gives no word-level timestamps, append "; no word-level timestamps (W17)" to the note. Do not change the value.
(b) W18: google chirp, chirp_2, chirp_3 and latest-long batch rows move to the Google Cloud Speech-to-Text V2 standard (non-deferred) rate. Re-read cloud.google.com/speech-to-text/pricing live. Then check every other price row for a deferred tier with a turnaround of 24 h or more (Batch API discounts, dynamic batch, flex) and re-price it on the cheapest non-deferred tier. Quote the deferred rate in the note.
(c) W19: recompute gradium (T31) and iFLYTEK (T37) on the marginal-rate basis. Re-check live whether the cheapest commercial plan sells overage. Confirm that the Cartesia rows (T18) already follow the rule.
(d) W20: re-check live whether google/gemini-2.5-flash-lite is closed to new projects or customers. If it is, remove its price rows and record the removal in the log. Check the other Gemini rows for the same kind of restriction.
(e) W21: google/gemini-3.6 goes to its published regular rate after the dated offer (re-read live). Find every other row priced at an introductory or dated promotional rate and move it to the regular rate. If no regular rate is published, leave the model out and log why.
(f) W22: assemblyai/universal-streaming-english: read the CURRENT AssemblyAI streaming speaker-labels / diarization docs live. If current docs do not document streaming diarization for this model, remove the surcharge from its stream price and set its attribution-stream value by the rubric on current docs only. Gladia solaria-1 stream: if current Gladia live/realtime docs document no diarization, remove the EUR surcharge (convert at the ECB rate the row already cites). Naver stream: if current docs list a speaker meter for streaming, add it (and check that the Naver batch row follows the same rule). Scan all other rows for the same surcharge issue.
(g) W23: for rows that rest on blocked sites (Deepgram, Together whisper-large-v3, Sarvam, xAI/Grok and any others you find), append "; not re-verified ${DATE} (HTTP 503 from the research network); recorded catalogue evidence kept (W23)". Speechmatics rows: append a note that the undiscounted base rate is used because the 33% discount requires allowing training-data use.`,
  },
  {
    key: 'integration', fam: 'INT',
    tables: 'integration-cloud.d and integration-diarization.d',
    log: 'decisions-integration.md',
    tasks: `Apply W20 (checklist part), W25, W26, W27 and W29 (checklist part):
(a) W25: list every integration-cloud row with item byok_feasible whose status is unknown, plus every row whose note shows the key-confidentiality reading. Re-assess them all under W25 from the vendor's live API key docs and terms (Zoom, AmiVoice, Replicate, Cohere, fal and Reson8 first). Make the yes / caveat / no reading consistent across all vendors.
(b) W26: for every CLOUD model in integration-diarization (and integration-cloud if a licence-like item exists there; it does not by default), re-read the commercial terms or acceptable-use clauses live where practical. Set licence_commercial_clear under W26: Alibaba Cloud Model Studio, Soniox, Tencent, Smallest AI, Google (replace n/a), OpenAI, Speechmatics, AssemblyAI, AWS, and all other cloud rows. Quote the clause in the note and keep a "counsel item" marker.
(c) W27: nvidia/parakeet-tdt-0.6b-v3: re-assess its integration-cloud items for the route its price row uses. Read data/scoring/tables/price-cloud-batch.d and price-cloud-stream.d (read only; another agent may be editing them) to see the route, which is Telnyx per the review. Align microsoft MAI-Transcribe compliance_attestations with azure-transcribe if both are documented as served through the same Azure Speech resource. Set narcotic-sh/senko licence_commercial_clear to unknown (its CAM++ checkpoint licence is unestablished; see review-local.md).
(d) W20: re-check live whether google/gemini-2.5-flash-lite is closed to new projects or customers. If it is, set its ga_status and/or lifecycle_stable to reflect that, citing the page.
(e) W29: picovoice/falcon offline_verified (integration-diarization) must reflect the documented AccessKey check. Read the Picovoice docs live on whether validation needs network access.`,
  },
  {
    key: 'lang-diar', fam: 'LGD',
    tables: 'language-coverage.d, diar-overlap.d and diar-compute.d',
    log: 'decisions-lang-diar.md',
    tasks: `Apply W28 and W29 (value parts):
(a) W28: find every language-coverage row whose count could change under the ISO 639-3 convention: Chinese varieties (Cantonese, Wu/Shanghainese, Min Nan/Hokkien/Teochew, Hakka, plus Sichuanese and other Mandarin dialects that count once), Fulani and other macrolanguages, Arabic varieties, Norwegian (nb/nn), Malay and Indonesian, Serbo-Croatian, and so on. Check at least all Alibaba/Qwen/FunASR/Tongyi rows, intron/sahara-v2.5, and every row above 50 or within 2 of a band edge (3, 10, 30, 60, 100). Re-read each official language list live, recount under W28, and edit where the count changes. Log every row you recounted, changed or not.
(b) W29: re-check diar-overlap for the Live-1 row (score 4, mechanism undisclosed) and every other row scored 4 or 6 whose note says the mechanism is undisclosed. Apply the W29 reading of level 4. Add a diar-overlap row for revai/reverb-diarization-v2 if its card or the developer's docs say how overlap is handled; otherwise log that it is left out. Confirm picovoice/falcon diar-compute stays 10 under W29 (compute class only).`,
  },
]

async function withRetry(fn, label) {
  let lastErr
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fn(attempt)
      if (r) return r
      lastErr = new Error('empty result')
    } catch (e) { lastErr = e }
    log(`${label}: attempt ${attempt} failed (${lastErr && lastErr.message})`)
  }
  return { error: String(lastErr && lastErr.message), label }
}

const APPLY_SCHEMA = {
  type: 'object',
  properties: {
    family: { type: 'string' },
    rows_examined: { type: 'integer' },
    edits: { type: 'integer' },
    by_decision: { type: 'array', items: { type: 'object', properties: { decision: { type: 'string' }, edits: { type: 'integer' }, note: { type: 'string' } }, required: ['decision', 'edits', 'note'] } },
    blocked: { type: 'array', items: { type: 'string' } },
    problems: { type: 'array', items: { type: 'string' } },
    check_problems: { type: 'integer' },
    summary: { type: 'string' },
  },
  required: ['family', 'rows_examined', 'edits', 'by_decision', 'blocked', 'problems', 'check_problems', 'summary'],
}

const VERIFY_SCHEMA = {
  type: 'object',
  properties: {
    family: { type: 'string' },
    verdict: { type: 'string', enum: ['PASS', 'PASS-WITH-FIXES', 'FAIL'] },
    edits_checked: { type: 'integer' },
    edits_changed: { type: 'integer' },
    missed_rows_fixed: { type: 'integer' },
    problems: { type: 'array', items: { type: 'string' } },
    check_problems: { type: 'integer' },
    summary: { type: 'string' },
  },
  required: ['family', 'verdict', 'edits_checked', 'edits_changed', 'missed_rows_fixed', 'problems', 'check_problems', 'summary'],
}

const results = await pipeline(
  FAMILIES,
  (f) => withRetry((attempt) => agent(`${CTX}

YOUR FAMILY: ${f.key}. You own these tables: ${f.tables}. FAM code for new source ids: ${f.fam}.
Log file: ${ROOT}\\data\\scoring\\tables\\${f.log}. Write it as you go. Give one section per decision with: rows examined; every edit (shard file, model_id, item if any, old → new, evidence ids, quoted statement); rows examined and left unchanged, with the reason; blocked pages.
TASKS:
${f.tasks}

This is attempt ${attempt}. Return the structured summary.`, { label: `apply:${f.key}`, phase: 'Apply', schema: APPLY_SCHEMA }), `apply:${f.key}`),
  (applied, f) => withRetry((attempt) => agent(`${CTX}

YOU ARE THE ADVERSARIAL VERIFIER for family ${f.key} (tables: ${f.tables}). Another agent has just applied the coordinator decisions and logged its edits in ${ROOT}\\data\\scoring\\tables\\${f.log}. Its summary: ${JSON.stringify(applied).slice(0, 6000)}
Your job:
1. Re-check EVERY logged edit. Does the rule apply as written in wiring-decisions.md? Is the value right (redo the arithmetic and the count)? Does the quoted statement appear on the live official page (re-fetch it; if blocked, say so)? Is the evidence registered, and is the note prefix present?
2. Hunt for rows the decisions cover that the apply agent missed. Scan the whole table for each decision's condition, not a sample. Fix them yourself.
3. Fix or revert wrong edits. Prefix the note of any row you change with "[W<n> verify ${DATE}]".
4. Structural check of every shard you own: header, line ending, no BOM, no duplicates, model ids in the catalogue and the plan.
5. Append a "## Verification (${DATE})" section to the log: verdict, each edit checked (held / changed / reverted, and why), missed rows fixed, open problems.
Use FAM code ${f.fam}V for any new source ids (S-WS13TABDEC${f.fam}V-001…), in file data/partials/WS13-tablesDEC${f.fam}V-sources.csv.
This is attempt ${attempt}. Return the structured verdict.`, { label: `verify:${f.key}`, phase: 'Verify', schema: VERIFY_SCHEMA }), `verify:${f.key}`)
    .then((v) => ({ family: f.key, applied, verify: v })),
)
return results
