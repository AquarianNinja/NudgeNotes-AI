# 01 — Research Plan, Design and Task Register

**Programme:** Global Speech-to-Text Intelligence & Model Selection Framework
**Plan date:** 2026-12-12 · **Specification:** [`Meeting Research.md`](../../Meeting%20Research.md) (authoritative)
**Status legend:** `PLANNED` → `IN-PROGRESS` → `DRAFTED` → `AUDITED` → `VERIFIED` (a task is never marked
VERIFIED merely because an answer was generated; it needs an independent audit pass and source checks).

---

## 1. How the Superpowers methodology was applied (and what was *not* available)

The Superpowers repository (<https://github.com/obra/superpowers>, MIT, Jesse Vincent / Prime Radiant) was
inspected on 2026-12-12: README plus the `SKILL.md` files for `dispatching-parallel-agents`,
`subagent-driven-development`, `verification-before-completion`, `systematic-debugging` and `writing-plans`.

**Native Superpowers skills are not installed in this environment** (installed plugins: data, document-skills,
enterprise-search, productivity). The methodology is therefore *reproduced*, not invoked. Independent subagents
*are* available (Claude Code `Agent` tool), so parallel workstreams are real, separate agents with no shared
session history.

| Superpowers skill | Software meaning | Research adaptation used here |
|---|---|---|
| using-superpowers | Check for an applicable skill before acting | Every workstream starts from the shared brief and the spec section that governs it |
| brainstorming | Clarify intent and design before building | §2–§6 of this document: scope, taxonomy, eligibility, metrics, biases — fixed *before* any ranking |
| writing-plans | Small tasks with exact files, interfaces and verification steps | §8 work packages: each has an output file, schema, evidence requirement and validation test |
| dispatching-parallel-agents | One agent per independent domain, dispatched concurrently | 10 independent research agents (WS01A … WS09), self-contained briefs, no session history |
| subagent-driven-development | Fresh subagent per task; two-stage review (spec, quality); ledger | Workstream → independent auditor (WS10) → synthesis agents → Review Stage 1 (spec) + Stage 2 (evidence) |
| executing-plans | Execute the plan, final review | Coordinator merges partial datasets with scripts, runs the scoring model, writes deliverables |
| test-driven-development | Write the failing test first | §7 *research validation tests* defined before evidence collection; models must pass them to be ranked |
| systematic-debugging | Root cause before fixes | Contradiction protocol (§6.4): hypothesis → evidence → verdict for every conflicting number |
| requesting-code-review | Pre-review checklist | Independent evidence review: auditor receives raw outputs, not the coordinator's conclusions |
| receiving-code-review | Respond to review rigorously, don't blindly accept | Every audit finding gets a recorded disposition: corrected / rejected-with-evidence / unresolved |
| verification-before-completion | Evidence before any completion claim | Final gate (§9): every significant claim traced to a source with an evidence tier |

**What this programme does not do:** it does not run ASR benchmarks, install models, test devices or perform a
security audit. All performance figures are *published evidence* with their original conditions. §11 of the
spec's practical benchmark protocol is delivered as a reproducible methodology for later execution.

---

## 2. Brainstorm — scope and boundaries

**In scope**
- Speech-to-text for multi-speaker meetings: cloud APIs (proprietary and hosted open-weight), downloadable models
  for offline inference, streaming and batch modes.
- Speaker diarization (native and standalone), audio preprocessing (VAD, denoise, AEC, separation), forced alignment.
- Integration facts: identifiers, endpoints, pricing, limits, BYOK, retention, residency, licensing, deprecation.
- Platform capture constraints (iOS, Android, Windows, macOS, web browsers) and lawful consent-based workflows.

**Out of scope**
- Summarisation / note-generation LLMs (only audio-LLMs that *transcribe* are in scope).
- Text-to-speech, voice cloning, wake-word engines, translation-only products.
- Writing application code; running new benchmarks.

## 3. Brainstorm — mandatory product capabilities (from spec §03)

| # | Capability | Research consequence |
|---|---|---|
| C1 | ≥30 distinct cloud-capable models | Discover 40–60 candidates; count *underlying models*, not hosting routes |
| C2 | ≥10 genuinely local-only models | Verified downloadable weights **and** a working offline inference path |
| C3 | BYOK | Per-provider: can an end-user key be used directly; ToS constraints |
| C4 | Live microphone transcription | Native streaming APIs / local streaming models |
| C5 | Acoustic capture of phone/speaker playback | Far-field + loudspeaker robustness evidence; OS restrictions |
| C6 | Uploaded file transcription | File size / duration / format limits |
| C7 | Real-time and post-recording diarization | Streaming vs offline diarization, separately ranked |
| C8 | Speaker-attributed, timestamp-aligned transcripts | Word timestamps, alignment, cpWER/tcpWER evidence |
| C9 | Multilingual, accents, code-switching | Multilingual + code-switch benchmarks |
| C10 | User-controlled model selection | Catalog metadata, presets, lifecycle status |

## 4. Brainstorm — taxonomy (categories are never conflated)

| Category | Definition used in this research | Examples (illustrative, verified later) |
|---|---|---|
| Dedicated ASR model | Model trained primarily for speech→text | Whisper, Parakeet, Canary, Nova |
| Multimodal audio-language model (audio-LLM) | General LLM that accepts audio and can transcribe; prone to different failure modes (omissions, paraphrase, hallucination) | Gemini, GPT-4o audio, Voxtral, Qwen-Omni |
| Proprietary transcription service | Closed model behind a vendor API | Deepgram, AssemblyAI, Speechmatics |
| Open-source model | OSI-approved licence for code **and** weights, training code available | — (rare; flagged per model) |
| Open-weight model | Downloadable weights, licence may restrict use | Whisper (MIT), Parakeet (CC-BY-4.0) |
| Cloud inference provider | Hosts someone else's model | Groq, Fireworks, Together, Cloudflare |
| Local inference runtime | Software that executes a model on-device | whisper.cpp, CTranslate2, Core ML, sherpa-onnx |
| Speaker diarization system | "Who spoke when", anonymous speaker labels | pyannote, Sortformer, DiariZen |
| Speaker recognition / identification / verification | Mapping a voice to a *known identity* (biometric) — **not** diarization | ECAPA embeddings + enrolment |
| Source separation | Splitting overlapped speech into streams | — |
| Preprocessing | VAD, noise suppression, AEC, dereverberation | Silero VAD, DeepFilterNet |

## 5. Brainstorm — one ranking or many?

A single universal ranking is **not** appropriate. Evidence: (a) batch accuracy and streaming latency trade off
against each other; (b) clean read-speech WER (LibriSpeech) correlates poorly with far-field meeting WER;
(c) local models are bounded by device RAM/compute that cloud models ignore; (d) diarization is frequently a
separate component. The programme therefore produces **ten independent rankings** (spec §09), each with its own
comparison groups. A model's position in one board says nothing about its position in another.

## 6. Brainstorm — evaluation design

### 6.1 Eligibility criteria
- **Cloud board:** identity verified on an official page; callable API available to new customers on 2026-12-12;
  not retired. Preview models allowed but labelled. Each *underlying model* counts once.
- **Local board:** downloadable weights (or equivalent OS-provided on-device artifact, labelled separately) and a
  documented offline inference path. OS engines (e.g. Apple on-device) are listed but flagged as non-downloadable.
- **Performance boards:** require at least one comparable measurement (same dataset + normaliser + evaluator group).
  Otherwise the model goes to a *provisional* group, never ranked by guesswork.

### 6.2 Metrics (direction)
WER↓, CER↓, S/I/D↓, RTF↓, RTFx↑, time-to-first-partial↓, time-to-final↓, stabilisation/flicker↓, P50/P95/P99↓,
long-form WER↓, hallucination rate↓, timestamp error (ms)↓, entity/number accuracy↑, DER↓, JER↓, cpWER↓, tcpWER↓,
speaker-count error↓, price ($/h)↓, RAM/VRAM/disk↓, energy (J or %battery/h)↓.

### 6.3 Benchmark priority for meeting relevance
1 (highest) multi-speaker conversational far-field: NOTSOFAR-1, CHiME-6/7/8, AMI SDM/MDM, AliMeeting, AISHELL-4
2 conversational close-talk / telephony: AMI IHM, CALLHOME, Switchboard/Fisher, Earnings-21/22
3 accented / multilingual / code-switching: FLEURS, Common Voice, EdAcc, CS benchmarks
4 read / clean speech: LibriSpeech, SPGISpeech, TED-LIUM — reported but down-weighted

### 6.4 Contradiction protocol (systematic-debugging)
For each conflicting figure: state hypothesis (revision / normaliser / subset / chunking / hardware / batch size /
language setting / date) → collect the differing conditions → verdict (*explained*, *partly explained*,
*unexplained — both figures retained*).

### 6.5 Evidence quality
Tiers A/B/C/D/Unknown (spec §18) plus relevance (meeting-like?), recency (≤12 months preferred), methodology
transparency and reproducibility. Vendor-reported numbers are always Tier C.

### 6.6 Known limitations (anticipated)
- No new measurements; heavy reliance on two independent leaderboards with partial meeting coverage.
- Proprietary models change silently behind stable names; leaderboard runs may predate current snapshots.
- Pricing is volatile and frequently negotiated; list prices only.
- Mobile performance evidence is mostly community-reported (Tier D).

### 6.7 Potential biases
Vendor benchmark selection bias · English-centric datasets · leaderboard normaliser favouring Whisper-style
output · popularity/visibility bias toward US vendors · recency bias toward newest releases · survivorship
(failed/retired models disappear from comparisons) · contamination (public test sets inside training data).

---

## 7. Research validation tests (TDD adaptation — defined before evidence collection)

| Test | Rule | Applied in |
|---|---|---|
| VT-01 Cloud identity | Official page names the exact model/API id and it is callable today | WS01A/B/C, WS10 |
| VT-02 Local availability | Weights or equivalent artifact downloadable + documented offline path | WS02, WS08, WS10 |
| VT-03 Comparable evidence | ≥1 measurement in a shared comparison group before a performance rank | Synthesis |
| VT-04 Native diarization | Official docs or reproducible evidence; otherwise "external only" | WS05, WS01x |
| VT-05 Traceable numbers | Every number has dataset, conditions, evaluator, date, URL | All |
| VT-06 Licence | Weight + code licence read on primary source before "commercially usable" | WS09, WS10 |
| VT-07 No duplicates | One record per underlying model; hosts are routes | Merge script |
| VT-08 Lifecycle | Deprecation/retirement checked on official changelog | WS01x, WS10 |
| VT-09 Counts | ≥30 cloud and ≥10 local *verified* models, or explicit shortfall | Review Stage 1 |
| VT-10 Maths | Scoring script recomputes every published score; sensitivity analysis run | Review Stage 2 |

---

## 8. Ranking methodology (initial hypothesis H0 and revised weights R1)

### 8.1 Critique of the hypothesis weights (spec §09)
1. **Diarization weighted at 20 % inside ASR boards double-penalises good ASR models** that lack native
   diarization even though any ASR can be paired with an external diarizer. R1 reduces it and ranks diarization
   separately (Board 8), scoring ASR on *speaker-attribution readiness* (native diarization quality **or** word
   timestamp quality for alignment).
2. **"Integration, privacy and reliability" at 10 % is too low** for a product handling meeting audio under BYOK:
   retention controls, residency, SLA and API stability are adoption blockers, not tie-breakers. R1 raises it.
3. **Local "cost or hardware efficiency" conflates RAM, disk, speed and energy.** R1 splits speed (15 %) from
   footprint (20 %).
4. **Live cloud cost at 5 % is defensible** (streaming is usually priced per minute and differences are smaller
   than latency differences) but raised to 10 % because streaming minutes dominate cost in a live-first product.

### 8.2 Weight sets

| Criterion | Batch cloud H0 | Batch cloud **R1** | Live cloud H0 | Live cloud **R1** | Local H0 | Local **R1** |
|---|---:|---:|---:|---:|---:|---:|
| Meeting transcription accuracy | 35 | **35** | 25 | **25** | 30 | **30** |
| Speaker diarization / attribution readiness | 20 | **15** | 20 | **10** | 20 | **10** |
| Latency / processing speed | 10 | **5** | 30 | **30** | 15 | **15** |
| Noise and accent robustness | 15 | **15** | 10 | **10** | 10 | **10** |
| Cost (cloud) / hardware footprint (local) | 10 | **10** | 5 | **10** | 15 | **20** |
| Integration, privacy and reliability | 10 | **20** | 10 | **15** | 10 | **15** |
| **Total** | 100 | 100 | 100 | 100 | 100 | 100 |

Other boards (R1): Noisy meetings — far-field/overlap accuracy 45, speaker attribution 20, telephony/loudspeaker
robustness 15, long-form stability/hallucination 20. Multilingual — multilingual WER 35, code-switching 25, accent
robustness 20, language coverage 20. Diarization — meeting DER 40, overlap handling 15, streaming capability 10,
speaker-count/long-form consistency 10, compute/offline 10, integration/licence 15. Value — cost (or footprint) 50,
accuracy 35, integration 15.

### 8.3 Sub-score rubrics (0–10, higher is better)
- **Accuracy:** within a comparison group *g* (same dataset, normaliser, evaluator), `s_g = 10 × WER_best,g / WER_model,g`.
  The criterion score is the tier-weighted mean of `s_g` over groups the model appears in, with meeting-relevance
  weights 1.0 / 0.8 / 0.6 / 0.3 for priority levels 1–4 (§6.3). Incompatible groups are never pooled into one WER.
- **Latency (live):** final-transcript latency bands: <300 ms = 10, <500 = 8, <800 = 6, <1500 = 4, <3000 = 2, else 1;
  adjusted ±1 for partial stability evidence. Batch speed: relative RTFx within a hardware group, log-scaled.
- **Cost:** `10 − 2 × log2(price / cheapest_in_board)`, floored at 0 (2× price → 8, 4× → 6).
- **Footprint (local):** RAM band (≤1 GB = 10, ≤2 = 8, ≤4 = 6, ≤8 = 4, ≤16 = 2, >16 = 1) averaged with disk band.
- **Integration/privacy/reliability:** checklist points (SDKs, streaming protocol, docs, SLA/GA status, zero-retention
  or no-training option, data residency, BYOK, licence clarity, lifecycle stability).
- **Robustness / diarization / multilingual:** comparison-group method when numbers exist; otherwise a documented
  rubric judgement tagged with its evidence tier.

### 8.4 Missing data, confidence and sensitivity
- Missing criteria are **not** zero. The weighted score is renormalised over available criteria; *coverage* = share
  of weight with evidence. Coverage < 70 % → model listed in a **provisional** group below ranked entries.
- **Confidence** = coverage × weighted mean tier factor (A 1.0, B 0.85, C 0.6, D 0.35, Unknown 0). Labels:
  ≥0.65 High, 0.40–0.65 Medium, <0.40 Low.
- **Sensitivity:** each board is re-scored under H0, R1, accuracy-heavy, latency-heavy, cost-heavy and 2,000
  Dirichlet-perturbed weight vectors around R1; we report each model's rank range (5th–95th percentile) and the
  Spearman correlation between H0 and R1 rankings. Implemented in `scripts/score.py` (standard library only).

### 8.5 Board inventory (spec §09 rankings → scoring boards in `data/scoring/boards.json`)

| Spec ranking | Board id | Leaderboard | Notes |
|---|---|---|---|
| 1 Cloud batch | `cloud-batch` | A | ≥30 verified underlying models targeted |
| 2 Cloud real-time | `cloud-realtime` | C1 | Streaming APIs only |
| — Local real-time | `local-realtime` | C2 | Added: on-device streaming latency is not comparable with network latency |
| 3 Local mobile | `local-mobile` | B (device column) | Footprint weighted 25 % |
| 4 Local desktop | `local-desktop` | B (device column) | |
| 5 Local workstation/server | `local-server` | B (device column) | Footprint weighted 5 % |
| 6 Noisy multi-speaker meetings | `noisy-meetings` | E | Far-field / overlap evidence only |
| 7 Multilingual + code-switching | `multilingual` | F | |
| 8 Speaker diarization | `diarization` | D | Standalone and native systems in separate groups |
| 9 Cost efficiency | `value-cloud`, `value-local` | G1, G2 | Cloud cost and local compute ranked separately |
| 10 Overall production suitability | `overall-production` (cloud), `overall-production-local` (= Leaderboard B) | A/B | **Split deliberately:** cloud and local accuracy evidence come from incompatible comparison groups, so one pooled score would be the "misleading universal score" spec §09 prohibits |

---

## 9. Work packages and research task register

| Task ID | Objective | Workstream | Depends on | Evidence required | Status | Findings | Verification | Outstanding questions |
|---|---|---|---|---|---|---|---|---|
| RT-01 | Methodology inspection + research design | Coordinator | — | Superpowers README + SKILL.md files | DONE | This document | Self-checked against spec §01–§05 | — |
| RT-02 | Cloud ASR discovery: North American hyperscalers + specialist APIs (identity, API, pricing, retention, BYOK) | WS01A | RT-01 | Official docs, pricing pages, changelogs | DONE (audited) | `workstreams/WS01A-*.md` | WS10 | — |
| RT-03 | Cloud ASR discovery: European, Asian, Indian, other regional providers | WS01B | RT-01 | Official docs (incl. non-English) | DONE (audited) | `workstreams/WS01B-*.md` | WS10 | — |
| RT-04 | Cloud-hosted open-weight routes (Groq, Fireworks, Together, NIM, Cloudflare, etc.) | WS01C | RT-01 | Host docs, pricing | DONE (audited) | `workstreams/WS01C-*.md` | WS10 | — |
| RT-05 | Local/offline ASR discovery (20–30 → 10) | WS02 | RT-01 | Model cards, repos, licences | DONE (audited) | `workstreams/WS02-*.md` | WS10 | — |
| RT-06 | Leaderboards + accuracy/latency/performance intelligence | WS03 | RT-01 | Leaderboard methodology, papers | DONE (audited) | `workstreams/WS03-*.md` | WS10 | — |
| RT-07 | Speaker diarization intelligence | WS05 | RT-01 | Papers, model cards, vendor docs | DONE (audited) | `workstreams/WS05-*.md` | WS10 | — |
| RT-08 | Real-world meeting audio, preprocessing, platform capture rules, consent | WS06 | RT-01 | Papers, Apple/Google/Microsoft docs | DONE (audited) | `workstreams/WS06-*.md` | WS10 | — |
| RT-09 | Benchmark datasets + multilingual / code-switching evidence | WS07 | RT-01 | Dataset pages, papers | DONE (audited) | `workstreams/WS07-*.md` | WS10 | — |
| RT-10 | Edge runtimes, quantization, device compatibility | WS08 | RT-01 | Runtime repos, benchmarks | DONE (audited) | `workstreams/WS08-*.md` | WS10 | — |
| RT-11 | Licensing, security, privacy | WS09 | RT-01 | Licence texts, ToS, privacy policies | DONE (audited) | `workstreams/WS09-*.md` | WS10 | — |
| RT-12 | Independent audit of RT-02…RT-11 | WS10 | RT-02…RT-11 | Re-verification of sampled claims | DONE | `workstreams/WS10-audit/` (one file per workstream) | Coordinator disposition | — |
| RT-13 | Merge datasets, de-duplicate, build catalog | Coordinator | RT-12 | Partial JSON/CSV | DONE | `data/*.json/csv`, `data/merge-report.md`, `data/reconcile/` (WS11 + WS12) | Merge script checks (VT-07) | — |
| RT-14 | Scoring + sensitivity + Pareto charts | Coordinator / synthesis | RT-13 | Scoring inputs with tiers | DONE | `data/scoring/`, `charts/` | Script recomputation (VT-10) | 13 boards + no-AA variant, 0 problems (2026-12-14) |
| RT-15 | Leaderboards A–G, combinations, architecture, roadmap | Synthesis agents | RT-14 | Workstreams + audit | DONE | `03`–`11` | Review Stage 1 + 2 | Written 2026-12-14 |
| RT-16 | Review Stage 1 (spec compliance) + Stage 2 (evidence integrity), fix loop | Independent reviewers | RT-15 | All deliverables | NOT RUN | `12-verification-report.md` | Final gate | Skipped on 2026-12-14 (finish-now decision); data-level reviews summarised in 12 |

Live status is maintained in [`README.md`](README.md#status).
