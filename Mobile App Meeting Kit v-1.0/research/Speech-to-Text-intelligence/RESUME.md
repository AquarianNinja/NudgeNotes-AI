# RESUME — checkpoint (first written 2026-12-13 23:35 IST; updated 2026-12-14 ~10:40 IST)

Read this file first in a new session. It is the cheapest way to continue; you should not need to re-read the
workstream reports (≈1 MB) or the raw data. Spec = `../../Meeting Research.md` (§01–§20). Do not start developing the app.

## 0. Rules to keep (from the spec and this session)
- Evidence only, no personal memory/assumptions. Never claim benchmarks/tests were run by us. Never pad leaderboards;
  report shortfalls. Missing data ≠ 0. Never mix incompatible measurements in a chart.
- Evidence tiers A/B/C/D/U. One record per underlying model; hosts are `routes`.
- Do **not** commit/push or publish unless the user asks (everything under `research/` and `Meeting Research.md` is untracked).
  If ever committing, end the message with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (or the current model).
- Privacy: no user name/project/email in outbound requests.
- Environment: Windows + Git Bash. Use `python -I` for scripts; `curl --ssl-no-revoke`; cwd resets between Bash calls;
  scratch work goes in `%TEMP%`, not in the repo. Network outages (EAI_AGAIN/ENOTFOUND/ECONNRESET/timeouts) killed long
  agents repeatedly → use small shards, 3-attempt retry wrappers, incremental logs.
- Workflow `resumeFromRunId` works **only in the same session**. In a new session, re-launch with the archived scripts
  in `workflows/scripts/` + args in `workflows/args/`, and tell agents the "known state" (they must inspect the files
  first and not apply fixes twice). Prefer writing a *new, small* continuation script over resuming.

## 1. Where things stand (updated 2026-12-14 ~10:40 IST)
| Stage | State |
|---|---|
| Plan, briefs, scripts, 10 workstream reports | Done |
| Audit (WS10) | **Done for all 10**: WS01A PASS, WS01B PASS (60 applied, 1 unresolved), WS01C ACCEPTED, WS02 PASS w/ minor fixes, WS03 PASS w/ caveats, WS05 PASS, WS06 ACCEPTED w/ follow-ups, WS07 PASS, WS08 PASS, WS09 PASS (verdicts at the end of each `workstreams/WS10-audit/<WS>.md`) |
| WS11 reconcile + discovery | **Done**: 22 batches + skeptic passes; alias check (27 confirmed) |
| WS12 identity + conflicts (`wf_2848b056-e0f`) | **Done, both reviews PASS-WITH-FIXES**. Summary: `data/reconcile/identity-and-conflicts-summary.md` (§5 = residual issues for writers). 31 aliases, 81 re-keys, 13 new records, 666 conflicts all decided, 381 override fields |
| Merge (03:10 run) | 371 models (362 official-verified, 9 leaderboard-only); VT-09 cloud verified not retired **164**, local verified **140** (non-distinct records excluded); 7,167 benchmark rows (16 same-datapoint copies dropped via `data/drops/`); 2,059 sources; 47 orphan rows / 16 ids (all documented leaves); 0 name duplicates; 1 legitimate route share |
| Wiring decisions | W1–W30 in `data/scoring/wiring-decisions.md` (W17–W30 = table conventions settled after the table reviews: prices W17–W24, BYOK W25, cloud commercial licence W26, same-route W27, ISO 639-3 language count W28, diarization residuals W29, conformer alias W30; W13 overlap → `diar-overlap` 0–6 table; W14 `count_as_distinct_model:false` excluded from boards + VT-09 in `common.py`/`merge_data.py`; W15 drop list; W16 one openness rule via `scripts/apply_openness.py` → `data/overrides/zz-openness.json`) |
| AA data terms | AA rows (~34%) internal-use only; no-AA variant implemented (`--variant noaa --exclude-evaluator "^Artificial Analysis"`) |
| Scoring tables workflow `wf_0189462c-548` | **Done** (46 agents, 0 errors; ~7 h). Rows: integration-cloud 2,040, integration-local 1,752 (−12 duplicate conformer rows), integration-diarization 1,220, language-coverage 258, licence-openness 159, attribution-stream 135, diar-overlap 120, diar-compute 110, price batch 94, price stream 71. Reviews: prices PASS (0 edits, 12 policy items → W17–W24), cloud-checklist / local / diarization / coverage PASS-WITH-FIXES. Was: 41 fill shards (T01–T41, plan `data/scoring/tables/_plan.json`, max-weight 60; agents read their shard from the plan) → 5 reviewers (prices, cloud-checklist, local [+licence-openness], diarization [+diar-overlap], coverage-and-attribution). Writes `data/scoring/tables/<table>.d/T*.csv`, `review-*.md`, `data/partials/WS13-tablesT*-sources.csv` |
| **Table-decisions workflow** `wf_9789ccb4-b23` (task `wyn4hdfbh`, launched ~10:30) | 3 apply agents (prices / integration / lang-diar, disjoint tables) → 3 adversarial verifiers. Logs `data/scoring/tables/decisions-{prices,integration,lang-diar}.md`; new sources `data/partials/WS13-tablesDEC*-sources.csv` |
| Synthesis brief | Updated (scores only from results files; AA caveat; no-AA comparison) |
| Deliverables 02–13, review, verification report | Not started |

## 2. FINAL STATE (2026-12-14 15:02 IST)
- Report complete: 01–13 Markdown + styled HTML edition `report/index.html` (16 pages, 28 charts, 0 broken links).
- Zip: `../../stt-research-report-2026-12-14.zip` (1,671 files, 10.7 MB).
- Dropped by user decision: Deepgram, Sarvam AI, xAI/Grok, Inworld AI, Together AI host (HTTP 503).
- Outstanding (in 12-verification-report.md): §17 two-stage deliverable review (`workflows/scripts/stt-review.js`) not run;
  open table decisions in `data/scoring/tables/decisions-applied.md`; counsel items.

## 2. In-flight
- **Finish-now mode (user, ~11:00 IST, tokens running out).** Table-decisions workflow `wf_9789ccb4-b23` STOPPED (no row
  edits made); coordinator applied the verified subset (Google 0.96, Gladia live 0.4653, Linden-1 stream 0.40, senko
  licence unknown, conformer alias). Applied vs open: `data/scoring/tables/decisions-applied.md`. Scoring, leaderboards,
  matrices, TCO, charts and bibliography regenerated after those edits. Report writing is running in two workflows:
  part 1 `wf_b35e532b-b06` (03a, 04, 08, 10a) and part 2 `wf_186a02e8-cb9` (03b, 05, 06a, 06b, 07a, 07b, 09a, 09b → 10b,
  10c, 11 → 02a, 02b, 12). Document 12 is written by a synthesis writer; the §17 review workflow (`stt-review.js`) is
  NOT run (outstanding). After both finish: `python -I scripts/assemble_docs.py`, `build_bibliography.py`, then update
  the README status and the 01 register.
- `wf_9789ccb4-b23` (table decisions W17–W29). If the session died: read `data/scoring/tables/decisions-*.md`; a family
  whose log has no "## Verification" section is unfinished. Re-run only that family with a small new script modelled on
  the persisted one (archived as `workflows/scripts/stt-table-decisions.js`, args in `workflows/args/`), telling agents that edits
  carrying a `[W<n> 2026-12-14]` note prefix are already applied.

## 3. Ordered next steps
1. When the table-decisions workflow ends: read its result + the `## Verification` sections of `decisions-*.md`. Then
   `python -I scripts/merge_data.py` (picks up WS13 sources) → `python -I scripts/apply_openness.py` → merge again →
   `python -I scripts/derive_scores.py --check` (expect 0 problems).
2. `derive_scores.py` → `score.py` → no-AA variant (`derive_scores.py --variant noaa --exclude-evaluator "^Artificial Analysis"`
   then `score.py --variant noaa`) → hand-check 3–5 scores → `render_leaderboards.py` (→ `drafts/generated/lb-<board>.md`) →
   `build_matrices.py` (model/route/device/BYOK matrices) → `build_tco.py` → `build_charts.py` (+ rank charts) → `build_bibliography.py`.
3. Synthesis workflow **pre-written**: `workflows/scripts/stt-synthesis.js`, args `{root, date}` (optional `only: [keys]`).
   Wave 1 = 12 writers (03a, 03b, 04, 05, 06a, 06b, 07a, 07b, 08, 09a, 09b, 10a), wave 2 = 10b, 10c, 11, wave 3 = 02a, 02b.
   Writers write `drafts/sections/*.md` and include generated tables with `<!-- include: generated/<file>.md -->`;
   `03c-model-matrix.md` is already written. Then `python -I scripts/assemble_docs.py` builds 02–12.
4. Review workflow **pre-written**: `workflows/scripts/stt-review.js`, args `{root, date}`: Stage 1 (3 spec reviewers), Stage 2
   (5 evidence reviewers + VT-10 maths recomputation) → 6 fixers → re-review → writes `drafts/sections/12-verification-report.md`
   (incl. AA Terms §3.3 scraping item). Then assemble, `build_bibliography.py`, update README status + 01 task register
   (RT-14…RT-16), final summary (offer artifact publication in one line, internal-use note for AA data); rebuild the zip only if asked.

## 4. Key design facts (so you don't re-derive them)
- Scoring = `scripts/derive_scores.py` (groups/tables/checklists/catalog-rubrics → sub-scores 0–10; relevance weights 1.0/0.8/0.6/0.3 for levels 1–4; tier factors A 1.0, B 0.85, C 0.6, D 0.35)
  → `scripts/score.py` (renormalised weights over available criteria; coverage; confidence; provisional if coverage <70%, leaderboard-only identity, or a `required` criterion missing; sensitivity H0/R1/stress/2,000 Dirichlet, seed 20261212).
  Board eligibility + `required` criteria live in `data/scoring/boards.json`; criterion wiring in `data/scoring/groups/_board-criteria.json`.
- Boards: cloud-batch (A), cloud-realtime (C1), local-realtime (C2), local-mobile, local-desktop, local-server, noisy-meetings (E), multilingual (F), diarization (D), value-cloud (G1), value-local (G2), overall-production (cloud), overall-production-local (Leaderboard B).
- Hypothesis weights (accuracy/diarization/latency-speed/robustness/cost-or-hardware/integration-privacy-reliability): batch cloud 35/20/10/15/10/10; live cloud 25/20/30/10/5/10; local 30/20/15/10/15/10 — critique + sensitivity required by §09.
- Merge: `scripts/merge_data.py` (provenance, conflicts, route/name duplicates, exclusion of `not-found`/`rejected-identity` records, re-keys, alias + override files). `scripts/common.py` has eligibility/tier helpers.
- Notable data facts: grok-stt is a product name (Coval rows → grok-voice-transcribe-2.0); `anonymous/commercial-engine-2023` not-found (excluded); inworld-stt-1.5 and reson8/reson8 leaderboard-only;
  whisper tiny/base/medium/large have no serverless API (self-deploy only); nvidia/nemotron-asr-streaming is NIM under NVIDIA AI Enterprise licence (not open).
- Files by size (don't open casually): `data/model-benchmarks.csv`, `data/partials/*`, `workstreams/*.md`, `workstreams/WS10-audit/*.md` (50–75 KB each). Use `grep`/`python` slices.

- Open evidence items the synthesis writers and reviewers must carry (unresolved audit items, not field conflicts):
  Sortformer licence conflict (WS08 COM-F07); FlexML/.rai licences (WS08 COM-F17); CHiME-6 licence conflict (WS07 C13); WS05 NUM-09;
  WS06 COM-F12/F16; NVIDIA licence drift; pyannote 4.x telemetry; Moonshine non-English weights not MIT (WS09 ID-01, fixed in data);
  Mistral Voxtral 3 Public Preview: no ZDR, preview data may be used for training (WS01B C-01); Alibaba qwen3-asr offline 2027-03-01, purchases stop 2026-12-30;
  xAI grok-voice-transcribe-2.0 docs blocked (GA/release date single read); Reson8 price: AA $1.34/h vs vendor EUR 0.16/0.24 per h;
  lifecycle dates: OpenAI whisper-1/gpt-4o-transcribe family shutdown 2027-02-26; Mistral Transcribe 2 deprecated 2026-10-31 → retires 2027-04-30;
  Gemini 2.5 Pro shut down 2026-12-01; Gemini 2.0 Flash shut down 2026-06-01; Gemini 3.6 Flash retires 2027-01-28; Soniox v5 removal 2026-12-15 → v6; Rev fusion deprecated 2026-08-20.

## 5. Quick health checks (≈4 tool calls)
```bash
cd research/stt-intelligence
head -16 data/merge-report.md
python -I scripts/derive_scores.py --check | tail -25
ls data/aliases data/rekeys data/overrides data/reconcile | head -60
ls data/scoring/tables 2>/dev/null; ls data/scoring/tables/*.d 2>/dev/null | head -60
```
