# Coverage notes (coverage critic, attempt 1, 2026-12-13)

Scope: every benchmark key with ≥3 catalogued models that no comparison group selects
(`python -I scripts/derive_scores.py --uncovered` → `data/scoring/derived/uncovered.csv`), double counting
(`--overlaps`, plus a stricter cross-tag check), and board tags that no group feeds. Groups added by this pass are in
`data/scoring/groups/zz-coverage.json`.

## 1. Result in brief

| Check | Before | After | Action |
|---|---:|---:|---|
| Uncovered keys (≥3 catalogued models) | 134 keys / 2,299 rows | 133 keys / 2,291 rows | 1 chart-only group added (`zz-indic-diarbench-wder`); the other 133 keys stay out, with the reasons in §3 |
| `--overlaps` (same row, two groups, shared tag) | 0 | 0 | none needed; no family file edited |
| Stricter check: same row in two groups that feed the same board-criterion source through *different* tags (e.g. `accent` and `telephony` both feed robustness) | 0 | 0 | none needed |
| Same model and same value in two groups of one criterion (looks for duplicate captures) | 5 pairs | 5 pairs | none is copied evidence. They are coincidences between integer or 1-decimal values on different datasets of one AssemblyAI or OpenBench table, or quantised speaker-count accuracies on the same AMI sessions with two microphone set-ups |
| Board tags that no contributing group feeds | `diar-overlap` | `diar-overlap` | gap: the evidence does not exist in the CSV (§4) |
| `--check` problems that concern groups | 1 (`diar-overlap` matches no group) | 1 (same) | the other 19 problems are missing `tables/*.csv` files that other agents own |

Only one group was added, and it is chart-only. No uncovered key could become a **scored** group without breaking a
rule of `_SCORING-BRIEF.md` §3: double counting (composites, second captures, other statistics of a scored
measurement), mixed configurations, mixed harnesses, or a metric with no board criterion.

## 2. Group added (`zz-coverage.json`)

| group_id | tag | rows / catalogued models | why |
|---|---|---:|---|
| `zz-indic-diarbench-wder` | `chart-only` | 7 / 4 | Indic DiarBench WDER (S-WS05-061). It sits next to `multi-diarbench-der` and `multi-diarbench-cpwer`, which are chart-only for the same reasons: each system's aggregate covers only the languages it supports (so the scored audio differs, rule 9), and a ranked vendor (Sarvam) co-authored the benchmark. B-WS05-845 (GPT-4o, identity unresolved, WS10 ID-06) is excluded, as in the DER and cpWER groups. Validated with `--preview` and `--check` (no problems). |

## 3. Decision per uncovered key

Decision codes (the tables below list each key under its code; counts are rows/models that no group selects):

* **PRICE**: list-price rows. They belong in the `price-cloud-batch` / `price-cloud-stream` tables, not in comparison
  groups (brief §5).
* **AA-WS01C**: the WS01C capture (S-WS01C-077/079) of the same Artificial Analysis leaderboard that the `aa` groups
  take from WS03. The source-registry aliases are S-WS01C-079 = S-WS03-009 and S-WS01C-132 = S-WS03-008, and the values
  match to rounding or are a later 7-day median. Adding them would double count.
* **AA-LEGACY**: the AA `wordErrorRate` field. Its dataset and version are not documented, so it cannot be compared
  with AA-WER v2.2.
* **AA-LAT-PERDS**: AA per-dataset streaming latency. The `aa` family scores the aggregate "AA streaming (all datasets)"
  (`aa-latency-final-stream`), so latency is counted once.
* **AA-STREAM-CFG**: AA streaming rows (S-WS03-009) that are not the one configuration kept per model. They are
  AssemblyAI U3.5/U3.6 max-accuracy, Cartesia turn-detection endpoints, Nemotron 80/160/560 ms, Voxtral RT3 480 ms,
  and the alias rows `assemblyai/u3-rt-pro` (routed to universal-3-6-pro) and `soniox/stt-rt-v4` (alias of v5). This
  enforces rule 2 (one configuration per group). It applies to every WER, partial-WER and latency group.
* **CE-TIERC**: HF Community Evals model-repo YAML values at tier C. They are owner-pushed with `verified=false`; 37 of
  the 52 AMI rows are undated and others are dated after the 2026-06-24 normaliser change. Their normaliser era and
  authorship cannot be established (rules 3 and 4). Only the tier B rows are scored (`oal-ce-*`).
* **CE-COMPOSITE**: Community Evals `WER_mean` (its definition varies by entry, 7 or 8 sets) and RTFx (hardware not
  stated, A100 and H200 eras mixed).
* **COMPOSITE**: means or indices whose components are scored by other groups (rule 1). They are the AssemblyAI table
  means and headline means, the AssemblyAI vendor-run competitor diarization means, the OAL multilingual averages, the
  OAL v4 short-form average for the 9 models whose components are in `oal-ce-*`, the OAL v1.18.0 9-set average, the
  OpenBench macro-averages, Picovoice "Average of 4" and the SRB "all non-adversarial" average. The ETH language
  partition is also here: it is a second partition of the same 196.6 h that the scored ETH speaker-count bins already
  cover.
* **DUP-CAPTURE**: re-extractions of a source that is already scored. They are the WS02 and WS06 copies of the OAL
  arXiv v4 tables (values identical to the S-WS03-011 rows), the OAL vendor-repo YAML mirror, the WS01A Pipecat capture
  (same benchmark as S-WS03-027), the WS01A copies of the AssemblyAI diarization means, and the WS07 copy of the Indic
  DiarBench cpWER.
* **ALT-STAT**: another statistic or metric of a measurement that is already scored. Coval probe latency is scored as
  p50/p95 (`coval-probe-*`), so its mean is left out. Pipecat semantic WER is scored as pooled, so its mean is left out.
  The Picovoice VoxConverse JER is the same run as `local-picovoice-voxconverse-der`.
* **ALT-CFG**: other configurations of an evaluation that is already scored at one configuration (rule 2, no cherry
  picking). They are Feng et al. (float and W4 variants; W8A8 is scored), Söhler et al. (fp32, nf4 and HQQ; Quanto
  int8 is scored), Mistral Voxtral Realtime (other delays), NVIDIA CALLHOME (latency settings and post-processing
  variants), NVIDIA NIM RTFx (other stream counts, undisclosed data), FluidInference (M4 Pro and unspecified hardware,
  mixed normalisers, streaming chunk tiers, and LibriSpeech RTFx of the M5 Pro run that is already scored on the
  Earnings-22 file), and VoxNexus (other phones, and Whistle under Cactus re-decoding). Banfic et al. is here too: its
  batch rows are relays or re-runs of OAL averages (several identical to the OAL v4 values), and its streaming table runs each model at a different delay (0.56 s,
  2.4 s or 4.8 s) and "best config", so no single configuration has ≥3 models.
* **SUBSET-OVERLAP**: subsets that overlap a scored subset. The plain AssemblyAI "Short EN-xx" sets likely overlap the
  "(cleaner)" subsets, which are themselves chart-only to avoid counting the synthetic sentence pool twice. The Perle
  German-English rows are one component of the scored 4-pair mean. The ETH 1-speaker bin is not a diarization
  condition for meetings, and the `diar` family leaves it out deliberately.
* **HARNESS**: no single comparable harness, or a model identity that does not match the evaluation.
  * MOSI.AI AISHELL-4 / AliMeeting CER and cpCER: several comparator values are copied digit for digit from
    Microsoft's VibeVoice report (Gemini run on 240 s chunks), and the cpCER < CER contradiction is unexplained
    (WS05 C6/C17). This mixes harnesses (rule 4).
  * OpenBench CALLHOME and Earnings-21 speaker-attributed rows: the "parakeet-tdt-0.6b-v3" and
    "whisper-large-v3-turbo" entries are Argmax WhisperKit Pro compressed builds plus the SpeakerKit Pro diarizer,
    keyed to the upstream ids. The WDER therefore measures SpeakerKit, not the keyed model. The group would mix a
    cloud API with on-device builds, and the RTFx mixes an M2 Ultra with a cloud API.
  * AfriSpeech-Dialog collapse rows (48–100 % WER): the `multi` curator excluded these as evaluator chunking
    failures (WS07 C10).
  * Moonshine card: a vendor composite over only its own three models.
* **NO-CRITERION**: metrics that no board criterion reads.
  * Disk, RAM and energy: footprint is scored by the catalogue rubric, and `energy-local` feeds no board.
  * Qualcomm per-token decoder latency: this is neither end-to-end RTFx nor end-of-speech latency.
  * FireRed VAD false-alarm rate: a VAD task.
  * Diarization-pipeline RTFx (NVIDIA internal ~900 s, ETH): diarization-category models are not eligible on the
    speed boards, and diarization compute belongs to the `diar-compute` table.
* **SRB-CLEAN**: the unperturbed SRB baseline (3 models, 2024 versions, clean read-speech mixture). It is the
  reference that the scored NWERD groups are normalised against, and the same models already have OAL rows.

#### PRICE (7 keys, 292 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 73 | 40 | Artificial Analysis | AA price normalisation / list price | price_usd_per_1000_min (USD/1000 min) | B-WS03-006 |
| 73 | 40 | Artificial Analysis | AA price normalisation / list price | price_usd_per_hour (USD/hour) | B-WS03-007 |
| 55 | 28 | Artificial Analysis | AA price normalisation / streaming list price | price_usd_per_1000_min (USD/1000 min) | B-WS03-946 |
| 55 | 28 | Artificial Analysis | AA price normalisation / streaming list price | price_usd_per_hour (USD/hour) | B-WS03-947 |
| 23 | 11 | Artificial Analysis | AA price normalisation | price_usd_per_hour (USD/hour) | B-WS01C-212 |
| 8 | 4 | Together AI |  | price_usd_per_hour (USD/hour) | B-WS01C-017 |
| 5 | 4 | Cloudflare |  | price_usd_per_hour (USD/hour) | B-WS01C-011 |

#### AA-WS01C (7 keys, 120 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 22 | 11 | Artificial Analysis | AA STT batch speed benchmark / AA-WER datasets | RTFx (x realtime) | B-WS01C-151 |
| 22 | 11 | Artificial Analysis | AA-WER Index v2.2 (composite) / 50% AA-AgentTalk + 25% VoxPopuli-Cleaned-AA (en) + 25% Earnings22-Clea | WER (%) | B-WS01C-147 |
| 20 | 10 | Artificial Analysis | AA-AgentTalk (proprietary held-out) / 469 samples, 8-109 s, ~250 min | WER (%) | B-WS01C-148 |
| 20 | 10 | Artificial Analysis | Earnings22-Cleaned-AA / AA-cleaned subset; parent files ~14-22 min | WER (%) | B-WS01C-149 |
| 20 | 10 | Artificial Analysis | VoxPopuli-Cleaned-AA / English; 628 samples, 5-38 s | WER (%) | B-WS01C-150 |
| 8 | 4 | Artificial Analysis | AA streaming latency benchmark / AA-WER datasets (sample-weighted) | latency_final_ms (ms) | B-WS01C-211 |
| 8 | 4 | Artificial Analysis | AA-WER Streaming Index (composite) / 50% AA-AgentTalk + 25% VoxPopuli-Cleaned-AA (en) + 25% Earnings22-Clea | WER (%) | B-WS01C-210 |

#### AA-LEGACY (1 keys, 22 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 22 | 13 | Artificial Analysis | AA legacy field wordErrorRate (version not labelled on page) / unknown | WER (%) | B-WS03-316 |

#### AA-LAT-PERDS (6 keys, 330 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 55 | 28 | Artificial Analysis | AA-AgentTalk / measured from end-of-speech (SileroVAD) / force-endpoint signal | latency_final_ms (ms) | B-WS03-939 |
| 55 | 28 | Artificial Analysis | AA-AgentTalk / measured from end-of-speech (SileroVAD) / force-endpoint signal | latency_first_partial_ms (ms) | B-WS03-943 |
| 55 | 28 | Artificial Analysis | Earnings22-Cleaned-AA / measured from end-of-speech (SileroVAD) / force-endpoint signal | latency_final_ms (ms) | B-WS03-941 |
| 55 | 28 | Artificial Analysis | Earnings22-Cleaned-AA / measured from end-of-speech (SileroVAD) / force-endpoint signal | latency_first_partial_ms (ms) | B-WS03-945 |
| 55 | 28 | Artificial Analysis | VoxPopuli-Cleaned-AA / measured from end-of-speech (SileroVAD) / force-endpoint signal | latency_final_ms (ms) | B-WS03-940 |
| 55 | 28 | Artificial Analysis | VoxPopuli-Cleaned-AA / measured from end-of-speech (SileroVAD) / force-endpoint signal | latency_first_partial_ms (ms) | B-WS03-944 |

#### AA-STREAM-CFG (10 keys, 110 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 11 | 6 | Artificial Analysis | AA streaming (all datasets) / measured from end-of-speech (SileroVAD) / force-endpoint signal | latency_final_ms (ms) | B-WS03-1010 |
| 11 | 6 | Artificial Analysis | AA streaming (all datasets) / measured from end-of-speech (SileroVAD) / force-endpoint signal | latency_first_partial_ms (ms) | B-WS03-1014 |
| 11 | 6 | Artificial Analysis | AA-AgentTalk / final transcripts | WER (%) | B-WS03-1003 |
| 11 | 6 | Artificial Analysis | AA-AgentTalk / first partial after end-of-speech | WER_partial (%) | B-WS03-1007 |
| 11 | 6 | Artificial Analysis | AA-WER Streaming Index / first partial after end-of-speech | WER_partial (%) | B-WS03-1006 |
| 11 | 6 | Artificial Analysis | AA-WER Streaming Index (AgentTalk 50/VoxPopuli 25/Earnings22 25) / final transcripts | WER (%) | B-WS03-1002 |
| 11 | 6 | Artificial Analysis | Earnings22-Cleaned-AA / final transcripts; mostly ~30 s chunks | WER (%) | B-WS03-1005 |
| 11 | 6 | Artificial Analysis | Earnings22-Cleaned-AA / first partial after end-of-speech | WER_partial (%) | B-WS03-1009 |
| 11 | 6 | Artificial Analysis | VoxPopuli-Cleaned-AA / final transcripts | WER (%) | B-WS03-1004 |
| 11 | 6 | Artificial Analysis | VoxPopuli-Cleaned-AA / first partial after end-of-speech | WER_partial (%) | B-WS03-1008 |

#### CE-TIERC (8 keys, 406 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 52 | 35 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | AMI Meeting Corpus / test (ESB config, ~9 h; pre-cleaning) | WER (%) | B-WS03-2147 |
| 52 | 35 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | Earnings22 / test, ESB ~5 h short-segment subset (pre Earnings22-Cleaned-AA-chunked | WER (%) | B-WS03-2148 |
| 52 | 35 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | GigaSpeech / test (pre-cleaning; leaderboard switched to Gigaspeech-Cleaned 07-07-2 | WER (%) | B-WS03-2149 |
| 52 | 35 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | LibriSpeech / test.clean (ESB test-only sorted) | WER (%) | B-WS03-2150 |
| 52 | 35 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | LibriSpeech / test.other (ESB test-only sorted) | WER (%) | B-WS03-2151 |
| 52 | 35 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | SPGISpeech / test (ESB) | WER (%) | B-WS03-2154 |
| 52 | 35 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | VoxPopuli / test, original references (ESB) | WER (%) | B-WS03-2155 |
| 42 | 26 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | TED-LIUM v3 / test (ESB; removed from leaderboard 20-05-2026) | WER (%) | B-WS03-2074 |

#### CE-COMPOSITE (2 keys, 127 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 66 | 46 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | Open ASR Leaderboard mean WER as published in model-repo .eval_results YAML / mean over the public sets present at the time (definition varies by en | WER_mean (%) | B-WS03-2152 |
| 61 | 43 | HF Community Evals - hf-audio/open-asr-leaderboard dataset l | Open ASR Leaderboard RTFx as published in model-repo .eval_results YAML / whole short-form run | RTFx (x) | B-WS03-2153 |

#### COMPOSITE (35 keys, 385 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 22 | 9 | Picovoice speech-to-text-benchmark (vendor-run) | Average of 4 / English test | WER (%) | B-WS03-1943 |
| 15 | 13 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark suite (8 headline benchmarks) / [Mean error per benchmark (%, lower is better), one column per table b | mean_rank (rank) | B-WS03-3748 |
| 15 | 13 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark: WER, clean (mean over sets) / [Mean error per benchmark (%, lower is better), one column per table b | WER (%) | B-WS03-3740 |
| 15 | 13 | AssemblyAI Research (vendor self-benchmark) | Mean of table columns / mean [Per-dataset WER, clean-reference datasets (%, lower is better)] | WER (%) | B-WS03-3917 |
| 15 | 13 | AssemblyAI Research (vendor self-benchmark) | Mean of table columns / mean [Per-dataset WER, verbatim-reference datasets (%, lower is better | WER (%) | B-WS03-4037 |
| 15 | 13 | AssemblyAI Research (vendor self-benchmark) | Mean of table columns / mean [Per-dataset accented-speech WER (%, lower is better)] | WER (%) | B-WS03-4290 |
| 15 | 13 | AssemblyAI Research (vendor self-benchmark) | Mean of table columns / mean [Per-dataset code-switching WER (%, lower is better)] | WER (%) | B-WS03-4713 |
| 15 | 13 | AssemblyAI Research (vendor self-benchmark) | Mean of table columns / mean [Per-language error rate (lower is better)] | WER (%) | B-WS03-4866 |
| 14 | 12 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark: Entities (mean over sets) / [Mean error per benchmark (%, lower is better), one column per table b | missed_entity_rate (%) | B-WS03-3743 |
| 14 | 12 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark: WER, accented (mean over sets) / [Mean error per benchmark (%, lower is better), one column per table b | WER (%) | B-WS03-3742 |
| 14 | 12 | AssemblyAI Research (vendor self-benchmark) | Mean of table columns / mean [Missed-entity error rate by entity type (%, lower is better)] | missed_entity_rate (%) | B-WS03-4359 |
| 13 | 12 | HF Open ASR Leaderboard (arXiv 2510.06961 v4 snapshot) | Open ASR Leaderboard multilingual (CoVoST-2, FLEURS, MLS) / average over de/fr/it/es/pt | WER (%) | B-WS03-1751 |
| 13 | 11 | Open ASR Leaderboard v1.18.0 (relayed in Cohere Transcribe 2 | Open ASR Leaderboard EN short-form / 9-set average (AMI-Cleaned, Earnings22-Cleaned-AA-chunked, GigaSpeech- | WER (%) | B-WS02-090 |
| 12 | 10 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark: Code-switching (mean over sets) / [Mean error per benchmark (%, lower is better), one column per table b | WER (%) | B-WS03-3746 |
| 12 | 10 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark: WER, verbatim (mean over sets) / [Mean error per benchmark (%, lower is better), one column per table b | WER (%) | B-WS03-3741 |
| 12 | 10 | Hugging Face Open ASR Leaderboard (paper v4) | Open ASR Leaderboard multilingual (FLEURS + CoVoST-2 + MLS) / macro avg DE/FR/IT/ES/PT | WER (%) | B-WS07-058 |
| 11 | 9 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark: Multilingual (mean over sets) / [Mean error per benchmark (%, lower is better), one column per table b | WER (%) | B-WS03-3747 |
| 11 | 10 | AssemblyAI (vendor-run, competitor) | AssemblyAI realtime diarization set mean / CALLHOME 40 + AMI 24 + DiPCo 10 + NOTSOFAR 129 files | DER (%) | B-WS05-651 |
| 11 | 10 | AssemblyAI (vendor-run, competitor) | AssemblyAI realtime diarization set mean / CALLHOME 40 + AMI 24 + DiPCo 10 + NOTSOFAR 129 files | cpWER (%) | B-WS05-652 |
| 10 | 9 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark: DER (mean over sets) / [Mean error per benchmark (%, lower is better), one column per table b | DER (%) | B-WS03-3745 |
| 10 | 9 | AssemblyAI Research (vendor self-benchmark) | AssemblyAI benchmark: cpWER (mean over sets) / [Mean error per benchmark (%, lower is better), one column per table b | cpWER (%) | B-WS03-3744 |
| 10 | 9 | AssemblyAI Research (vendor self-benchmark) | Mean of table columns / mean [Per-dataset DER (%, lower is better)] | DER (%) | B-WS03-4590 |
| 10 | 9 | AssemblyAI Research (vendor self-benchmark) | Mean of table columns / mean [Per-dataset cpWER (%, lower is better)] | cpWER (%) | B-WS03-4506 |
| 10 | 9 | AssemblyAI (vendor-run, competitor) | AssemblyAI pre-recorded cpWER mean / AMI, CallHome, DiPCo, NOTSOFAR | cpWER (%) | B-WS05-752 |
| 10 | 9 | AssemblyAI (vendor-run, competitor) | AssemblyAI pre-recorded diarization mean / AMI, CallHome, DiPCo, NOTSOFAR, VoxConverse, MSDWild | DER (%) | B-WS05-751 |
| 10 | 8 | HF Open ASR Leaderboard (arXiv 2510.06961 v4 snapshot) | Open ASR Leaderboard short-form English average (AMI, Earnings22 5h subset, GigaSpeech, Li / macro-average of 8 test sets (pre-cleaning versions) | WER (%) | B-WS03-1701 |
| 6 | 6 | Argmax OpenBench (vendor-run harness) | OpenBench macro-average / datasets evaluated by that system (AWS excludes AMI) | DER (%) | B-WS05-447 |
| 6 | 6 | Argmax OpenBench (vendor-run harness) | OpenBench macro-average | RTFx (x) | B-WS05-449 |
| 6 | 6 | Argmax OpenBench (vendor-run harness) | OpenBench macro-average / datasets evaluated by that system (AWS excludes AMI) | speaker_count_accuracy (%) | B-WS05-448 |
| 6 | 5 | ETH Zurich (independent) | ETH combined (CALLHOME+VoxConverse+AMI+AliMeeting) / language=Zho | DER (%) | B-WS05-360 |
| 6 | 5 | ETH Zurich (independent) | ETH combined (CALLHOME+VoxConverse+AMI+AliMeeting) / language=Eng | DER (%) | B-WS05-366 |
| 6 | 5 | ETH Zurich (independent) | ETH combined (CALLHOME+VoxConverse+AMI+AliMeeting) / language=Deu | DER (%) | B-WS05-372 |
| 6 | 5 | ETH Zurich (independent) | ETH combined (CALLHOME+VoxConverse+AMI+AliMeeting) / language=Jpn | DER (%) | B-WS05-378 |
| 6 | 5 | ETH Zurich (independent) | ETH combined (CALLHOME+VoxConverse+AMI+AliMeeting) / language=Spa | DER (%) | B-WS05-384 |
| 3 | 3 | Shah et al. (SRB) | Speech Robust Bench / all non-adversarial | NWERD (normalized score) | B-WS06-008 |

#### DUP-CAPTURE (9 keys, 58 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 15 | 15 | Pipecat/Daily | Pipecat/Daily STT benchmark (pipecat-ai/smart-turn-data-v3.1-train) / 1,000 English single-turn samples | semantic_WER_pooled (%) | B-WS01A-055 |
| 11 | 11 | Open ASR Leaderboard (paper v4) | Open ASR Leaderboard short-form EN / test | WER (%) | B-WS02-065 |
| 6 | 3 | Indic DiarBench authors | Indic DiarBench / supported languages only, duration-weighted | cpWER (%) | B-WS07-050 |
| 6 | 6 | Open ASR Leaderboard (paper v4) | OAL multilingual / de/fr/it/es/pt average | WER (%) | B-WS02-066 |
| 5 | 5 | Open ASR Leaderboard (paper v4) | OAL long-form EN / test | WER (%) | B-WS02-067 |
| 5 | 5 | OAL (vendor-repo mirror) | AMI / test (OAL original split) | WER (%) | B-WS02-010 |
| 4 | 4 | AssemblyAI (competitor run) | AssemblyAI realtime diarization benchmark (CALLHOME, AMI, DiPCo, NOTSOFAR) / mean of 4 corpora | DER (%) | B-WS01A-037 |
| 3 | 3 | AssemblyAI (competitor run) | AssemblyAI pre-recorded diarization benchmark (public corpora) / AMI, CallHome, DiPCo, NOTSOFAR, VoxConverse, MSDWild (mean of 6) | DER (%) | B-WS01A-027 |
| 3 | 3 | Open ASR Leaderboard | Open ASR Leaderboard English short-form / average | WER (%) | B-WS06-081 |

#### ALT-STAT (4 keys, 90 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 30 | 21 | Coval Benchmarks (benchmarks.coval.ai; open runner) | Coval stt-probe-v1 (one fixed clip) / latency probe every 30 min | latency_final_ms_mean (ms) | B-WS03-3108 |
| 27 | 19 | Coval Benchmarks (benchmarks.coval.ai; open runner) | Coval stt-probe-v1 (one fixed clip) / latency probe every 30 min | latency_first_partial_ms_mean (ms) | B-WS03-3111 |
| 27 | 19 | Pipecat stt-benchmark (Daily/Pipecat team; open code) | pipecat-ai/stt-benchmark-data (from smart-turn-data-v3.1-train) / 1000 single English user turns | semantic_WER_mean (%) | B-WS03-3187 |
| 6 | 4 | Picovoice (vendor-run, competitor) | VoxConverse / English test subset | JER (%) | B-WS05-772 |

#### ALT-CFG (15 keys, 124 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 20 | 5 | Feng et al. (Qualcomm AI Research, arXiv) | Open ASR Leaderboard (7 datasets avg) | WER (%) | B-WS08-307 |
| 12 | 4 | VoxNexus (vendor paper) | single 7.744 s English utterance | RTF (ratio) | B-WS08-377 |
| 12 | 7 | Banfic et al. (Microsoft ORT team, arXiv) | Open ASR Leaderboard English (8 sets avg) | WER (%) | B-WS08-277 |
| 10 | 4 | Banfic et al. (Microsoft ORT team, arXiv) | Open ASR Leaderboard English (8 sets) | RTFx (x) | B-WS08-278 |
| 10 | 3 | Söhler et al. (independent, arXiv) | LibriSpeech / test-clean | WER (%) | B-WS08-232 |
| 10 | 3 | Söhler et al. (independent, arXiv) | LibriSpeech / test-other | WER (%) | B-WS08-233 |
| 8 | 3 | NVIDIA (developer-reported) | CALLHOME / part 2 full | DER (%) | B-WS05-170 |
| 7 | 4 | FluidInference (runtime vendor) | LibriSpeech / test-clean (2620 files) | RTFx (x) | B-WS08-103 |
| 7 | 4 | FluidInference (runtime vendor) | LibriSpeech / test-clean (2620 files) | WER (%) | B-WS08-102 |
| 6 | 3 | NVIDIA (developer-reported) | CALLHOME / CH109 | DER (%) | B-WS05-219 |
| 5 | 4 | FluidInference (runtime vendor) | LibriSpeech / test-clean | RTFx (x) | B-WS08-066 |
| 5 | 3 | Mistral AI (vendor) Voxtral Realtime report | FLEURS / 13 languages macro avg (ar de en es fr hi it ja ko nl pt ru zh; CER fo | WER (%) | B-WS07-128 |
| 5 | 3 | Mistral AI (vendor) Voxtral Realtime report | Mozilla Common Voice (version not stated) / 12 languages macro avg (Arabic excluded, all >45%) | WER (%) | B-WS07-129 |
| 4 | 3 | NVIDIA | Not disclosed | RTFx (x real-time) | B-WS01C-037 |
| 3 | 3 | FluidInference (runtime vendor) | LibriSpeech / test-other | RTFx (x) | B-WS08-067 |

#### SUBSET-OVERLAP (7 keys, 80 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 14 | 12 | AssemblyAI Research (vendor self-benchmark) | Short EN-DE / [Per-dataset code-switching WER (%, lower is better)] | WER (%) | B-WS03-4719 |
| 14 | 12 | AssemblyAI Research (vendor self-benchmark) | Short EN-ES / [Per-dataset code-switching WER (%, lower is better)] | WER (%) | B-WS03-4720 |
| 14 | 12 | AssemblyAI Research (vendor self-benchmark) | Short EN-FR / [Per-dataset code-switching WER (%, lower is better)] | WER (%) | B-WS03-4721 |
| 14 | 12 | AssemblyAI Research (vendor self-benchmark) | Short EN-IT / [Per-dataset code-switching WER (%, lower is better)] | WER (%) | B-WS03-4722 |
| 14 | 12 | AssemblyAI Research (vendor self-benchmark) | Short EN-PT / [Per-dataset code-switching WER (%, lower is better)] | WER (%) | B-WS03-4723 |
| 6 | 5 | ETH Zurich (independent) | ETH combined (CALLHOME+VoxConverse+AMI+AliMeeting) / 1 speaker | DER (%) | B-WS05-390 |
| 4 | 3 | Perle AI (Abdoli et al.) | Perle-ai/ASR_Code_Switch / German-English only (300 samples) | WER (%) | B-WS07-044 |

#### HARNESS (12 keys, 54 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 7 | 3 | MOSI.AI (developer-run comparison) | AISHELL-4 | CER (%) | B-WS05-264 |
| 7 | 3 | MOSI.AI (developer-run comparison) | AISHELL-4 | cpCER (%) | B-WS05-265 |
| 7 | 3 | MOSI.AI (developer-run comparison) | AliMeeting | CER (%) | B-WS05-266 |
| 7 | 3 | MOSI.AI (developer-run comparison) | AliMeeting | cpCER (%) | B-WS05-267 |
| 5 | 4 | AfriSpeech-MultiBench authors (Intron Health) | AfriSpeech-Dialog (in AfriSpeech-MultiBench) / Diag subset | WER (%) | B-WS07-109 |
| 3 | 3 | Argmax OpenBench (vendor-run harness) | CALLHOME / English (LDC97S42) | RTFx (x) | B-WS05-577 |
| 3 | 3 | Argmax OpenBench (vendor-run harness) | CALLHOME / English (LDC97S42) | WDER (%) | B-WS05-576 |
| 3 | 3 | Argmax OpenBench (vendor-run harness) | CALLHOME / English (LDC97S42) | WER (%) | B-WS05-575 |
| 3 | 3 | Argmax OpenBench (vendor-run harness) | Earnings-21 | RTFx (x) | B-WS05-580 |
| 3 | 3 | Argmax OpenBench (vendor-run harness) | Earnings-21 | WDER (%) | B-WS05-579 |
| 3 | 3 | Argmax OpenBench (vendor-run harness) | Earnings-21 | WER (%) | B-WS05-578 |
| 3 | 3 | Moonshine AI (card) | Open ASR benchmark (8 sets incl. LibriSpeech, TED-LIUM) / average | WER (%) | B-WS02-145 |

#### NO-CRITERION (9 keys, 90 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 25 | 3 | Qualcomm (vendor) | n/a (latency profile) / per decoded token | latency_per_token_ms (ms) | B-WS08-142 |
| 14 | 6 | Picovoice speech-to-text-benchmark (vendor-run) | n/a / model files | disk_mb (MB) | B-WS03-1989 |
| 14 | 3 | NVIDIA (developer-reported) | internal ~900 s recordings | RTFx (x) | B-WS05-123 |
| 9 | 6 | FluidInference (runtime vendor) | n/a | disk_mb (MB) | B-WS08-063 |
| 7 | 4 | Chakravarty (independent, arXiv) | OpenSLR clean speech clip / 328 s clean audio | ram_mb (MB) | B-WS08-339 |
| 7 | 4 | Chakravarty (independent, arXiv) | OpenSLR clean speech clip / 328 s clean audio | energy (J) | B-WS08-322 |
| 5 | 4 | ETH Zurich (independent) | ETH combined average | RTFx (x) | B-WS05-424 |
| 5 | 5 | ggml-org (maintainer) | n/a (static) | disk_mb (MiB) | B-WS08-035 |
| 4 | 4 | FireRedTeam (vendor) | FLEURS-VAD-102 / 9,443 files, ~100 per language, 102 languages, manual labels | false_alarm_rate (%) | B-WS06-315 |

#### SRB-CLEAN (1 keys, 3 rows)

| rows | cat. models | evaluator | dataset / subset | metric (unit) | example ids |
|---:|---:|---|---|---|---|
| 3 | 3 | Shah et al. (SRB) | Speech Robust Bench (English clean sets) / clean | WER (%) | B-WS06-005 |

## 4. Board tags without evidence, and thin tags

**`diar-overlap` (diarization / overlap): no group, and no evidence in the CSV that could form one.** A group needs
overlap-region DER (or crosstalk missed-speech and confusion) from one harness and one protocol for ≥3 catalogued
diarization systems. What exists:

* pyannoteAI self-reported crosstalk DER components: 2 models only (precision-2 and precision-3, B-WS05-599..608),
  pooled over 15 datasets, collar not stated.
* Univ. Arizona + CMU, AMI IHM-Mix overlapped-regions DER: 1 row, model not catalogued (B-WS05-865).
* Chen et al., LibriCSS overlap-ratio WER: a separation/ASR benchmark, no catalogued model (B-WS06-071/073/075).

WS05 §4.7 confirms that "no vendor publishes overlap-region DER except pyannoteAI". The diarization/overlap criterion
will be empty, and `score.py` renormalises over the criteria that are available. To close the gap, run the WS05 §4.8
protocol: pyannote.metrics overlap-region DER on AMI-SDM / NOTSOFAR-1 for the shortlisted diarizers
(community-1, precision-2/3, Nemotron 3, Sortformer v2.1, DiariZen).

All other tags used by `_board-criteria.json` have at least one contributing group. Several are thin, and the boards
should read them with low confidence:

| Tag / criterion | Evidence today | What is missing |
|---|---|---|
| `farfield` (noisy-meetings/farfield_accuracy: 22 models) | Only `coval-wildasr-farfield`: simulated distance re-render, streaming APIs | Real far-field meeting WER (NOTSOFAR-1, CHiME-6/8, AMI-SDM) from one harness for ≥3 catalogued batch or local models. The CSV has AMI-SDM WER for 1 catalogued model (Microsoft Research), CHiME-6 for 1 (Whisper paper), and the MOSI.AI CER rows excluded above. Batch-only and local models get no far-field score. |
| `telephony` (24 models) | Coval phone-codec simulation (streaming) and SRB audio-processing (3 models) | WER on real phone-line audio (CALLHOME, Switchboard) from one harness. The only candidate with ≥3 models is the OpenBench CALLHOME WER, excluded above (Argmax SDK builds keyed to upstream ids, mixed cloud and local). |
| `latency-stream-local` (local-realtime/latency: 3 models) | `local-picovoice-stream-word-emission-latency` (vendor-run, tier C) | Picovoice "word emission latency" is closer to a partial-word delay than to final latency from end of speech (rule 7). The `local` curator should confirm this. No independent on-device final-latency benchmark exists in the CSV. |
| `speed-local-mobile` (local-mobile/speed: 5 models) | `local-voxnexus-camon40pro-rtf` (one 7.7 s utterance, ×0.5) | Phone RTF on a long multi-utterance English set for ≥3 catalogued models. |
| `speed-local-apple` | `local-fluidaudio-m5pro-earnings22-1h-rtfx` (3 Core ML builds, vendor) | An independent Apple-silicon throughput comparison. |
| `diar-quality-stream` (local-realtime/attribution: 0 models) | AssemblyAI real-time diarization table only (vendor-run, cloud services only) | Streaming DER for local streaming diarizers (Sortformer v2/v2.1, Nemotron 3 at one low-latency setting) from one harness. The NVIDIA paper has only 2 streaming systems at matched latency. The `attribution-stream` table is also absent. |

## 5. Notes for the coordinator (no change made)

* `overall-production/accuracy` combines `wer-batch` and `wer-stream`. 8 catalogued models (Amazon Transcribe,
  AssemblyAI U3.5 Pro, Deepgram Nova-3, Gladia Solaria-1, Chirp 3, Inworld STT-1, Grok Voice Transcribe 2.0,
  Speechmatics Enhanced) therefore get the AA datasets once per configuration, batch and streaming. These are
  different rows and different configurations, so `--overlaps` does not flag them. The double weight is a property of
  the criterion design.
* If the WS03 owner can date the 47 Community Evals AMI rows whose YAML entry source is "open-asr-leaderboard
  (user hf-audio)", for example from commit dates, then the pre-2026-06-24 ones could join the `oal-ce-*` groups. That
  would extend AMI and Earnings-22 coverage from 13 to up to 48 catalogued models (13 tier B and 35 tier C).
