# Speech-to-Text Intelligence & Model Selection Framework

Research programme for a production AI meeting-notes app: which ASR, diarization and preprocessing technology to
integrate, in which deployment mode, and on what evidence. Specification: [`Meeting Research.md`](../../Meeting%20Research.md).
Research dates: **2026-12-12 to 2026-12-14**.

> **Evidence, not measurement.** No new benchmarks were executed, no models were installed and no devices were
> tested. Every number is published evidence with its original conditions and an evidence tier (A–D). The
> reproducible benchmark protocol for running our own tests later is in [07-benchmark-analysis.md](07-benchmark-analysis.md).

## Status

*Updated 2026-12-14. Live checkpoint for continuing the work: [RESUME.md](RESUME.md).*

| Stage | State |
|---|---|
| Research design + plan ([01](01-research-plan.md)) | Done |
| 10 parallel research workstreams (`workstreams/WS01A…WS09`) | 10/10 complete |
| Independent audit (`workstreams/WS10-audit/`): 3 lens verifiers → fixer → re-review per workstream | Done for all 10 (final verdicts at the end of each audit file) |
| ID reconciliation + supplementary discovery of leaderboard-only models (WS11) | Done: 22 discovery batches + skeptic passes; merged |
| Identity, duplicate and field-conflict reconciliation (WS12, `data/reconcile/`) | Done: 2 adversarial reviews PASS-WITH-FIXES; summary in `data/reconcile/identity-and-conflicts-summary.md` |
| Data merge (`data/merge-report.md`) | 358 models (one record per underlying model), 6,580 benchmark rows, 2,810 cited sources; verified cloud ASR models not retired 155 (target ≥ 30), verified local ASR models 139 (target ≥ 10). Deepgram, Sarvam AI, xAI/Grok, Inworld AI and the Together AI host were **dropped** by user decision (their sites returned HTTP 503 from the research network, so nothing could be re-verified) |
| Scoring groups + wiring (`data/scoring/groups/`, `wiring-decisions.md`) | 248 groups curated and reviewed; wiring decisions W1–W30 (W17–W30 settle the table-review conventions) |
| Scoring tables (prices, integration checklists, language coverage, streaming attribution, diarization compute and overlap, licence openness) | Done: 41 developer shards + 5 adversarial reviews (`data/scoring/tables/review-*.md`); decisions W17–W30 partly applied (`decisions-applied.md`) |
| Scoring run, sensitivity, no-AA variant, charts | Done: 13 boards, 0 problems (`data/scoring/results*.json`, `drafts/generated/lb-*.md`, `charts/`) |
| Benchmark protocol (`drafts/sections/07c-benchmark-protocol.md` → 07) | Drafted |
| Deliverables 02–11 | Written by the synthesis workflow (`workflows/scripts/stt-synthesis.js`; writers on Opus, Sonnet and Haiku) and assembled by `scripts/assemble_docs.py`; HTML report in `report/` (`scripts/build_html_report.py`) |
| Review Stage 1 + 2, verification ([12](12-verification-report.md)) | Verification report written from the data-level reviews. The deliverable-level two-stage review (`workflows/scripts/stt-review.js`) was **not run** (finish-now decision); it is the first outstanding item |

## Layout

| Path | Contents |
|---|---|
| `01-research-plan.md` | Methodology, taxonomy, validation tests, ranking method, task register |
| `02-executive-summary.md` | Findings and final decision framework |
| `03-cloud-asr-models.md` | Leaderboard A (cloud) and G1 (cloud value) |
| `04-local-asr-models.md` | Leaderboard B (local) and G2 (local value) |
| `05-streaming-asr.md` | Leaderboard C (real-time) |
| `06-speaker-diarization.md` | Leaderboard D and ASR + diarization combinations |
| `07-benchmark-analysis.md` | Leaderboards, datasets, Pareto analysis, Leaderboards E and F, benchmark protocol |
| `08-device-compatibility.md` | Mobile / desktop / server compatibility, runtimes, quantization |
| `09-pricing-and-licensing.md` | Pricing, BYOK, retention, licences |
| `10-recommended-architecture.md` | Architecture, diagrams, model-selection UX |
| `11-integration-roadmap.md` | What to integrate now / next / experimental / excluded |
| `12-verification-report.md` | Review stages, audit dispositions, unresolved limitations |
| `13-bibliography.md` | Every source with direct URL (generated) |
| `workstreams/` | Raw workstream reports (the evidence base) and the shared agent brief |
| `data/model-catalog.json` | Machine-readable catalog: one record per underlying model, providers as routes |
| `data/model-benchmarks.csv` | Every benchmark datapoint with conditions, evaluator, tier and source |
| `data/source-registry.csv` | Every source with URL, type, tier and access date |
| `data/scoring/` | Scoring inputs, board definitions, generated results with sensitivity analysis |
| `scripts/` | Standard-library Python: `merge_data.py`, `dedupe_candidates.py`, `derive_scores.py`, `score.py`, `plan_table_shards.py`, `apply_openness.py`, `render_leaderboards.py`, `build_matrices.py`, `build_tco.py`, `svgcharts.py`, `build_charts.py`, `build_bibliography.py`, `assemble_docs.py` |
| `drafts/sections/` | Section files written by the synthesis agents; `assemble_docs.py` builds 02–12 from them |
| `drafts/generated/` | Generated leaderboards, matrices and cost tables included verbatim in the deliverables |
| `data/matrices/` | Machine-readable model, route, device, BYOK/privacy and total-cost matrices |
| `data/reconcile/`, `data/aliases/`, `data/rekeys/`, `data/overrides/`, `data/drops/` | Identity reconciliation logs and the alias, re-key, override and drop files the merge applies |
| `workflows/` | Archived orchestration scripts and their arguments (for re-running stages) |
| `charts/` | Generated SVG charts (light/dark aware) |
| `report/` | **Styled HTML edition of the whole report** — open `report/index.html` (generated by `scripts/build_html_report.py`) |

## Reproduce

```bash
cd research/stt-intelligence
python -I scripts/merge_data.py          # partials + aliases/re-keys/overrides/drops -> catalog, benchmarks, source registry, merge report
python -I scripts/apply_openness.py      # one openness rule -> data/overrides/zz-openness.json (then merge again)
python -I scripts/derive_scores.py       # groups, tables, checklists, rubrics -> sub-scores (data/scoring/inputs, derived)
python -I scripts/score.py               # sub-scores -> ranked boards + sensitivity analysis (data/scoring/results.*)
python -I scripts/derive_scores.py --variant noaa --exclude-evaluator "^Artificial Analysis"
python -I scripts/score.py --variant noaa    # no-AA variant required by the AA data terms
python -I scripts/render_leaderboards.py # results -> drafts/generated/lb-<board>.md
python -I scripts/build_matrices.py      # catalog -> comparison, route, device, BYOK matrices
python -I scripts/build_tco.py           # price tables -> total-cost tables
python -I scripts/build_charts.py        # benchmarks + results -> Pareto and rank-stability charts
python -I scripts/build_bibliography.py  # source registry -> 13-bibliography.md
python -I scripts/assemble_docs.py       # section files + generated includes -> 02-12
```
