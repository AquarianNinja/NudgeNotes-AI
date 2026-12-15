# WS03 — Independent Leaderboard Intelligence + Accuracy, Latency and Performance Intelligence

Status: COMPLETE (published evidence only; nothing was run or installed). Audited and corrected by WS10 on 2026-12-13: corrections are marked "WS10 audit" inline and summarised in §7; disposition log: `workstreams/WS10-audit/WS03.md`.
Research dates: 2026-12-12 to 2026-12-13. Spec: `Meeting Research.md` §06 Agents 03 and 04, §11, §12.
Outputs: this report; `data/partials/WS03-benchmarks.csv` (4,994 rows, `B-WS03-001` to `B-WS03-4994`; rows 4988–4994 are vendor list prices added by the WS10 audit);
`data/partials/WS03-sources.csv` (75 sources, `S-WS03-001` to `S-WS03-075`; 040–075 added by the WS10 audit; 074 and 075 are recorded as not read). No models JSON: the models here are covered by the model-discovery workstreams.

How to read the numbers: every CSV row keeps its own evaluator, which is its comparison group. A WER from Artificial Analysis and a WER from Coval are different measurements on different audio with different normalisers. Do not rank them against each other (§4 explains why they differ).

---

## 1. Scope and method

What was covered:
- Part 1: leaderboards and benchmarks.
- Part 2: performance datapoints.
- Part 3: a metrics guide.
- Part 4: root-cause analysis of contradictions.

How the evidence was collected:
- Live pages and APIs were read with `curl` and saved as untrusted files.
- Next.js pages (Artificial Analysis, Coval) were decoded from their embedded RSC/JSON-LD payloads.
- arXiv papers were read as HTML.
- Leaderboard source code was read from GitHub and from the HF Space repository.
- All values were converted to % and ms.
- Small helper scripts parsed the tables into the CSV. No values were typed from memory.

Tier rules as applied:

| Tier | Applied to |
|---|---|
| A | Open code + open data + third-party run: HF Open ASR Leaderboard paper snapshot (S-WS03-011); Coval WER sweeps (S-WS03-026) |
| B | Independent, but with a closed or partly closed harness, a proprietary test set, an LLM judge, or a single-region network measurement: Artificial Analysis (S-WS03-008/009; half of AA-WER is a proprietary held-out set); Coval latency; Pipecat (LLM-judged semantic WER, Gemini-generated references); arXiv papers; Community-Evals entries confirmed as leaderboard numbers |
| C | Vendor-run or owner-reported: Picovoice (S-WS03-012); AssemblyAI benchmark pages (S-WS03-031); owner-authored or unverified Community-Evals YAMLs |
| D | Community / status-only: Papers with Code redirect |

Access blockers. These were documented, not circumvented.
- The corporate proxy blocks `*.hf.space`, the Gradio runtime of the Open ASR Leaderboard, FFASR and other Spaces.
- It also blocks the HF CDN `us.aws.cdn.hf.co`, which serves bucket and xet file contents.
- `deepgram.com/learn/...` returned "Access denied" (HTTP 503).
- The HF leaderboard results dataset `hf-audio/open-asr-leaderboard-results` returns HTTP 401 (private).
- The public bucket `hf-audio/asr_leaderboard_h200` can be listed (3,163 files, 141 open-model folders) but not read.
- The GitHub REST API hit its anonymous rate limit. Atom feeds and raw files were used instead.
- **So the current (v1.19.0, 12-12-2026) HF leaderboard table could not be read.** HF numbers here come from:
  - the arXiv snapshot (27 Mar 2026, old dataset mix, A100);
  - the HF "Community Evals" API, which holds a mix of eras;
  - the HF blogs.

**Artificial Analysis data-use terms (WS10 audit, COM-05; checked 2026-12-13; not legal advice).** About 1,700 CSV rows (34%) come from Artificial Analysis (S-WS03-008/009/010). Their use is restricted:
- AA Data Platform Terms v1.1, revised 2026-08-19, which also govern the free API tier (S-WS03-040):
  - §1.7: Internal Use only (research and decision-making inside the organisation).
  - §2.3: public citation only as brief, attributed data points, "not in a structured, tabular, or machine-readable format".
  - §2.4(c): no raw Data in "any customer-facing product, API, dashboard, or service".
  - §2.4(d): no combining with third-party data into a product or dataset for third parties.
  - §2.5: no product for third parties whose purpose is "benchmarking, ranking, comparison ... or model/provider selection guidance" without AA's consent.
  - §2.6(d): no ML training on the Data.
  - §5.1: attribution is mandatory.
  - §7.1: AA owns the Data.
- AA website Terms of Use, revised 2026-09-15 (S-WS03-041): §2.1 "personal, noncommercial use"; §3.3 no "automated agents or scripts" to "strip, scrape, or mine data". The scripted page decoding described above falls under this clause.
- Consequences:
  - Every AA row in the CSV is tagged internal-use only.
  - The AA tables in this report are for internal decision-making. They must not be copied into a user-facing model catalogue, leaderboard or "Lowest Cost" preset without AA's written consent and counsel review.
  - Future refreshes should use a registered AA account or API, not page scraping.

## 2. Discovery log

There were 41 candidates: 27 used (fully or partly) and 14 rejected, blocked or kept for discovery only. In the table, "Used" lists what was extracted; "Rejected" and "Blocked" give the reason.

| # | Candidate | Type | Status | Notes |
|---|---|---|---|---|
| 1 | Artificial Analysis STT, non-streaming (AA-WER v2.2) | leaderboard | Used, S-WS03-008/010 | 73 host×model rows: AgentTalk / VoxPopuli-Cleaned-AA / Earnings22-Cleaned-AA, speed factor, price |
| 2 | Artificial Analysis STT, streaming | leaderboard | Used, S-WS03-009 | 55 configurations: final and partial WER, time-to-final, time-to-first-partial, price |
| 3 | Artificial Analysis Diarization Index v1.1 | leaderboard | Used, S-WS03-008/010 | 25 systems: WDER index with 95% CI, NOTSOFAR-1, speaker bands, cpWER |
| 4 | HF Open ASR Leaderboard Space | leaderboard | Partly used, S-WS03-001/002 | Runtime blocked; methodology and version history read from the Space source (`init.py`, `constants.py`) |
| 5 | github.com/huggingface/open_asr_leaderboard | repo | Used, S-WS03-003..006 | Eval scripts, normaliser, API rules, benchmark-fitting README |
| 6 | Bucket hf-audio/asr_leaderboard_h200 | dataset-page | Listing only, S-WS03-007 | 141 open-model folders with `.score.json` files; contents on blocked CDN |
| 7 | hf-audio/open-asr-leaderboard-results | dataset | Rejected (HTTP 401) | Private results CSVs |
| 8 | arXiv 2510.06961 v4 (Open ASR Leaderboard paper) | paper | Used, S-WS03-011 | Tables 3–5: 86 models, short-form / multilingual / long-form averages and RTFx |
| 9 | HF Community Evals API (hf-audio/open-asr-leaderboard) | leaderboard | Used, S-WS03-018 | 68 model repos (66 with a mean) × 12 tasks; mixed eras; authorship checked per repo |
| 10 | HF model hub (ASR pipeline tag) | model-card | Used for id checks only | Confirmed repo ids, e.g. `nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B`, `CohereLabs/cohere-transcribe-2.0` |
| 11 | Papers with Code speech-recognition task | leaderboard | Rejected (defunct), S-WS03-029 | HTTP 302 to huggingface.co/papers/trending |
| 12 | ISCA archive | paper | Discovery only, S-WS03-030 | Reachable; no numbers taken |
| 13 | HF blogs: private data, Voice Arena (Global South), Liva accents | blog-independent | Used, S-WS03-013..015 | Dataset composition of the private and accent sets |
| 14 | FFASR leaderboard (Treble + HF) Space | leaderboard | Partly used, S-WS03-016/017 | Runtime blocked; results in a private bucket; source code read |
| 15 | FFASR paper (arXiv 2609.38897) | paper | Used, S-WS03-020 | Aggregate WER over 15 systems by SNR and movement |
| 16 | Voice Code Bench (HF blog, 2026-12-02) | blog-independent | Used, S-WS03-028 | Entity-match (CTEM) values for 2 models |
| 17 | Picovoice speech-to-text-benchmark | repo | Used, S-WS03-012 (Tier C) | Vendor-run; LibriSpeech / TED-LIUM / CommonVoice WER, word emission latency, core-hours |
| 18 | Coval Benchmarks (benchmarks.coval.ai + repo) | leaderboard | Used, S-WS03-026 | 34 streaming systems, 7 conditions, TTFS/TTFT p50/p95 |
| 19 | Pipecat stt-benchmark | repo | Used, S-WS03-027 | 25 snapshot rows + 2 README updates; TTFS P50/P95/P99, semantic WER |
| 20 | AssemblyAI Benchmarks (batch + realtime reports) | blog-vendor | Batch tables used, S-WS03-031 (Tier C) | 15 systems × ~40 sets; realtime report (31 systems) not extracted |
| 21 | Soniox benchmarks page | blog-vendor | Discovery only, S-WS03-032 | HTTP 200, not extracted |
| 22 | soniox/soniox-compare | repo | Rejected | Side-by-side demo tool, not a benchmark with published results |
| 23 | Gladia benchmarks page | blog-vendor | Discovery only, S-WS03-033 | Vendor comparison page |
| 24 | Deepgram STT benchmarks page | blog-vendor | Blocked (proxy 503) | — |
| 25 | Speechmatics accuracy-benchmarks URL | blog-vendor | Rejected (404) | — |
| 26 | MLPerf Inference Datacenter (MLCommons) | official-docs | Rejected, S-WS03-034 | Accelerator benchmark, not an STT model comparison |
| 27 | ML-SUPERB (Interspeech 2025 challenge) | leaderboard | Discovery only, S-WS03-035 | Challenge-era multilingual benchmark |
| 28 | ESB datasets | dataset-page | Context, S-WS03-036 | Origin of the original leaderboard test sets |
| 29 | Hume AI accent leaderboard Space | leaderboard | Rejected (401/404) | Not reachable |
| 30 | "RW-Voice EQ ASR" Space | leaderboard | Blocked (hf.space) | Not investigated |
| 31 | Open TTS Leaderboard | leaderboard | Rejected (out of scope) | TTS |
| 32 | HALAS (arXiv 2606.23048) | paper | Used, S-WS03-019 | Hallucination / looping / WER for 7 open models |
| 33 | Benchmark optimisation (arXiv 2608.19936) | paper | Used, S-WS03-021 | Reference-error reproduction rates for 11 models |
| 34 | WildASR (arXiv 2603.25727) | paper | Used, S-WS03-022 | 7 systems; environmental degradation tables and hallucination error rate (HER) |
| 35 | SHALLOW (arXiv 2510.16567) | paper | Abstract only, S-WS03-023 | Hallucination taxonomy and metrics |
| 36 | Number normalisation and WER (arXiv 2609.21084) | paper | Abstract only, S-WS03-024 | Normalisation can move WER by >2 pp |
| 37 | LongSpeech (arXiv 2601.13539) | paper | Discovery only, S-WS03-025 | ~10-minute long-form benchmark |
| 38 | Whisper-CD (arXiv 2603.06193) | paper | Discovery only, S-WS03-037 | Long-form hallucination mechanisms |
| 39 | AfriSpeech-MultiBench (arXiv 2511.14255) | paper | Discovery only, S-WS03-038 | African-accented English |
| 40 | Swiss German contamination (arXiv 2606.07608) | paper | Discovery only, S-WS03-039 | Contamination and convention mismatch |
| 41 | speechbrain/benchmarks | repo | Rejected | Recipe benchmarks, not a cross-model ASR leaderboard |

## 3. Findings

### 3.1 Benchmark methodology register

**3.1a — What each benchmark measures and how**

| Benchmark (tier) | What and how | Datasets | Evaluation date | Model versions | Hardware / setup | Languages |
|---|---|---|---|---|---|---|
| HF Open ASR Leaderboard, current v1.19.0 (A if readable) | Maintainers run open models on HF Jobs and APIs with vendor keys. WER and RTFx come from the same run. Max batch size, untimed warm-up, same decoding hyper-parameters on all datasets. Entry rule: average WER <10% | AMI-Cleaned, Earnings22-Cleaned-AA-chunked, Gigaspeech-Cleaned, SPGISpeech, URGENT24, Voice Arena Monsoon en-IN, VoxPopuli-AA-Cleaned, Private scripted / conversational (Appen, DataoceanAI, Liva EG/NG); long-form Earnings21/22 + CORAAL; VoiceCodeBench | Live; v1.19.0 dated 12-12-2026 | HF repo id plus per-family Docker image; API model id | 1× H200 141 GB since 24-06-2026 (A100 before) | EN; multilingual de, fr, it, es, pt, nl, hy, zh (CER), hi, ur, vi |
| HF OALB arXiv snapshot (A) | Same harness | Old 8-set mix: AMI, Earnings22 (5 h subset), GigaSpeech, LibriSpeech clean/other, SPGISpeech, TED-LIUM v3, VoxPopuli; multilingual FLEURS / CoVoST-2 / MLS; long-form Earnings21/22, TED-LIUM, CORAAL | Snapshot 27-03-2026 | 86 models (74 open) | Open models: A100-SXM4-80GB, batch 64 (adaptive). API systems: vendor infrastructure, no RTFx (WS10 audit, N-08) | EN + de/fr/it/es/pt |
| HF Community Evals (B/C) | `.eval_results` YAML in model repos, aggregated by HF; `verified=false` for all 66 | Old task ids (LibriSpeech, TED-LIUM, VoxPopuli, ...) plus `voxpopuli_cleaned_aa` | Mixed: 2022 to 2026-12-12 | Not stated | Not stated | EN |
| AA batch, AA-WER v2.2 (B) | Vendor APIs at default settings, one prompt where allowed ("Transcribe the audio verbatim..."). Speed factor = audio duration / response time including network; the bar is a 7-day median (per the WS10 verifier, of daily points that are each the median of 4 randomized measurements). Test-file length: **conflicting** (WS03 recorded "10-minute files"; the WS10 verifier found no file length on AA's methodology page, only a worked example; not re-read; WS10 audit, ID-26). Price normalised per 1,000 min: an AA-normalised cost, not necessarily a published list price (token- and compute-billed routes are AA estimates; region not stated; see §3.3 price notes; WS10 audit, COM-06/COM-19) | AA-AgentTalk (proprietary held-out: 469 clips, ~250 min) 50%; VoxPopuli-Cleaned-AA (628 clips) 25%; Earnings22-Cleaned-AA (6 full calls, ~115 min) 25% | v2.2 since May 2026; page read 2026-12-12 | Host API id recorded (`model_revision` column) | Vendor clouds (network included) | EN |
| AA streaming (B) | Real-time 20 ms chunks; forced endpoint at SileroVAD end of speech. Latencies measured **after end of speech**; sample-weighted **means only** (no P50/P95) | Same three sets | Page read 2026-12-12 | Host API id | Vendor clouds | EN |
| AA Diarization Index v1.1 (B) | WDER = (wrong-speaker + missed words) / scored words; equal mean of 2 / 3–4 / 5–8 speaker bands; 95% CI. AA cpWER variant uses a 5 s collar | 97 conversations, ~6.8 h: proprietary + NOTSOFAR-1 | Dec 2026 | Host API id | Vendor clouds | EN |
| Coval (WER A, latency B) | Quality sweep: every item, re-run when the model or dataset version changes. Latency probe: one clip every 30 min, 100 ms chunks, TTFS from a shared VAD anchor, connection set-up excluded | stt-v3 (877–897 voice-agent turns from pipecat-ai data); WildASR (FLEURS-derived) clean / clipping / far-field / noise-gap / phone-codec (277–284 each); accent (844–845) | Latency: last 24 h; WER: 30-day / latest sweep; read 2026-12-13 | Provider versioned ids | Cloud Run, us-east-1 | EN |
| Pipecat stt-benchmark (B) | Real Pipecat pipeline with Silero VAD (stop 0.2 s); one bot and one connection per sample; TTFS = last final transcript − speech end | 1,000 single English turns (pipecat-ai/stt-benchmark-data) | Snapshot 23–26 Nov 2026, plus README updates 10 Dec 2026 | Pipecat integration defaults, co-tuned with each vendor | AWS c7i.4xlarge, us-west-2, Pipecat 1.17.0 | EN |
| FFASR (B) | Held-out far-field set built from Treble high-fidelity simulated room impulse responses; leaderboard protocol | 14 rooms, 15 talkers, 9 conditions (near-field, static and moving × 3 SNR bands, lab real vs simulated) | Paper 2026-09-30; launched 24-06-2026 | 15 "leading systems" (names only in a figure) | 1× L4, batch 1 | EN |
| Picovoice (C) | Vendor-run batch and streaming engines; word-emission latency on 100 LibriSpeech files; core-hours on Ryzen 9 5900X | LibriSpeech, TED-LIUM, CommonVoice | Repo pushed 2026-12-07; run date not stated | Engine names | Local CPU / cloud APIs | EN + some others |
| AssemblyAI benchmarks (C) | One production run per vendor API at default settings, paired-bootstrap ties; a cell is shown only if ≥90% of files returned | ~40 sets: clean / verbatim / accented / entities / cpWER / DER / code-switching / multilingual (incl. AMI headset, Earnings-21/22 full, CORAAL long-form, PriMock57, Rev16, NOTSOFAR) | Snapshot 2026-11-14 (others Aug–Oct 2026) | Vendor Table 9 ids | Vendor APIs | EN + 9 languages |
| WildASR (B) | Controlled perturbations of real speech | FLEURS / MagicData degradations; demographic and linguistic subsets | Paper Mar 2026 | 7 systems, versions not pinned | APIs / local | ZH, EN, JA, KO |
| HALAS (B) | Human-annotated hallucination spans | Earnings-22 segments chosen for high inter-model disagreement | Paper Jun 2026 | 7 open models | Not stated | EN |
| Benchmark optimisation (B) | Behavioural probes: does the model reproduce *erroneous* references? | VoxPopuli-AA human-annotated reference edits | Paper Aug 2026 | 11 models | n/a | EN |

**3.1b — Normalisation, limitations, contamination risk**

| Benchmark | Text normalisation | Main limitations | Contamination risk |
|---|---|---|---|
| HF OALB current | Whisper-style English normaliser with kaldialign compound merge (since 24-06-2026); multilingual per-language normaliser; Hindi lattice references (voi-oiwer scorer) | Per-split private scores not published; API RTFx includes the network; failed API requests stored as empty transcripts; long-form OpenAI uploads chunked to ~10 min (25 MB limit) | Medium. Public sets are widely trained on. Mitigations: private sets, cleaned references, "benchmark fitting" diagnostics |
| HF OALB snapshot | Pre-June-2026 normaliser | Superseded mix (TED-LIUM and LibriSpeech since removed; uncleaned references) | Higher: public sets only. The paper relied on TED-LIUM v3's non-commercial licence as a mitigation; that is weak protection (an NC licence does not stop training). TED-LIUM was removed on 20-05-2026 "due to license change in original data"; its current licence is **Not Independently Verified** (openslr.org/51 "Resource not found", HF LIUM/tedlium HTTP 401; S-WS03-074). Do not use TED-LIUM commercially without re-checking (WS10 audit, COM-16) |
| HF Community Evals | As per entry (not stated) | `mean_wer` definition changes between entries (8-set vs 7-set); 16 repos have owner-authored eval commits; 43 have unknown authorship | High: self-reports |
| AA batch | Whisper normaliser + AA extensions (IDs, phone numbers, spelled letters, US/UK spelling, times, ranges, versions, code/URL forms) | Earnings22 only 6 calls; closed harness; API ids can change silently | Low for AgentTalk (held out); medium for VoxPopuli and Earnings22 (public) |
| AA streaming | Same as AA batch | Means only; one network location; forced endpointing helps services that support it | Same as AA batch |
| AA diarization | Word-level WDER | 6.8 h; partly proprietary | Medium (NOTSOFAR-1 public) |
| Coval | whisper-normalizer EnglishTextNormalizer + Coval rules (NORM_VERSION 5; jiwer 4.0.0) | Latency from 1 clip × 47 probes / 24 h in one region; stt-v3 references model-generated then hand-fixed | Public sets; Coval itself warns providers may have trained on them |
| Pipecat | LLM judge (Claude Sonnet 5.5) ignores formatting, fillers and number formats | Single short turns (no long-form or multi-speaker); references Gemini-generated + human-reviewed; README rows can be updated after the snapshot | Public dataset; possible reference bias toward Gemini-family outputs |
| FFASR | Whisper EnglishTextNormalizer | Per-model numbers only in a figure; simulated rooms (measured vs simulated office lab: mean absolute difference 1.7 pp, signed +1.3 pp) | Low (held-out simulated audio) |
| Picovoice | Repo's own normaliser | Read speech only; vendor ranks its own engines | Public read-speech sets |
| AssemblyAI | Whisper normaliser (+ entity rules) | Vendor-run; vendors whose terms forbid benchmarking excluded; runs months apart | Public + internal sets |
| WildASR | Per paper | Versions not pinned | Real speech; FLEURS public |
| HALAS | BasicTextNormalizer for WER | Hard segments only: rates are **not** deployment frequencies | Earnings-22 public |
| Benchmark optimisation | Leaderboard normaliser | Probe, not proof | Measures contamination directly |

### 3.2 HF Open ASR Leaderboard: methodology, versions, accessible numbers

Methodology was verified from the Space source v1.19.0 on 2026-12-12 (S-WS03-002/003/005).

| Aspect | Current state |
|---|---|
| Tracks | English short-form; multilingual; English long-form; private accent data; VoiceCodeBench CTEM (Critical Token Entity Match) |
| Default English average | Macro-average of the 9 sets in §3.1a (private sets enter the average since 24-07-2026) |
| Removed from default | TED-LIUM v3 (20-05-2026, "license change in original data"); LibriSpeech (02-11-2026); open models with >10% average WER on the default public sets: futo-org/asr4all-m, asr4all-s, abr-ai/niagara-9m, 19m, 38m (**18-11-2026, v1.16.1**; WS10 audit, N-07: was "16-11-2026", a date with no registry entry) |
| Models removed from the leaderboard (WS10 audit, ID-16; Space `init.py` VERSIONS, read 2026-12-13) | 18-11-2026 (v1.16.1): the five >10% models above. 20-11-2026 (v1.16.2): FermionResearch/Phonon-2, distil-whisper/distil-large-v3.5. 25-11-2026 (v1.16.3): bosonai/higgs-audio-v3-stt, Edge0/ARK-ASR-3B, HojoAI/Hojo-ASR-V1. 09-12-2026 (v1.18.2): nvidia/canary-qwen-2.5b, Edge0/Audio8-ASR-0.1B, FunAudioLLM/Fun-ASR-Nano-2512-hf. The registry gives no reason for these removals except the 18-11-2026 one. CSV rows for these models carry a "removed from OALB" note |
| Normaliser | Whisper-style English normaliser; kaldialign compound merge from 24-06-2026 (v1.2.0); normaliser tag fix in v1.15.0 |
| Hardware | 1× H200 141 GB from 24-06-2026 (v1.2.0); long-form re-run on H200 with the new normaliser 26-10-2026 (v1.13.0) |
| RTFx | Audio seconds / compute seconds, from the same run as WER, max batch size, warm-up not timed. API RTFx = audio duration / request time (must be >1) |
| Contamination controls | Private held-out sets. "Benchmark fitting" tab (21-08-2026, v1.8.0): VoxPopuli reference-error agreement (ref / (ref + consensus) over 600 disagreements) and reference rendering agreement (spelling / initialism / number / lexical) |
| Latest additions | Cohere Transcribe 2.0 / 2.0 Nano (07-12-2026); SperoAI Odesa-1 (09-12-2026; canary-qwen-2.5b removed); GigaAM-Multilingual-v2 (12-12-2026) |

Best available HF numbers: the arXiv snapshot (27-03-2026; A100; old 8-set mix, not comparable to v1.19.0).

| # | model_id | Short-form avg WER % | RTFx (A100) |
|---|---|---|---|
| 1 | coherelabs/cohere-transcribe-03-2026 | 5.42 | 525 |
| 2 | zoom/scribe_v1 | 5.47 | API |
| 3 | ibm-granite/granite-4.0-1b-speech | 5.52 | 280 |
| 4 | nvidia/canary-qwen-2.5b | 5.63 | 418 |
| 5 | qwen/qwen3-asr-1.7b | 5.76 | 148 |
| 6 | ibm-granite/granite-speech-3.3-8b | 5.76 | 145 |
| 7 | elevenlabs/scribe_v2 | 5.83 | API |
| 8 | ibm-granite/granite-speech-3.3-2b | 6.00 | 271 |
| 9 | microsoft/phi-4-multimodal-instruct | 6.02 | 151 |
| 10 | nvidia/parakeet-tdt-0.6b-v2 | 6.05 | 3,390 |
| 11 | assemblyai/universal-3-pro **[DEPRECATED 2026-11-17]** | 6.21 | API |
| 12 | nvidia/parakeet-tdt-0.6b-v3 | 6.32 | 3,330 |

WS10 audit (N-06): renumbered to match arXiv 2510.06961v4 Table 3 (S-WS03-011; CSV B-WS03-1701..1720).
- The original list skipped #8 Granite Speech 3.3 2B (6.00 / 271) and #11 AssemblyAI Universal-3 Pro (6.21), so Phi-4, Parakeet v2 and Parakeet v3 were shown as #8–#10.
- Parakeet v3 is kept at #12 because §3.2 and §4 refer to it.

Long-form vs short-form (same snapshot). Long-form WER is 1.3–2× the short-form WER. Autoregressive LLM decoders lose most of their throughput. The two averages use different corpora, so the ratio is an indicator, not a measured long-form penalty (WS10 audit, N-09; see §4 C13):

| model_id | Short-form WER | Long-form WER | Short-form RTFx | Long-form RTFx |
|---|---|---|---|---|
| elevenlabs/scribe_v2 | 5.83 | 7.32 | API | API |
| coherelabs/cohere-transcribe-03-2026 | 5.42 | 9.73 | 525 | 418 |
| nvidia/parakeet-tdt-0.6b-v3 | 6.32 | 10.7 | 3,330 | 1,000 |
| nvidia/canary-qwen-2.5b | 5.63 | 11.2 | 418 | **16** |
| openai/whisper-large-v3 | 7.44 | 11.2 | 146 | 69 |

Multilingual average over de/fr/it/es/pt (snapshot):

| model_id | WER % |
|---|---|
| elevenlabs/scribe_v2 | 2.67 |
| assemblyai/universal-3-pro **[DEPRECATED 2026-11-17; retirement TBA; successor assemblyai-stt-3-7]** | 3.23 |
| mistralai/voxtral-small-24b-2507 | 3.70 |
| coherelabs/cohere-transcribe-03-2026 | 3.83 |
| speechmatics/enhanced | 4.29 |
| openai/whisper-large-v3 | 4.81 |

Paper finding (S-WS03-011): Conformer encoders with transformer/LLM decoders were on average 3.77× faster than Whisper-based models (RTFx 758 vs 201).

### 3.3 Artificial Analysis (Tier B; AA-WER v2.2; page snapshot 2026-12-12)

**Batch, top 20 by AA-WER.** Speed factor is batch throughput including the network, **not live latency**. Lower WER is better.

| # | model_id (host) | AA-WER % | AgentTalk % | VoxPopuli-C-AA % | Earnings22-C-AA % | Speed (x) | $ / 1,000 min |
|---|---|---|---|---|---|---|---|
| 1 | alibaba/fun-asr-realtime-2026-02-28 (Alibaba Cloud) | 1.73 | 1.97 | 1.18 | 1.80 | 20.6 | 2.82 |
| 2 | microsoft/mai-transcribe-2.5 (measured on AA's release-candidate endpoint) | 1.95 | 1.61 | 1.41 | 3.16 | 339 | 1.67 (AA only; no Microsoft price) |
| 3 | elevenlabs/scribe_v3 | 1.95 | 1.47 | 1.52 | 3.34 | 80 | 3.33 |
| 4 | microsoft/mai-transcribe-2 | 2.04 | 1.83 | 1.50 | 2.99 | 353 | 1.67 (promotional to 2026-12-31; retail meter 9.00) |
| 5 | zoom/zoom-scribe-en-pro-v2.1 | 2.06 | 1.47 | 1.68 | 3.62 | 192 | 5.83 |
| 6 | mistral/voxtral-small-transcribe-3-0 | 2.09 | 1.65 | 1.51 | 3.55 | 70 | 4.00 |
| 7 | elevenlabs/scribe_v2 | 2.18 | 1.51 | 1.74 | 3.96 | 87 | 3.67 (AA; vendor list 3.33) |
| 8 | google/gemini-transcribe-1 | 2.18 | 1.58 | 1.51 | 4.06 | 145 | 3.20 |
| 9 | mistral/voxtral-mini-transcribe-3-0 | 2.22 | 2.02 | 1.45 | 3.40 | 86 | 3.50 |
| 10 | spacexai/grok-voice-transcribe-2.0 | 2.29 | 2.33 | 1.28 | 3.22 | 178 | 1.67 |
| 11 | microsoft/mai-transcribe-1.5 **[availability UNVERIFIED: not in Microsoft's supported-model list]** | 2.38 | 1.96 | 1.62 | 3.96 | 80 | 6.00 |
| 12 | stepfun/stepaudio-3-asr-max | 2.50 | 2.02 | 1.65 | 4.33 | 82 | 6.67 |
| 13 | assemblyai/assemblyai-stt-3-7 | 2.51 | 1.67 | 1.56 | 5.16 | 120 | 3.50 |
| 14 | google/gemini-3.5-transcribe **[previous generation]** | 2.60 | 2.01 | 1.67 | 4.71 | 117 | 5.00 |
| 15 | microsoft/azure-llm-speech (release 11-2026; service-managed, cannot be pinned) | 2.65 | 2.05 | 1.58 | 4.91 | 162 | 6.00 (Fast Transcription meter; see notes) |
| 16 | reson8/rumble-2 | 2.68 | 1.95 | 2.37 | 4.46 | 302 | 22.25 (conflicting; see notes) |
| 17 | zoom/zoom-scribe-en-pro | 2.75 | 1.81 | 3.15 | 4.23 | 135 | 5.83 |
| 18 | mistralai/voxtral-small-24b-2507 (Mistral) | 2.77 | 2.27 | 1.75 | 4.79 | 61 | 4.00 |
| 19 | google/gemini-3.1-pro-preview (High reasoning) **[PREVIEW]** | 2.82 | 1.51 | 1.82 | 6.45 | 8.7 | 18.15 (Low reasoning: 3.58% at 7.72; see notes) |
| 20 | google/gemini-3-flash-preview (AA "Gemini 3 Flash (High)") **[PREVIEW]** | 2.93 | 2.08 | 2.35 | 5.23 | 25.1 | 4.17 |
| – | ~~google/gemini-2.5-pro~~ **[RETIRED 2026-12-01; not ranked]** | 2.86 | 2.25 | 2.68 | 4.25 | 24 (measures the replacement) | 8.69 |

**Lifecycle tags in this table (WS10 audit; details and sources in §3.9).**
- `google/gemini-2.5-pro` was #20 in the original snapshot. Google shut it down on 2026-12-01, and the endpoint now auto-routes to `gemini-3.8-flash` (S-WS03-042), so it is no longer ranked (ID-01). Its row is kept as historical evidence only. AA's 24× speed is a 7-day median ending 2026-12-12, so it measures the auto-routed replacement, not Gemini 2.5 Pro.
- `google/gemini-3-flash-preview` (CSV B-WS03-142..148, AA's next entry) takes the #20 slot.
- #14 `google/gemini-3.5-transcribe` is previous generation: Google recommends Gemini Transcribe 1 (S-WS03-043).
- #19 and #20 are previews with no shutdown date (S-WS03-042).
- #19 is AA's "Gemini 3.1 Pro Preview (High)" configuration. AA also lists a "(Low)" configuration at 3.58% AA-WER and $7.72 per 1,000 min (CSV B-WS03-219..225), so the reasoning level changes the cost 2.3× (WS10 audit, COM-07).
- #2 and #4 (MAI) and #16 (Reson8) carry price caveats; see the price notes below.
- #2 MAI-Transcribe-2.5 was measured by AA on a release-candidate endpoint (`mai-transcribe-2p5-aa-rc`, release 2026-12-03). Microsoft Learn (updated 2026-12-03) lists MAI-Transcribe-2.5 as a supported model, selected through fast-transcription `enhancedMode.model`, in 9 regions, with no preview wording (S-WS03-064). Whether AA's endpoint equals the public deployment is not stated; re-check after AA moves to the public endpoint (WS10 audit, ID-13).
- #11 MAI-Transcribe-1.5: availability is **unverified**. It is not in Microsoft Learn's supported-model list (MAI-Transcribe-2.5 and -2 only), and the Speech release notes mention only MAI-Transcribe-1 (public preview) and MAI-Transcribe-2 (S-WS03-064/065). AA could still call it up to 2026-12-12. Do not recommend it until availability is confirmed (WS10 audit, ID-14).
- #15 was listed as `microsoft/azure-speech-11-2026`. Microsoft says "Azure LLM Speech 11-2026" is a service-managed release that rolls out automatically and "isn't a selectable API model identifier" (S-WS03-066). The id is now `microsoft/azure-llm-speech` with the release in `model_revision`: results cannot be pinned and will move to the next release silently (WS10 audit, ID-15).

**Price notes (WS10 audit; vendor pages read 2026-12-13).** The "$ / 1,000 min" columns are AA's normalised prices.
- **What AA's price is (COM-06, COM-18, COM-19).** It is an AA-normalised cost per audio minute, not necessarily a published entry-level list price. Per the WS10 verifier's reading of AA's methodology (not re-read by the fixer, because AA's ToU §3.3 restricts scripted access), duration-billed APIs use published rates, token- or compute-billed routes (Gemini, Replicate, fal and similar) are AA estimates, and subscriptions use the lowest-upfront plan. Google itself labels its per-minute Transcribe prices "Estimated pricing" from token rates; AA's Gemini Transcribe 1 figure ($3.20) equals Google's ~$0.0032/min estimate (S-WS03-043). The 22 Gemini price rows in the CSV are relabelled "AA-normalised estimate (token-billed)".
  - **Live billing units.** Some vendors bill streaming on session time, not audio time. AssemblyAI bills "per session duration", idle connection time counts, and multichannel audio is "billed per channel" (S-WS03-063). Live-caption cost is therefore roughly session minutes × channels, and per-1,000-audio-minute figures can understate it. The verifier also reports session-based counting at Soniox and a 10-second minimum at Groq; those were not re-checked.
  - **Region.** AA states no region. AssemblyAI's EU region costs the same as the US (S-WS03-063); the verifier reports a +10% regional-inference charge at Mistral (not re-checked). MAI-Transcribe-2 / 2.5 run in only 9 Azure regions, 3 of them in the EU (northeurope, swedencentral, westeurope; S-WS03-064). The verified Azure prices are eastus figures. Re-verify regional prices before any EU cost model.
  - **Training use (COM-17).** Speechmatics' headline rates include an opt-in 33% "model-training discount" (off by default; opting in lets Speechmatics use audio and transcripts to improve its models). AA's Speechmatics prices equal the no-training rates (S-WS03-062). The Gemini API free tier is "Used to improve our products: Yes"; the paid tier is "No" (S-WS03-043). Never route customer audio through a free or training-opt-in tier. A per-provider training-use field belongs in the provider matrix (other workstreams).
- **ElevenLabs Scribe v2 batch (#7), COM-02.** ElevenLabs lists Scribe v2 batch at **$0.20/h ($3.33 per 1,000 min) on every plan**; AA's $3.67 is about 10% high and probably stale (S-WS03-051; vendor rows B-WS03-4992/4993).
- **Azure LLM Speech (#15), COM-08.** AA's $6.00 per 1,000 min ($0.36/h) equals Azure's retail "Fast Transcription" meter (eastus). Azure's async "Batch" meter is $0.18/h and real-time is $1.00/h (S-WS03-067), but the Batch meter covers Azure's standard models, which AA did not benchmark in batch; LLM Speech runs on the fast-transcription endpoint (S-WS03-066). Whether enhanced-mode LLM Speech bills at the standard Fast Transcription meter is not stated; file and quota limits were not re-checked.
- **Gladia, COM-13.** Gladia prices in **EUR**: async Solaria-3 €0.17/h and Solaria-1 €0.28/h; real-time Solaria-3 €0.35/h and Solaria-1 €0.43/h (0–100 h per month, lower at volume); live diarization +€0.11/h, async diarization included (S-WS03-059). AA's batch USD figures fit after FX (about 1.05–1.08 USD per EUR). AA's Solaria-1 real-time price ($12.65 per 1,000 min = $0.759/h) is about 1.6–1.8× the vendor rate and looks stale (vendor row B-WS03-4994, EUR).
- **Google Chirp 3 and Chirp, COM-14.** AA's $16 per 1,000 min is the tier-1 on-demand rate. Google's V2 Standard recognition is $0.016/min for 0–500k min per month, falling to $0.01, $0.008 and $0.004 at volume. "Dynamic batch" (lower urgency) is $0.003/min for the Standard models, which the page lists as including `chirp` (V2) but does not name `chirp_3`, so the cheaper rate is unconfirmed for Chirp 3 (S-WS03-060).
- **MAI-Transcribe-2 (#4), COM-03.** The $1.67 ($0.10/h) is a promotion. Azure's pricing page marks MAI Transcribe-2 "Limited-time promotional offer till 12/31/2026" (S-WS03-052). The Azure Retail Prices API lists the MAI-Transcribe-2 audio meters at **$0.54/h (= $9.00 per 1,000 min)** from 2026-10-01 (S-WS03-053; CSV B-WS03-4990/4991). That this is the post-promotion price is an inference; re-verify in January 2027. A 5× step would reorder any value ranking.
- **MAI-Transcribe-2.5 (#2), COM-03.** Microsoft publishes no price: there is no line on the pricing page and no retail meter. The $1.67 is AA's figure only.
- **Reson8 (#16 batch; #6 and #10 streaming), N-05. Conflicting sources.** AA's price field ($22.25–22.33 per 1,000 min) conflicts with AA's own footnote on Resonant-1: €20/month Pro plan for 6,000 credits, i.e. €3.33 per 1,000 min, about $3.60 at €1 = $1.08 (CSV B-WS03-189 notes). That is a roughly sixfold gap. Reson8's own pricing page was not found. Do not use Reson8 in value rankings until it is verified.
- **ElevenLabs Scribe v2 Realtime (streaming #15), COM-01.** AA shows $6.50. ElevenLabs' API pricing page lists **$0.22/h (= $3.67 per 1,000 min) on every plan** (S-WS03-051; CSV B-WS03-4988/4989), so AA's figure is about 77% higher and probably stale. Use the vendor price in value rankings. The same page lists Scribe v3 Live at $0.22/h and Scribe v2 / v3 batch at $0.20/h ($3.33 per 1,000 min). That matches AA for Scribe v3 and v3 Live, but not for Scribe v2 batch (#7, AA $3.67); that difference is corrected under COM-02 above.

**Open-weights models on AA (via hosts):**

| model_id | Host | AA-WER % | Speed (x) |
|---|---|---|---|
| nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | DeepInfra | 3.42 | 116 |
| mistralai/voxtral-mini-3b-2507 | DeepInfra | 3.84 | 50 |
| nvidia/canary-qwen-2.5b | Replicate | 4.27 | 5.8 |
| nvidia/parakeet-tdt-0.6b-v3 | Together | 4.55 | 595 |
| coherelabs/cohere-transcribe-03-2026 | Cohere | 4.57 | 247 |
| nvidia/parakeet-tdt-0.6b-v2 | NVIDIA | 6.43 | 153 |

Voxtral Small and Whisper are in the host-variance table in §4 (C2).

**$0 prices are not prices (WS10 audit, COM-12 / N-04).** AA lists $0.00 per 1,000 min for 7 routes: Cohere Transcribe 03-2026 via Cohere, Parakeet TDT 0.6B v2 via NVIDIA, Nemotron 3 ASR streaming via NVIDIA (4 latency settings), and Nemotron 3 ASR 80 ms via Together AI. These are free trial or developer endpoints, not production list prices, and they would wrongly rank first on any cost or value leaderboard.
- Cohere: trial API keys are free but "not permitted to be used for production or commercial purposes" (S-WS03-054). The page shows no per-hour Transcribe price; Model Vault is priced per GPU-hour.
- NVIDIA: Developer Program access "is for prototyping, research, development and testing purposes only", and "Using NIM in production requires an NVIDIA AI Enterprise license" (S-WS03-055).
- Together AI: the WS10 verifier reported $0.0015/min ($1.50 per 1,000 min). This is **Not Independently Verified**: the pricing page returned HTTP 503 to the fixer on 2026-12-13 (S-WS03-056).
- The 14 CSV price rows (B-WS03-383/384, 501/502, 1270/1271, 1306/1307, 1360/1361, 1396/1397, 1486/1487) now have an empty value and a note. Exclude them from cost rankings.

**Streaming, top 15 by final-transcript AA-WER.** Latencies are means measured from end of speech.

| # | model_id | Final WER % | First-partial WER % | Time-to-final ms | Time-to-first-partial ms | $ / 1,000 min |
|---|---|---|---|---|---|---|
| 1 | zoom/zoom-scribe-en-pro-v2.1 | 2.44 | 5.02 | 660 | 553 | 6.67 |
| 2 | microsoft/mai-transcribe-2-streaming **[PUBLIC PREVIEW: not for production]** | 2.51 | 2.52 | 128 | 122 | 9.00 |
| 3 | google/gemini-transcribe-live-1 | 2.58 | 3.46 | 330 | 224 | 6.40 |
| 4 | spacexai/grok-voice-transcribe-2.0 | 2.73 | 3.36 | 490 | 489 | 3.33 |
| 5 | elevenlabs/scribe_v3_live | 2.86 | 2.88 | 81 | 72 | 3.67 |
| 6 | reson8/rumble-2-realtime | 2.89 | 2.90 | 131 | 115 | 22.25 (conflicting; see §3.3 price notes) |
| 7 | meta/muse-voice-transcribe-1.0 | 3.06 | 3.58 | 163 | 127 | 3.00 |
| 8 | cartesia/ink-preview (config 1) **[PREVIEW: vendor says use ink-2 for production]** | 3.11 | 4.13 | 105 | 89 | 4.00 |
| 9 | cartesia/ink-2 (config 1) | 3.17 | 4.27 | 136 | 117 | 10.20 |
| 10 | reson8/resonant-1-realtime | 3.22 | 3.98 | 278 | 244 | 22.33 (conflicting; AA footnote implies ~3.60) |
| 11 | assemblyai/assemblyai-stt-3-7-realtime-agent | 3.22 | 3.31 | 101 | 100 | 7.50 |
| 12 | mistral/voxtral-mini-transcribe-realtime-3 (960 ms delay setting: higher delay, best accuracy; WS10 audit) | 3.35 | 7.67 | 1,119 | 230 | 8.00 |
| 13 | sarvam/saaras:v4 | 3.54 | 12.34 | 422 | 206 | 5.22 |
| 14 | assemblyai/universal-3-6-pro **[GA, previous generation]** | 3.57 | 3.58 | 192 | 188 | 7.50 |
| 15 | elevenlabs/scribe_v2_realtime | 3.60 | 3.59 | 141 | 134 | 6.50 (AA; vendor list 3.67) |

WS10 audit (COM-11, N-01, ID-06): row #12 was labelled "lowest-latency setting", but its values belong to AA's `..._960ms` configuration (CSV B-WS03-750..767). The lower-delay `..._480ms` setting scores 3.57% final WER with 755 ms time-to-final (B-WS03-804, 812).

Lowest time-to-final in AA: AssemblyAI Universal Streaming English 34 ms; Deepgram Flux 42 ms; Soniox v5 54 ms. Highest: Gladia Solaria-1 1,523 ms; Google Chirp 3 1,276 ms.

WS10 audit (ID-18, ID-20): two of the three fastest are end-of-life models.
- Universal-Streaming English was deprecated on 2026-11-17 and retires on 2027-02-01. Its successor is `assemblyai-stt-3-7-realtime` (S-WS03-045).
- Soniox `stt-rt-v5` is deprecated and "will be removed Dec 15, 2026". Its successor, `stt-rt-v6`, measures 80 ms in AA (S-WS03-048).
- Neither model is a candidate for a new build. No lifecycle issue was found for Deepgram Flux (42 ms), but its status was not re-checked in this pass.

A large gap between first-partial WER and final WER shows how much the transcript is rewritten after end of speech. Examples: Sarvam 12.3 → 3.5; Alibaba Qwen3-ASR-Flash-Realtime 17.5 → 3.8; Zoom 5.0 → 2.4. A small gap (MAI, Scribe v3 Live, AssemblyAI) means partials are already close to final.

**Diarization Index v1.1** (WDER %, lower is better; 95% CI in the CSV notes). **The true AA top 9 plus three selected lower-ranked systems** (WS10 audit, N-13: the original 8-row table looked like a top 8 but skipped AA #4, #7 and #8; the "AA rank" column gives each system's position among all 25):

| AA rank (of 25) | model_id | WDER index | NOTSOFAR-1 (meetings) | 5–8 speaker band | cpWER (AA variant) |
|---|---|---|---|---|---|
| 1 | nvidia/nvidia-nemotron-3.5-transcribe-30b-a4b | 3.58 (CI 2.27–4.94) | 16.74 | 6.10 | 15.03 |
| 2 | mistral/voxtral-small-transcribe-3-0 | 7.65 (CI 5.91–9.38) | 24.59 | 11.56 | 8.10 |
| 3 | assemblyai/assemblyai-stt-3-7 | 8.03 | 22.17 | 10.28 | 7.97 |
| 4 | assemblyai/universal-2 (added; lifecycle not checked) | 8.64 (CI 6.81–10.48) | 25.90 | 11.17 | 12.16 |
| 5 | meta/muse-voice-transcribe-1.0 | 8.64 | 23.80 | 10.99 | 8.99 |
| 6 | microsoft/mai-transcribe-2 | 8.84 | 23.05 | 13.45 | 7.40 |
| 7 | mistral/voxtral-mini-transcribe-3-0 (added) | 8.86 (CI 6.80–10.97) | 27.96 | 13.64 | 9.26 |
| 8 | assemblyai/universal-3-5-pro (added) **[DEPRECATED 2026-11-17, pre-recorded]** | 8.93 (CI 7.35–10.53) | 23.61 | 11.13 | 8.96 |
| 9 | zoom/zoom-scribe-en-pro | 9.64 | 28.04 | 11.96 | 7.57 |
| 12 | openai/gpt-4o-transcribe-diarize **[DEPRECATED, shutdown 2027-02-26]** | 10.50 | 37.68 | 15.13 | 11.57 |
| 14 | speechmatics/enhanced | 10.81 | 42.81 | 15.14 | 13.86 |

WS10 audit: N-02 corrected Voxtral Small's WDER from 7.64 to 7.65 (CSV B-WS03-1525 = 7.645; the rank is unchanged). Added rows come from CSV B-WS03-1527/1530/1531 (index), 1578/1581/1583 (NOTSOFAR-1), 1610/1619/1622 (5–8 band) and 1682/1685/1687 (cpWER).

What this means for meetings:
- NOTSOFAR-1 (single shared microphone, real meetings) is about 2.6–4.7× worse than the index for every system listed, and about 2.1–4.7× worse across all 25 AA systems (lowest ratio: MAI-Transcribe-2.5, 21.49 vs 10.10; WS10 audit, N-13). It is the closest to a conference-room recording.
- Nemotron's low WDER comes with the highest cpWER in this list. AA's Diarization Index lists no price for it. AA's STT table prices Nemotron 3.5 Transcribe at $2.00 per 1,000 min via DeepInfra, for transcription only (CSV B-WS03-203/204; WS10 audit, COM-09).
- **Diarization costs extra (WS10 audit, COM-04; UNRESOLVED).** This table has no price column, and the CSV has no diarization-inclusive price rows.
  - The WS10 verifier reports that AA's Diarization Index shows diarization-inclusive prices above the base prices. Examples, in $ per 1,000 min: AssemblyAI-STT-3.7 3.83 vs 3.50; Zoom Scribe V2 Pro 6.63 vs 5.83; Gemini 3.5 Transcribe 5.61 vs 5.00.
  - The verifier also reports GPT-4o Transcribe Diarize at 22.21, against OpenAI's own estimate of about $6.00.
  - The vendor add-on rates quoted (AssemblyAI +$0.02/h async; Azure real-time diarization per feature) were not re-checked.
  - These figures are **Not Independently Verified** and were not added as rows, because AA's Terms of Use bar scripted re-extraction (S-WS03-041).
  - Budget diarization as an add-on; the diarization rows in the CSV carry this caveat.

### 3.4 Independent live latency (ms after end of speech; each evaluator its own group)

| model_id | AA time-to-final (mean) | Coval TTFS p50 / p95 (n) | Pipecat TTFS p50 / p95 / p99 |
|---|---|---|---|
| assemblyai/assemblyai-stt-3-7-realtime-agent | 101 | 52 / 81 (47) | 289 / 412 / 514 |
| assemblyai/universal-3-6-pro [GA, previous generation] | 192; 197 | 89 / 104 (47) | 308 / 399 / 440 |
| deepgram/nova-3 | 66 | 87 / 115 (47) | 284 / 350 / 364 (re-measured 2026-12-10) |
| elevenlabs/scribe_v2_realtime | 141 | 66 / 80 (47) | 275 / 292 / 307 |
| cartesia/ink-2 | 136; 431 | 122 / 146 (47) | 264 / 285 / 298 |
| soniox/stt-rt-v6 | 80 | 270 / 285 (47) | 287 / 350 / 360 |
| speechmatics/linden-1 | 157 | 216 / 222 (47) | 345 / 386 / 404 |
| google/gemini-3.5-transcribe-live [previous generation] | 395 | 276 / 322 (47) | 461 / 533 / 593 |
| smallestai/pulse | 132 | 119 / 124 (47) | 252 / 732 / 1,090 |
| gradium/speech-to-text | 300 | 189 / 198 (47) | 520 / 532 / 535 |
| openai/gpt-realtime-whisper | 688 | 564 / 710 (47) | 759 / 934 / 1,097 |
| mistralai/voxtral-mini-4b-realtime-2602 **[measured via the Mistral API route voxtral-mini-transcribe-realtime-2602: DEPRECATED 2026-10-31, retires 2027-04-30; successor Voxtral Mini Transcribe Realtime 3; open weights unaffected]** | 671 | – | 616 / 783 / 938 |
| amazon/transcribe | 488 | – | 736 / 1,062 / 1,392 |
| microsoft/azure-speech-realtime | 625 | – | 945 / 1,134 / 1,650 (eastus from us-west-2) |
| meta/muse-voice-transcribe-1.0 | 163 | – | 360 / **1,106 / 1,825** |
| spacexai/grok-voice-transcribe-2.0 | 490 | – | 1,126 / 1,608 / 1,948 |

Other Coval-only rows (p50 / p95):
- AirCaps Live-1: 15 / 16
- Saidwire: 18 / 22
- Reson8 realtime-global (shown as "Rumble-2"): 28 / 29
- Zoom scribe: 45 / 72
- Deepgram Flux: 144 / 146
- Google Chirp 3: 659 / 893
- Chirp 2: 685 / 1,335

TTFT, the first partial measured from stream start, is 280–5,770 ms. Because the clock starts at stream start, TTFT includes the time before the first word and is only useful for comparing providers on the same clip.

Reading this table:
- Absolute levels differ by evaluator. Pipecat p50 is usually about 100–250 ms above the Coval p50 or the AA mean, because its pipeline waits for the VAD 0.2 s stop before asking the service to finalise (§4, C8). There are exceptions: Soniox v6 is only +17 ms vs Coval, Gradium +331 ms vs Coval, Voxtral −55 ms and Grok +636 ms vs AA. Only 6 of 11 Coval pairs and 7 of 16 AA pairs fall inside 150–250 ms, and the AA column is a mean, not a p50 (WS10 audit, N-10; computed from this table).
- Tails matter more than medians. Meta Muse p99 is 1,825 ms against a 360 ms median.
- Pipecat notes that for a service with no finalisation signal, an agent effectively waits P99.

### 3.5 Robustness to meeting-like acoustics

**Coval** (Tier A WER, streaming; pooled WER % per condition; selected rows from 34):

| model_id | Pooled | stt-v3 (agent turns) | Clean | Far-field | Noise-gap | Phone codec | Clipping | Accent |
|---|---|---|---|---|---|---|---|---|
| zoom/zoom-scribe-en-pro-v2.1 | 1.17 | 0.90 | 1.20 | 1.20 | 1.50 | 1.30 | 1.40 | 1.20 |
| assemblyai/assemblyai-stt-3-7-realtime-agent | 1.45 | 1.10 | 1.20 | 1.60 | 1.60 | 1.30 | 1.80 | 2.00 |
| assemblyai/universal-3-6-pro [GA, previous generation] | 1.55 | 1.20 | 1.20 | 2.00 | 1.80 | 1.40 | 1.90 | 1.90 |
| qwen/qwen3-asr-1.7b (Baseten dedicated) | 2.42 | 1.40 | 1.90 | 2.80 | 2.60 | 3.60 | 4.10 | 3.00 |
| elevenlabs/scribe_v3_live | 2.85 | 1.30 | 1.90 | 3.80 | 4.70 | 2.60 | 6.60 | 3.00 |
| google/gemini-3.5-transcribe-live [previous generation] | 3.09 | 1.30 | 1.60 | 5.10 | 2.80 | 2.80 | 9.00 | 3.70 |
| soniox/stt-rt-v6 | 3.33 | 1.70 | 2.20 | 3.80 | 3.30 | 2.80 | 6.90 | 5.50 |
| speechmatics/linden-1 | 3.47 | 1.90 | 3.00 | 4.60 | 5.10 | 3.30 | 5.60 | 4.40 |
| openai/gpt-realtime-whisper | 4.62 | 1.50 | 2.40 | 8.10 | 4.30 | 4.20 | 14.40 | 5.40 |
| deepgram/nova-3 | 5.36 | 2.60 | 4.10 | 8.10 | 6.70 | 5.50 | 12.80 | 5.10 |
| gladia/solaria-1 | 5.98 | 3.60 | 4.70 | 9.20 | 7.30 | 7.00 | 12.70 | 4.50 |
| deepgram/nova-2 | 7.39 | 3.20 | 4.60 | 11.90 | 8.70 | 7.10 | 19.90 | 7.40 |

Across these systems, far-field and clipping are the conditions that separate them; clean speech does not. On far-field, the median of all 34 models is 4.8%, with a range of 1.2–13.7%.

**FFASR** (Tier B, S-WS03-020). Mean WER over 15 leading systems:

| Condition | Mean WER % (range) |
|---|---|
| Near-field | 4.4 (3.8–5.4) |
| Static, high SNR | 10.1 |
| Static, mid SNR | 20.5 |
| Static, low SNR | 41.3 (28.4–57.0) |
| Moving talker (high / mid / low SNR) | 11.5 / 23.2 / 43.5 |

- Lab-measured vs lab-simulated: 29.0 vs 27.7 (per-system mean absolute difference 1.7 pp).
- whisper-base reaches 117% WER and whisper-tiny 137% at low SNR (insertion hallucination).
- Implication: conference-room audio can be ~2–10× worse than headset audio for the same model.

**WildASR** (Tier B), FLEURS-EN far-field WER:

| model_id | Original | Far-field |
|---|---|---|
| openai/gpt-4o-transcribe **[DEPRECATED, shutdown 2027-02-26]** | 2.8 | 7.5 |
| google/gemini-3-pro-preview (paper: "Gemini 3 Pro"; id inferred) **[RETIRED 2026-03-09]** | 2.8 | 5.1 |
| elevenlabs/scribe_v1 **[DEPRECATED: replacement scribe_v2; current flagship scribe_v3]** | 3.6 | 5.5 |
| google/gemini-2.5-pro **[RETIRED 2026-12-01]** | 3.6 | 6.5 |
| openai/whisper-large-v3 | 4.2 | 6.3 |
| qwen/qwen2-audio | 5.8 | 8.9 |
| deepgram/nova-2 | 6.0 | **71.0** |

Nova 2 also reaches 60.4% under clipping.

WS10 audit (ID-01, ID-03, ID-04): this table is historical. WildASR evaluated the systems by March 2026, and three of its Google/OpenAI APIs have since been retired or deprecated:
- Gemini 3 Pro: the paper names no API id. Its only published API id, `gemini-3-pro-preview`, shut down on 2026-03-09; the replacement is `gemini-3.1-pro-preview`. The CSV id is now `google/gemini-3-pro-preview`, an inferred mapping.
- Gemini 2.5 Pro: shut down on 2026-12-01.
- GPT-4o Transcribe: shuts down on 2027-02-26.
- ElevenLabs Scribe v1: listed under "Deprecated models" (replacement scribe_v2), no removal date announced (S-WS03-058; WS10 audit, ID-21).

Sources: S-WS03-042, S-WS03-047 and S-WS03-058. Use the table to understand how acoustic conditions degrade results, not to choose a model.

### 3.6 Hallucination, entities, numbers and contamination diagnostics

**HALAS** (hard Earnings-22 segments; the rates are **not** deployment frequencies):

| model_id | Hallucination % | Looping % | WER % |
|---|---|---|---|
| nyralabs/crisperwhisper (was nyrahealth/) **[CC-BY-NC-4.0: not for commercial use]** | 21.4 | 0.6 | 41.1 |
| openai/whisper-large-v3 | 23.8 | 0.5 | 31.5 |
| openai/whisper-large-v3-turbo | 29.4 | 0.9 | 37.3 |
| nvidia/canary-1b-flash (CC-BY-4.0) | 30.4 | 3.1 | 110.5 |
| nvidia/canary-1b **[CC-BY-NC-4.0: not for commercial use]** | 33.6 | 0.9 | 48.5 |
| nvidia/parakeet-tdt-0.6b-v2 | 33.7 | 0.2 | 42.9 |
| openai/whisper-large-v2 | 43.8 | 1.3 | 74.2 |

HALAS shows that hallucinations also occur at low WER.

WS10 audit (COM-15, ID-09): licences and ids from the HF API on 2026-12-13. `nyrahealth/crisperwhisper` redirects to `nyralabs/CrisperWhisper` (cc-by-nc-4.0; S-WS03-069). `nvidia/canary-1b` is cc-by-nc-4.0 and `nvidia/canary-1b-flash` cc-by-4.0 (S-WS03-070). The two NC models cannot be used in a commercial product.

**WildASR HER** (Hallucination Error Rate, from Atwany et al. 2025):
- English short utterances: 20.5–38.5% HER across the 7 systems (GPT-4o Transcribe 20.5 [deprecated, shutdown 2027-02-26], Whisper large-v3 21.4, Qwen2-Audio 23.3, Gemini 3 Pro 27.3 [retired 2026-03-09 as gemini-3-pro-preview], Gemini 2.5 Pro 35.4 [retired 2026-12-01], Nova 2 36.3, Scribe V1 38.5 [deprecated, replacement scribe_v2]). Lifecycle tags added by the WS10 audit (§3.9).
- Truncated ("incomplete") English audio: 6.1–12.4%.
- Example from the paper: Nova 2 on Chinese code-switching has 33.7% MER (mixed error rate) but 68.4% HER.
- Implication: lexical WER hides meaning-changing fabrications, such as an inserted negation ("can" → "can't").

**VoiceCodeBench** (HF leaderboard track; 300 clips, 1,482 critical values; judge Qwen3.8-27B):
- Whisper large-v3: 87.31% entity match.
- Parakeet TDT 0.6B v3: 78.81% entity match.
- Both are at ~10% WER on the same clips, so entity accuracy has to be measured separately.

**Benchmark optimisation** (share of disagreement spans where the model reproduces the *wrong* VoxPopuli reference):

| model_id | Accept-reference rate |
|---|---|
| coherelabs/cohere-transcribe-03-2026 | 0.52 |
| ibm-granite/granite-speech-4.1-2b | 0.42 |
| nvidia/canary-qwen-2.5b | 0.41 |
| bosonai/higgs-audio-v3-8b-stt | 0.39 |
| nvidia/parakeet-tdt-0.6b-v2 | 0.38 |
| microsoft/phi-4-multimodal-instruct | 0.38 |
| qwen/qwen3-asr-0.6b | 0.19 |
| moonshine-ai/moonshine-streaming (was usefulsensors/; size not stated by the paper) | 0.14 |
| mistralai/voxtral-mini-3b-2507 | 0.09 |
| openai/whisper-large-v3 | 0.08 |
| moonshotai/kimi-audio-7b | 0.07 |

- WS10 audit (ID-08, COM-15): `usefulsensors/moonshine-streaming` redirects to `moonshine-ai/moonshine-streaming`, a stub card (MIT, 0 downloads) that names no size; the paper says only "Moonshine-Streaming" (S-WS03-071). The Picovoice rows now use `moonshine-ai/moonshine-streaming-{tiny,small,medium}`, so they join with the Community-Evals rows.
- The behaviour collapses when 10 dB noise is added (Canary-Qwen, Parakeet, Higgs).
- Verdict: the top of the public VoxPopuli rankings is partly inflated by fitting to the benchmark. This is an indicator, not proof of training on the test set.

**AssemblyAI vendor entity table** (Tier C), missed-entity rate:
- AssemblyAI Universal-3.5 Pro 15.2% (deprecated 2026-11-17; WS10 audit)
- Gemini 3.5 Transcribe 14.5% (previous generation; WS10 audit)
- Soniox 16.3%
- ElevenLabs Scribe v2 24.7%
- Grok STT 44.8% (`spacexai/grok-stt`; mapping to `grok-voice-transcribe-2.0` unresolved, §5 gap 10)

### 3.7 Cross-evaluator overview (WER %). Columns are separate comparison groups; do not compare across them.

| model_id | AA batch | AA streaming | Coval pooled | Coval far-field | Pipecat semantic (pooled) | AssemblyAI-vendor verbatim mean (C) | WildASR EN clean |
|---|---|---|---|---|---|---|---|
| deepgram/nova-3 | 4.82 (Telnyx), 5.18 (Deepgram) | 6.59 | 5.36 | 8.1 | 1.23 | 9.8 | – |
| assemblyai/assemblyai-stt-3-7 (batch) / assemblyai-stt-3-7-realtime-agent (streaming): current successors (WS10 audit) | 2.51 | 3.22 | 1.45 | 1.6 | 0.60 | 6.5 | – |
| assemblyai/universal-3-5-pro: Universal-3.5 Pro (batch) / (real-time), two products under one API id **[DEPRECATED 2026-11-17: batch retirement TBA; real-time retires 2027-02-01]** | 2.99 (batch) | 4.02 (real-time) | 1.71 (real-time) | 2.1 (real-time) | 0.66 (real-time) | 8.0 (batch) | – |
| elevenlabs/scribe_v2_realtime | – | 3.60 | 3.49 | 4.5 | 1.31 | – | – |
| soniox/stt-rt-v6 | – | 4.57 | 3.33 | 3.8 | 0.73 | – | – |
| speechmatics/linden-1 | – | 4.42 | 3.47 | 4.6 | 0.84 | – | – |
| openai/gpt-realtime-whisper | – | 4.88 | 4.62 | 8.1 | 1.51 | – | – |
| gladia/solaria-1 | 4.07 | 7.82 | 5.98 | 9.2 | – | 12.3 | – |
| google/gemini-3.5-transcribe-live [previous generation] | – | 4.00 | 3.09 | 5.1 | 1.28 | – | – |
| zoom/zoom-scribe-en-pro-v2.1 | 2.06 | 2.44 | 1.17 | 1.2 | – | – | – |
| openai/gpt-4o-transcribe **[DEPRECATED, shutdown 2027-02-26]** | 3.96 | – | – | – | 2.05 | 13.1 | 2.8 |
| openai/whisper-large-v3 | 4.07–10.06 (7 hosts; WhisperX pipeline on Replicate 4.11 listed separately as m-bain/whisperx) | – | – | – | – | – | 4.2 |

WS10 audit (COM-10, ID-18): AssemblyAI is now anchored on its current models.
- The successor row combines two products: STT-3.7 for the AA batch and AssemblyAI-vendor columns, and STT-3.7-Realtime-Agent for the streaming columns. CSV: B-WS03-085, 732, 3161, 2840, 3167, 3706.
- The deprecated Universal-3.5 Pro row is kept as historical evidence.

The rankings partly agree. Zoom Scribe Pro and AssemblyAI streaming are at or near the top in Coval, Pipecat and AA streaming. Deepgram Nova-3 and Gladia sit in the lower half of every independent group. The absolute levels do not agree, for the reasons in §4.

### 3.8 Metrics guide (Part 3): definition → measurement → pitfalls → meeting implication

Batch throughput (RTF, RTFx, speed factor) and live latency (first partial, final, end-to-end) are different quantities:
- **RTFx 3,000 means a GPU can process a backlog fast. It says nothing about how quickly words appear on screen during a meeting.**
- Never rank live-caption candidates by RTFx, and never rank batch post-processing cost by TTFS.

| Metric | Definition | How it is measured (where in CSV) | Pitfalls | Meeting implication |
|---|---|---|---|---|
| WER | (S + D + I) / N reference words, after normalisation | All evaluators; `metric=WER` | Depends on the normaliser (2609.21084: >2 pp from number handling); reference style (clean vs verbatim: AssemblyAI keeps them separate); pooled vs mean of per-clip WER (Coval switched in 2026-09); dataset mix; >100% possible with insertions | Headline accuracy only if the evaluator's audio resembles meetings (AMI, NOTSOFAR, Earnings, far-field) |
| CER | Character edits / reference characters | WildASR ZH/JA/KO; HF zh; AssemblyAI JA/ZH (`metric=CER`) | Not comparable with WER; script normalisation matters | Use for CJK meetings |
| S / I / D rates | Components of WER | Rarely published (none of the leaderboards here publish them) | Insertions dominate hallucination failures (FFASR 117–137% WER); deletions dominate VAD truncation | Insertion-heavy errors invent content, which is worse for notes than a deletion |
| RTF | Processing time / audio duration (lower is better) | Inverse of RTFx | Hardware, batch size, precision | Server sizing for batch transcripts |
| RTFx / inverse RTF | Audio duration / processing time (higher is better) | HF (H200 now, A100 in the paper); `metric=RTFx` | Changes with GPU and batch size (max batch); API RTFx includes the network; long-form RTFx can collapse (Canary-Qwen 418 → 16) | Cost and turnaround for uploaded recordings |
| Speed factor (AA) | Audio duration / API wall-clock, 7-day median (test-file length conflicting; see §3.1a, WS10 audit ID-26) | `metric=speed_factor` | Includes queueing and network; varies by host (Whisper 2.9×–310×) | Turnaround of a cloud batch job |
| Batch throughput | Hours of audio per hour per device / core-hours | Picovoice core-hours per 100 h (`core_hours_per_100h_audio`) | Vendor-run | On-device feasibility |
| Time to first partial (TTFT) | Time until the first partial word appears | AA after end of speech; Coval from stream start | Definitions differ; Coval excludes providers that emit partials on a fixed timer | Perceived "liveness" of captions |
| Time to final (TTFS / time-to-final) | End of speech → last final segment | AA (mean), Coval (p50/p95), Pipecat (p50/p95/p99) | Anchor (offline VAD vs live VAD + stop delay); finalisation-signal support; region and network; single-clip probes | Speaker-turn caption latency; trigger time for live summaries |
| Stabilisation | How much partials change before final | Proxy: AA partial-vs-final WER gap (`WER_partial`) | No benchmark publishes revision counts or time-to-stable | Flicker in live captions; avoid acting on partials from high-gap systems (Sarvam, Qwen3-Flash-Realtime) |
| End-to-end latency | Microphone → visible transcript, including capture, network, ASR and rendering | None measured end-to-end; Pipecat is the closest (real pipeline) | Client buffering (20 ms vs 100 ms chunks) and the VAD stop delay add a fixed ~100–250 ms | Budget = VAD stop + TTFS + network + UI |
| P50 / P95 / P99 | Latency percentiles | Coval p25–p95; Pipecat P50/P95/P99; AA means only | Small n (Coval latency: 47 probes of one clip); tails are often region-dependent | Use P95/P99 for SLOs; services without a finalisation signal force P99 waits |
| Long-form accuracy | WER on recordings >30 s to hours | HF long-form; AA Earnings22 full calls; AssemblyAI "Earnings-22 (full)", "CORAAL (long-form)" | Chunking strategy, context carry-over, API upload limits, empty-output failures (Gemini 22.6% full vs 5.1% segmented; Replicate Whisper 29.2%) | **The most important meeting metric**: test 30–120 min files, not 30 s clips |
| Hallucination rate | Share of outputs or utterances containing content not in the audio | HALAS, WildASR HER; FFASR insertion blow-ups; AssemblyAI "non-speech response rate" (realtime report, not extracted) | Hard-set selection inflates rates; no deployment-frequency estimates; judge definitions vary | Fabricated sentences in notes are a trust and safety risk; test silence and noise gaps |
| Timestamp accuracy | Error of word or segment times vs reference alignment | **No independent benchmark found** | Vendors rarely publish it | Needed for click-to-seek and diarization alignment; must be measured in-house |
| Entity / number accuracy | Exact recovery of names, numbers, IDs, emails and codes | VoiceCodeBench CTEM; AssemblyAI missed-entity rate (C); AA normaliser handles IDs and phone numbers | LLM judges; normalisation can hide or penalise formatting | Action items, dates and amounts in notes depend on this more than on WER |
| WDER / cpWER / DER | Speaker-attributed word errors / time-based diarization error | AA Diarization Index, AssemblyAI (C) | Collars (AA 5 s; AssemblyAI DER 0.25 s, overlap not scored); speaker-count hints | Who said what. NOTSOFAR-1 is about 2.1–4.7× worse than the index across all 25 AA systems (WS10 audit, N-13) |

### 3.9 Lifecycle and preview status of the API models in this report (WS10 audit, checked 2026-12-13)

The original WS03 report had no lifecycle information. Several ranked or headline models have since been retired, deprecated, or auto-routed to a successor. A rolling measurement taken after a model was auto-routed (AA 7-day medians, Pipecat re-runs) measures the replacement, not the named model.

Each status below was read by the WS10 fixer on the vendor page cited. Every affected CSV row carries a matching "WS10 audit" note.

| model_id (route) | Status | Dates | Successor / note | Source |
|---|---|---|---|---|
| google/gemini-2.5-pro | **RETIRED** | Shut down 2026-12-01; endpoint auto-routes to gemini-3.8-flash | Removed from the §3.3 ranking. AA speed after 2026-12-01 measures the replacement | S-WS03-042 |
| google/gemini-2.5-flash | **RETIRED** | Shut down 2026-12-01; auto-routes to gemini-3.5-flash-lite | CSV only | S-WS03-042 |
| google/gemini-2.5-flash-lite | Available, not deprecated | No shutdown date | "Access ... requires prior Gemini 2.5 model usage": a new project cannot adopt it | S-WS03-042 |
| google/gemini-3-pro-preview (WildASR "Gemini 3 Pro"; id inferred) | **RETIRED** | Shut down 2026-03-09 | gemini-3.1-pro-preview | S-WS03-042 |
| google/gemini-3.1-pro-preview; google/gemini-3-flash-preview | PREVIEW | No shutdown date announced | 3-flash-preview: recommended replacement gemini-3.6-flash | S-WS03-042 |
| google/gemini-3.1-flash-lite | Current; AA's "Preview" label is out of date | Released 2026-05-07; shutdown 2027-05-07 | gemini-3.5-flash-lite | S-WS03-042 |
| google/gemini-3.5-transcribe; google/gemini-3.5-transcribe-live | Previous generation | No date published | Gemini Transcribe 1 / Gemini Transcribe Live 1 | S-WS03-043 |
| assemblyai/universal-3-5-pro (pre-recorded); assemblyai/universal-3-pro | **DEPRECATED** | 2026-11-17; retirement TBA; default accounts moved to STT-3.7 from 2026-12-08 | assemblyai-stt-3-7 | S-WS03-044/045 |
| assemblyai/universal-3-5-pro (real-time) | **DEPRECATED** | 2026-11-17; retires 2027-02-01 | assemblyai-stt-3-7-realtime-agent | S-WS03-044/045 |
| assemblyai/universal-streaming-english; assemblyai/universal-streaming (Coval; English or Multilingual not stated) | **DEPRECATED** | 2026-11-17; retire 2027-02-01 | assemblyai-stt-3-7-realtime | S-WS03-045 |
| assemblyai/u3-rt-pro | **RETIRED** | Requests now route to universal-3-6-pro | AA rolling values probably measure universal-3-6-pro | S-WS03-044/045 |
| assemblyai/universal-3-6-pro | GA, previous generation | No retirement date | assemblyai-stt-3-7-realtime-agent | S-WS03-044/045 |
| mistral/voxtral-mini-2602 (API) | **DEPRECATED** | 2026-10-31; retires 2027-04-30 | Voxtral Mini Transcribe 3 | S-WS03-046 |
| mistralai/voxtral-mini-4b-realtime-2602, measured via API voxtral-mini-transcribe-realtime-2602 | API route **DEPRECATED** | 2026-10-31; retires 2027-04-30 | Voxtral Mini Transcribe Realtime 3. Open weights unaffected | S-WS03-046 |
| openai/gpt-4o-transcribe; gpt-4o-mini-transcribe; gpt-4o-transcribe-diarize; whisper-1 (AA "Whisper Large v2") | **DEPRECATED** | Notice 2026-08-26; shutdown 2027-02-26 (gpt-4o-mini-transcribe-2025-03-20: 2027-01-20) | gpt-transcribe or gpt-live-transcribe | S-WS03-047 |
| soniox/stt-rt-v4 | **REMOVED** | 2026-06-30; alias routes to stt-rt-v5 | Pipecat and AA latency rows for this id measure v5 | S-WS03-048 |
| soniox/stt-rt-v5; soniox/stt-async-v5 | **DEPRECATED** | "Will be removed Dec 15, 2026" | stt-rt-v6 / stt-async-v6 (Active) | S-WS03-048 |
| microsoft/mai-transcribe-2-streaming | PUBLIC PREVIEW | No SLA; "not recommended for production workloads" | – | S-WS03-049 |
| cartesia/ink-preview | PREVIEW | Released 2026-11-17; "can change without notice" | ink-2 (Stable) for production | S-WS03-050 |
| amazon/nova-2-pro | Preview route (AA uses a Bedrock `-preview-` id) | Not Independently Verified | – | AA host id |
| elevenlabs/scribe_v1 (WildASR) | **DEPRECATED** (pass B, ID-21) | No removal date announced for scribe_v1 (the page dates only music_v1 and eleven_text_to_sound_v2); the page asks users to "migrate to the replacement models below for continued service". (WS10 re-review: the earlier quote "keep working until a removal date is announced" refers on the page to the Voice Changer v1 models only) | scribe_v2; current flagship scribe_v3 (scribe_v2 and scribe_v2_realtime are "succeeded" but "remain available") | S-WS03-058 |
| microsoft/mai-transcribe-1.5 | **Availability UNVERIFIED** (pass B, ID-14) | Not in Microsoft Learn's supported-model list (2026-12-03); no retirement notice found; AA still reached it to 2026-12-12 | MAI-Transcribe-2.5 / -2 | S-WS03-064/065 |
| microsoft/mai-transcribe-2.5 | Supported model on Microsoft Learn; no preview wording (pass B, ID-13) | AA measured a release-candidate endpoint (`mai-transcribe-2p5-aa-rc`) | – | S-WS03-064 |
| microsoft/azure-llm-speech (was azure-speech-11-2026) | Service-managed, auto-updating (pass B, ID-15) | Current release 11-2026; "isn't a selectable API model identifier" | Next release replaces it silently | S-WS03-066 |
| google/chirp (v1); google/latest-long | **Legacy / UNRESOLVED** (pass B, ID-22) | Not on Google Cloud's current V2 transcription-model page (chirp_3, chirp_2, telephony; 2026-12-11), but still named as Standard models on the pricing page; no deprecation notice checked; still callable per AA (to 2026-12-12) and Pipecat (Nov 2026) | chirp_3 | S-WS03-060/061 |
| google/gemini-transcribe-1; google/gemini-transcribe-live-1 | Current (pass B, ID-05) | Released 2026-12-10; no shutdown date. AA calls codename endpoints `models/galleon` / `models/clipper` | – | S-WS03-042 |

Not checked in this pass: Deepgram (blocked), Speechmatics, Gladia, Zoom, xAI/SpaceXAI (docs HTTP 503) and Alibaba. No lifecycle problem is implied for them; they were simply not re-checked. (ElevenLabs `scribe_v1`, MAI-Transcribe-1.5 and Google Chirp were checked in WS10 pass B; rows above.)

## 4. Contradictions and root-cause notes (hypothesis → evidence → verdict)

**C1. Parakeet TDT 0.6B v2: HF 6.05 vs AA 6.43 vs HALAS 42.9.**
- Hypothesis: different dataset mixes, not a model change.
- Evidence:
  - HF 6.05 is the old 8-set average on A100 (S-WS03-011; matches the Community Evals YAML added by an HF-staff PR on 2026-06-29).
  - AA 6.43 is AgentTalk 5.84 / VoxPopuli-C-AA 4.60 / Earnings22-C-AA 9.42.
  - HALAS 42.9 is a deliberately hard subset.
- Verdict: all three are correct for their audio. Only within-evaluator ranks are meaningful.

**C2. One open model, very different results by host (AA).**
- Hypothesis: the serving stack (chunking, VAD, long-file handling, decoding settings) differs per host.
- Evidence (Whisper large-v3 AA-WER):
  - fal 4.07; Groq 4.49; Together 4.53; fal "Wizper" 4.69; Replicate "Incredibly Fast Whisper" 5.65; DeepInfra 6.41.
  - Replicate WhisperX 4.11 is listed separately (WS10 audit, N-15): AA's record for it is "WhisperX" (release 2023-02-26, before Whisper large-v3 existed), a pipeline whose checkpoint AA does not state. Its CSV id is now `m-bain/whisperx`. AA counts 7 "Whisper Large v3" endpoints (4.07–10.06), not 8.
  - Replicate `openai/whisper` 10.06, driven by **Earnings22 29.18%** while AgentTalk is 3.79% (long-file failure).
  - Voxtral Small: Mistral 2.77 vs DeepInfra 3.45.
  - Whisper v3-turbo: Groq 4.62 vs Telnyx 5.53.
  - Nova-3: Telnyx 4.82 vs Deepgram 5.18.
- Verdict: confirmed. A "model" score is really a model × host × configuration score. Keep one record per underlying model, with the host in the condition.

**C3. Earnings22: 11.15 (old HF) vs 9.42 (AA) for Parakeet v2.**
- Hypothesis: different subsets and reference cleaning.
- Evidence: HF used a 5 h subset of short segments with original references. AA uses 6 full calls with cleaned references. HF later switched to Earnings22-Cleaned-AA-chunked (21-08-2026).
- Verdict: the subset, the segmentation and the reference cleaning explain the gap. Not comparable.

**C4. VoxPopuli original vs cleaned (same model, same YAML).**
- Evidence: Trelis/streaming-transcription-1 reports `voxpopuli_wer` 8.15 and `voxpopuli_cleaned_aa_wer` 3.43 (owner-reported, Tier C).
- Benchmark-optimisation paper: several top models reproduce the *erroneous* original references (Cohere 0.52, Canary-Qwen 0.41, Parakeet v2 0.38).
- Verdict: reference errors alone can more than halve WER. Models fitted to the benchmark look better on the original references.

**C5. Community Evals `mean_wer` is not one metric.**
- Evidence:
  - Edge0/ARK-ASR-3B 4.76 = mean of 8 sets including TED-LIUM.
  - MOSS-Transcribe-preview-2B 4.87 = mean of 7 sets (no TED-LIUM).
  - canary-180m-flash: published 7.12 vs 6.94 computed from its own per-set values.
  - Edge0/ARK-ASR-3B is ranked #1 by its self-reported Community-Evals `mean_wer` and has owner-authored eval commits ("Recompute mean WER after TEDLIUM result", 2026-06-27). It was **removed from the leaderboard on 25-11-2026** (v1.16.3; WS10 audit, ID-16). Only 7 YAMLs were added via HF-staff PRs.
- Verdict: do not rank across Community Evals entries. I tiered them B only if the leaderboard origin is confirmed (staff PR, or the value matches the paper); otherwise C.

**C6. RTFx not comparable across eras.**
- Evidence: A100 at batch 64 (paper) vs H200 at max batch (from 24-06-2026). API RTFx includes the network.
- Verdict: the hardware change alone changes RTFx. Only compare RTFx within one version of one leaderboard.

**C7. Streaming vs batch from the same vendor (AA).**
- Evidence: Scribe v3 1.95 → Live 2.86; Zoom 2.06 → 2.44; Grok 2.29 → 2.73; Nova-3 5.18 → 6.59; Gladia 4.07 → 7.82.
- Hypothesis: less right-context and forced endpointing.
- Verdict: streaming is worse in every same-vendor pair checked. The five pairs above span +0.4 to +3.8 pp, but across all 12 model ids that AA lists in both its batch and streaming tables the penalty runs from **+0.25 pp (Inworld STT-1, 3.93 → 4.18) to +4.2 pp (Rev AI, 5.92 → 10.14)**; Speechmatics Enhanced is +4.0 (4.05 → 8.05) (WS10 audit, N-03; computed from CSV S-WS03-008/009 rows). Choose separate models for live captions and for the final transcript.

**C8. The same service is 1.1–5.6× apart in latency across evaluators (median 2.2×).**
- WS10 audit (N-10): the heading said "2–5×". From the §3.4 table, the max/min ratio per service runs from 1.09× (Voxtral Mini Realtime 2602: 671 vs 616 ms) to 5.56× (the example below), with a median of about 2.2×; 5 of the 16 services differ by less than 2×.
- Example: AssemblyAI STT-3.7 RT agent: AA 101 ms mean, Coval 52 ms p50, Pipecat 289 ms p50.
- Hypotheses:
  - (a) the anchor definition;
  - (b) the VAD stop delay;
  - (c) region and network;
  - (d) mean vs median;
  - (e) finalisation support.
- Evidence:
  - Pipecat sends the finalise request only after its live VAD fires (stop 0.2 s) and measures from speech end, so ~200 ms is built in. Its minimum is 252 ms.
  - AA and Coval use an offline end-of-speech anchor and an immediate force-endpoint or audio cut-off.
  - Coval is one clip from us-east-1; Pipecat runs from us-west-2 (Azure measured cross-country).
- Verdict: (a) + (b) explain the systematic offset; (c) explains residual differences.
- **Unresolved:** Soniox stt-rt-v6 is 80 ms in AA but 270 ms p50 in Coval. The Coval number may include provider-side endpointing; not verified. Both values are kept.

**C9. Absolute WER levels: Pipecat 0.35–2.97% vs Coval 1.2–9% vs AA batch 1.7–31% (70 of 73 endpoints at or below 10%) and AA streaming 2.4–13%.**
- WS10 audit (N-11): the heading said "AA ~1.7–10%". The CSV gives AA batch 1.73–31.21 over 73 endpoints (above 10%: Replicate `openai/whisper` 10.06, Qwen3.5 Omni Flash 13.52, Google Chirp 31.21) and AA streaming 2.44–13.05 over 55 configurations (above 10%: Rev AI 10.14, Sprag Rhythm 13.05). Pipecat and Coval are streaming evaluators, so the AA streaming range is the closer comparison.
- Hypothesis: metric definitions and audio differ.
- Evidence:
  - Pipecat uses a semantic WER judge (ignores fillers, contractions, number formats) on single short turns.
  - Coval uses normalised lexical WER including degraded audio.
  - AA uses lexical WER with an extended normaliser on agent turns + parliament speech + earnings calls.
- Verdict: definitional. Only rank order within each evaluator is informative.

**C10. Vendor vs independent rankings.**
- Evidence:
  - The AssemblyAI vendor page ranks AssemblyAI-STT-3.7 first (mean rank 2.1). On AA batch it ranks #13 (2.51%).
  - The vendor table gives GPT-4o Transcribe (deprecated, shutdown 2027-02-26; §3.9) 36.9% on AMI headset and 34.4% on CORAAL. AA gives it a 3.96 index, and AA does not use AMI.
- Hypotheses: dataset selection; long or verbatim audio exposing truncation or omission in GPT-4o Transcribe; defaults chosen by the vendor.
- Verdict: vendor figures are plausible for their audio but selected (Tier C). Preserved, not used for ranking.

**C11. Long-recording failures (Gemini 3.5 Transcribe: Earnings-22 5.1% vs Earnings-22 full 22.6%; vendor table).**
- Evidence: the vendor notes Gemini returned empty transcripts on some long recordings. HF stores failed API requests as empty transcripts. Replicate Whisper scores 29.2% on AA full calls.
- Verdict: long-form robustness depends on the endpoint and changes rankings. Test with ≥30 min files.

**C12. Nova 2 far-field: WildASR 71.0% vs Coval 11.9%.**
- Hypothesis: different simulation strength and pipeline (batch FLEURS perturbation vs streaming).
- Evidence: WildASR ranks Nova 2 worst on English (71.0) and Chinese (25.6) far-field, but Qwen2-Audio is worse in Japanese (40.2 vs 19.5) and Korean (57.0 vs 45.9) (CSV B-WS03-3363..3366, 3475..3478). Coval ranks Nova-2 second-worst on far-field (11.9%) after Deepgram Flux general-multi (13.7%) (B-WS03-2871/2872). WS10 audit (N-12): the original text said "both rank Nova 2 as the least robust of its peers".
- Verdict: the direction agrees but the magnitude does not. The perturbation recipe drives the magnitude. Both kept.

**C13. Short-form vs long-form.**
- Evidence (HF paper): Canary-Qwen 5.63 → 11.2 (RTFx 418 → 16); Whisper large-v3 7.44 → 11.2; Parakeet v3 6.32 → 10.7.
- Verdict: chunking, context and decoder type matter. Short-form leaderboards overstate meeting accuracy.
- Caveat (WS10 audit, N-09): the two averages cover different corpora (long-form: Earnings21, Earnings22 full, TED-LIUM, CORAAL; short-form: the 8-set mix), so the ratio mixes domain difficulty with length effects. It is an indicator, not a measured long-form penalty.

**C14. "Gemini Transcribe 1" naming.** (Corrected by WS10 audit, ID-05.)
- Evidence: AA benchmarks Gemini Transcribe 1 (batch) and Gemini Transcribe Live 1 (streaming) through codename endpoints `models/galleon` and `models/clipper`, which do not appear in Google's docs. Google's public API ids are `gemini-transcribe-1` and `gemini-transcribe-live-1`, both released 2026-12-10 with no shutdown date (S-WS03-042). Pipecat calls `gemini-transcribe-live-1`, not `models/clipper` (services.py, S-WS03-068). The original text said Pipecat used `models/clipper`.
- Google lists `gemini-3.5-transcribe` and `gemini-3.5-transcribe-live` (August 2026) as previous generation, with these two as the recommended replacements (§3.9).
- Verdict: two products, kept as `google/gemini-transcribe-1` and `google/gemini-transcribe-live-1`. The AA rows map to the public ids by AA's display name; the CSV notes say so.

**C15. Pipecat README vs its own snapshot (Deepgram).**
- Evidence: snapshot 1.35% pooled / 289 ms vs README 1.23% / 284 ms. Commit "Re-measure Deepgram nova-3-general on the new model version" (2026-12-10).
- Verdict: a model revision with the same API name. Both rows kept, dated separately.

**C16. Normaliser drift.**
- Evidence: HF compound-merge normaliser (24-06-2026); AA v1 → v2.2 normaliser extensions; Coval normaliser v3/v4 lowered WER for formatted outputs (2026-11); 2609.21084 reports >2 pp from number normalisation.
- Verdict: any comparison across normaliser versions is invalid. The `normalization` column records this per row.

## 5. Evidence gaps

1. **Current HF Open ASR Leaderboard numbers (v1.19.0) are unavailable:**
   - Space runtime and CDN blocked;
   - results dataset private;
   - bucket contents unreadable.
   - What was tried: Space source, GitHub, bucket listing, Wayback (offline/blocked), Community Evals.
   - Current multilingual, long-form, private-set and VoiceCodeBench tables were not extracted. Only 2 CTEM values came from the blog.
2. **No independent latency percentiles from AA**, which publishes means only. Coval latency is one clip with 47 probes. Pipecat uses single short turns. No benchmark measures latency on 30–120 min multi-speaker meetings.
3. **No independent timestamp-accuracy benchmark** was found.
4. **No published S/I/D breakdowns** were found on any leaderboard.
5. **Stabilisation** has only a proxy (AA partial-vs-final WER gap); no revision-count metric exists.
6. **FFASR per-model values** are in a figure only; its Space and bucket are blocked.
7. **Hallucination**: HALAS and WildASR use hard or adversarial subsets; no deployment-frequency data exists.
8. **Vendor pages not extracted**: Soniox, Gladia and the AssemblyAI realtime report. Deepgram is blocked; Speechmatics returned 404.
9. **Community Evals**: YAML authorship not established for 43 of 68 repos; dates missing for most (gated, or YAML not on main).
10. **Model-id mappings not verified**:
    - `reson8/rumble-2-realtime` for Coval "realtime-global";
    - `spacexai/grok-stt` vs `grok-voice-transcribe-2.0`;
    - `nari/qwen3-asr-fast` (size unknown);
    - `qwen/qwen2-audio` (checkpoint unknown);
    - `google/gemini-3-pro` (exact version). **WS10 audit (ID-04):** the CSV id is now `google/gemini-3-pro-preview`, the Gemini 3 Pro API id listed on Google's deprecations page (shut down 2026-03-09). This is inferred: the paper does not state the id.
    - **WS10 audit pass B (ID-23, UNRESOLVED): cross-evaluator aliases.** Do not join results across evaluators for these ids until the mapping is documented. Each affected CSV row carries an "ALIAS UNRESOLVED" note.

      | Id in the CSV (evaluator) | Probable mapping | Status |
      |---|---|---|
      | `assemblyai/universal-streaming` (Coval) | `universal-streaming-english` or `-multilingual` (both deprecated, retiring 2027-02-01) | Coval does not say which |
      | `spacexai/grok-stt` (Coval, AssemblyAI vendor) | `grok-voice-transcribe-2.0` (AA release 2026-09-18); earlier vendor runs may have used a predecessor | xAI docs HTTP 503 (S-WS03-075); verifier reports "The default is grok-voice-transcribe-2.0", not re-checked |
      | `zoom/scribe` (Coval), `zoom/scribe-live` (AA), `zoom/zoom-scribe-en`, `-en-pro`, `-multilingual` (Pipecat), `zoom/zoom-scribe-en-pro`, `-en-pro-v2.1` (AA), `zoom/scribe_v1` (HF paper) | Unknown | No source documents the mapping |
      | `microsoft/azure-speech` (Picovoice) | Classic Azure STT, service default model | Not `microsoft/azure-llm-speech` or MAI-Transcribe |

    - **WS10 audit pass B (ID-24):** `aggregate/ffasr-15-leading-systems` is not a model: it is a distribution over 15 systems named only in a figure. The CSV schema has no record-type column, so its 9 rows carry a "NOT A MODEL RECORD" note. The service-level ids `google/speech-to-text`, `microsoft/azure-speech`, `ibm/watson-speech-to-text`, `amazon/transcribe` and `gradium/speech-to-text` (AA host id `default`; Amazon batch host id `N/A`) name a product, not a model version; their AA, Picovoice and Pipecat rows now say "service default model at eval date (not pinned)".
    - **WS10 audit pass B (ID-10, N-14):** `meta/omniasr_llm_7b` (paper snapshot) does not resolve on HF; it is now `facebook/omniasr-llm-7b` (S-WS03-072). The paper's v2 rows keep the ids `hf-audio/omniasr-{llm,ctc}-7b-v2`, because Meta publishes no public HF repo for v2 (`facebook/omniASR-LLM-7B-v2` returns HTTP 401). The hf-audio repos are later Transformers conversions (created 2026-11-13, added to the leaderboard 20-11-2026). The paper ran Meta's original checkpoints in March 2026, so these rows must not be joined with current hf-audio results.
    - **WS10 audit pass B (ID-11):** AA's five Nemotron streaming configurations stay mapped to `nvidia/nemotron-speech-streaming-en-0.6b`: the endpoints are en-US "Nemotron 3 ASR". The verifier reports that AA's model name says "Nemotron-3.5 ... Multilingual", which contradicts the mapping (not re-read). AA does not state which checkpoint revision it serves.
    - **WS10 audit pass B (ID-25):** `assemblyai/universal-3-5-pro` is one API id for several AssemblyAI products with different lifecycles. The id is not split, because AssemblyAI uses the same id string in each API and a made-up id would break the brief's id rule. Instead every row's `model_revision` now starts "product mode: pre-recorded (batch) API" or "product mode: real-time (streaming) API".
11. **Not verified**: AA's legacy `wordErrorRate` field (e.g. Whisper large-v2 10.6) is probably AA-WER v1. It is kept with that label.
12. **Prices** are page snapshots (2026-12-12/13) and not re-verified against vendor pricing pages; that belongs to another workstream. **WS10 audit:** a sample was re-checked on vendor pages on 2026-12-13:
    - $0 trial/developer routes nulled (§3.3).
    - ElevenLabs Scribe v2 Realtime: AA's price is ~77% above the vendor list price (§3.3).
    - MAI-Transcribe-2: $0.10/h is a promotion ending 2026-12-31; the retail meter is $0.54/h. MAI-Transcribe-2.5 has no Microsoft-published price (§3.3).
    - Reson8: AA's price field conflicts with AA's own footnote (§3.3).
    - Diarization-inclusive prices are not captured (§3.3).
    - Still unverified: Together AI (HTTP 503), Deepgram (blocked) and Reson8.

## 6. Self-verification checklist

Checked against spec §11 (plus the §06 Agent 03/04 asks and the brief rules).

| Criterion | Result | Evidence |
|---|---|---|
| §11: cloud model identity and availability verified before ranking | PARTIAL | API ids recorded per row (AA `hostApiId`, Coval and Pipecat ids). Availability not re-checked per vendor (other workstreams). **WS10 audit:** lifecycle status of the main ranked API models now checked on vendor pages (§3.9). One retired model was removed from the ranking. Deprecated and preview models are tagged |
| §11: local model needs downloadable weights + offline path | PARTIAL | Open models use HF repo ids, a subset checked on the HF API; offline paths not checked (out of WS03 scope) |
| §11: performance ranking only with sufficient comparable evidence | PASS | Rankings only within one evaluator; the cross-evaluator table is labelled non-comparable; contradictions explained in §4 |
| §11: native diarization only with docs or reproducible evidence | PASS (scope) | Only AA/AssemblyAI diarization measurements reported; no feature claims made |
| §11: every numerical claim traceable to source + conditions | PASS | 4,987 rows, each with dataset, subset, metric, normalisation, evaluator, hardware, date, tier and `source_id`; 0 empty key fields; 0 dangling source ids. Some dates are "Unknown" with the reason given. **WS10 audit:** the file now has 4,994 rows (7 vendor list-price rows added, B-WS03-4988..4994; 4992–4994 in pass B). The `value` of the 14 zero-price rows was emptied on purpose (COM-12 / N-04; §3.3); each note records the original 0 and the reason. Re-validated 2026-12-13 after pass B: 17 columns on every row, ids contiguous, all `source_id` values resolve; tiers A 425, B 2,613, C 1,956 |
| §11: no commercial-redistribution claim without a licence check | **FLAG** (WS10 audit, COM-05; was PASS) | WS03 made no redistribution claim, but it scraped AA pages into a dataset without checking AA's terms. AA's Data Platform Terms v1.1 and Terms of Use (S-WS03-040/041) restrict the AA rows to internal use, bar scripted scraping, and require AA's written consent for any customer-facing or ranking/model-selection use (§1). Counsel review is needed before any user-facing use |
| §11: report variation, not a single favourable result | PARTIAL | CIs and percentiles kept where published (AA diarization CI, AA speed p05/p95 in notes, Coval p25–p95, Pipecat P95/P99, Pipecat ±0.25 pp CI note); no multi-run data for most |
| §11: label published evidence vs new measurement | PASS | Nothing was run; stated in §1 |
| Agent 03: methodology, dataset, date, version, hardware, preprocessing, normalisation, languages, limitations, contamination for each benchmark | PASS | §3.1a/b, 14 benchmarks |
| Agent 03: contamination investigated | PASS | Benchmark-fitting tab, the benchmark-optimisation paper, private and held-out sets, Coval caveat, Community Evals authorship |
| Agent 04: all listed metrics covered with meeting implications | PASS (guide) / PARTIAL (data) | §3.8; no data exists for timestamp accuracy, S/I/D or stabilisation (gaps 3–5) |
| Agent 04: batch speed not confused with live latency | PASS | Separate metrics (`RTFx`, `speed_factor` vs `latency_*`); §3.8 note |
| §12: root causes for differing WER and latency | PASS | C1–C16 |
| Brief: no fabrication; unverifiable items marked | PASS | Gaps listed in §5 |
| Brief: exact CSV headers and id formats | PASS | Validated by script (consistent column counts, unique `B-WS03-NNN`, all `source_id` values resolve) |
| Brief: other workstreams' files untouched; no NudgeNotes repo content used as input | PASS | Only WS03 paths written |

## 7. Audit corrections (WS10, 2026-12-13)

The WS10 fixer (pass A) handled the 4 critical and 15 important findings in `data/audit/WS03-findings.json`. It re-checked every critical evidence URL live, and most important ones. The disposition log, with one row per finding, is in `workstreams/WS10-audit/WS03.md`. The 41 minor findings were handled in pass B (below).

**Critical findings**
- **COM-05, AA data terms.** AA rows are restricted to internal use (§1). The checklist licence row is now FLAG. The 1,700 AA rows are tagged.
- **COM-12 / N-04, $0 prices.** The 14 zero-price rows are emptied and annotated (§3.3). The Together AI price is Not Independently Verified (HTTP 503).
- **COM-10, lifecycle.** Lifecycle status for AssemblyAI, Mistral and Gemini 3.5 is applied per route (batch vs real-time) in §3.2–§3.7 and §3.9.
- **ID-01, gemini-2.5-pro.** The model is retired (2026-12-01) and removed from the AA batch ranking; its row is kept as historical. `google/gemini-3-flash-preview` moves into #20.

**Important findings**
- **Lifecycle and identity:**
  - ID-02: Gemini 2.5 Flash and Flash-Lite.
  - ID-03: OpenAI GPT-4o transcribe family and whisper-1, deprecated.
  - ID-04: `google/gemini-3-pro` is renamed `google/gemini-3-pro-preview` (inferred mapping) and marked retired.
  - ID-07: the MOSS duplicate is marked.
  - ID-12: preview flags.
  - ID-17: Voxtral API routes.
  - ID-18: AssemblyAI Universal-Streaming and u3-rt-pro.
  - ID-19 / ID-20: Soniox v4 removed, v5 deprecated.
- **Prices:**
  - COM-01: ElevenLabs vendor list price added.
  - COM-03: MAI-Transcribe-2 is on a promotion; the retail meter is $0.54/h; MAI-2.5 has no Microsoft price.
  - N-05: Reson8 price conflict flagged (UNRESOLVED).
  - COM-04: diarization-inclusive prices are not captured (UNRESOLVED, caveat only).
- **Numbers:** N-06, the HF top-list renumbered (#8 Granite 3.3 2B and #11 Universal-3 Pro inserted).

**Data changes**
- `WS03-benchmarks.csv`:
  - Notes on affected rows are prefixed `WS10 audit (finding-id)`.
  - The 14 zero-price values are emptied.
  - 50 WildASR rows have `model_id` changed (ID-04).
  - 7 Pipecat Voxtral rows have `model_revision` filled in (ID-17).
  - Rows B-WS03-4988..4991 are new vendor list prices.
- `WS03-sources.csv`:
  - New sources S-WS03-040..057.
  - An AA terms note on S-WS03-008/009/010.
- No benchmark or source id was renumbered or reused.

### Pass B: minor findings (41), 2026-12-13

Every one of the 60 findings now has a row in the disposition log. Pass B dispositions:
- 37 APPLIED. Three of these (ID-10, N-14, ID-25) also contain a REJECTED-WITH-EVIDENCE part: the proposed new id would not resolve or would not be an official name. One (COM-16) also contains an UNRESOLVED part.
- 4 UNRESOLVED with caveats: ID-14, ID-22, ID-23, ID-26.
- Open items are listed at the top of the log.

**Numbers and labels (N-01..N-03, N-07, N-09..N-13, COM-07, COM-09, COM-11, ID-06)**
- Streaming row #12 (Voxtral) is labelled with its 960 ms delay setting; the 480 ms values are noted.
- The diarization table now shows AA rank of 25. Universal-2, Voxtral Mini Transcribe 3.0 and Universal-3.5 Pro are inserted, and the Voxtral Small CI is corrected.
- Other corrections:
  - Batch #19 is labelled with its reasoning setting.
  - The ElevenLabs AA vs vendor price is shown.
  - The OALB default-view removal date is now 18-11-2026.
  - The long/short ratio and "reading this table" wording are corrected.
  - The ranges in C7, C8 and C9 are completed.

**Prices (COM-02, COM-06, COM-08, COM-13, COM-14, COM-17..COM-19)**
- AA prices are AA-normalised list rates. The 22 token-billed Gemini rows are relabelled "AA-normalised estimate".
- New price facts:
  - The vendor price for ElevenLabs Scribe v2 batch is $0.20/h (B-WS03-4992/4993).
  - Gladia prices are in EUR (B-WS03-4994, real-time Solaria-1 €0.43/h).
  - Azure LLM Speech uses the Fast Transcription meter ($0.36/h).
  - Google's dynamic batch price applies to Chirp V2, not chirp_3.
- Caveats added:
  - Speechmatics and Gemini free-tier training use.
  - Billing by session duration and per channel.
  - Region uplifts.
- ID-26 is UNRESOLVED: the length of AA's speed-test file is conflicting, and the 73 speed_factor rows are relabelled.

**Identity and lifecycle (ID-05, ID-08..ID-11, ID-13..ID-16, ID-21..ID-25, N-08, N-14, N-15, COM-15, COM-16)**
- `model_id` changes. Each keeps the old id in the notes.
  - `usefulsensors/moonshine-streaming*` → `moonshine-ai/*` (28 rows)
  - `nyrahealth/crisperwhisper` → `nyralabs/crisperwhisper` (5)
  - `meta/omniasr_llm_7b` → `facebook/omniasr-llm-7b` (7)
  - `microsoft/azure-speech-11-2026` → `microsoft/azure-llm-speech` (7)
  - Replicate WhisperX rows → `m-bain/whisperx` (8). §3.7 is now "7 hosts".
- Kept with notes:
  - The `hf-audio/omniasr-*-7b-v2` ids stay, because no public Meta v2 repo resolves.
  - `universal-3-5-pro` stays one id with a product-mode tag in each row. AssemblyAI uses the same id in both APIs.
- Lifecycle and availability notes:
  - Deprecated: scribe_v1.
  - On AA's release-candidate endpoint: MAI-Transcribe-2.5.
  - Unverified: MAI-Transcribe-1.5.
  - Legacy: Google chirp and latest_long.
  - Removed from OALB, with dates: Edge0, Niagara, distil-large-v3.5 and canary-qwen-2.5b.
  - Gemini Transcribe: C14 is rewritten with the Pipecat model name.
- Other caveats:
  - Paper API rows no longer carry A100 hardware.
  - NC licences are tagged in the §3.6 tables.
  - Cross-evaluator aliases are listed as unresolved (§5 gap 10).
  - Aggregate and service-level rows are marked as not model records.
  - The TED-LIUM licence claim is reworded, and its current licence is Not Independently Verified.

**Data changes in pass B**
- `WS03-benchmarks.csv`: 4,994 rows. New rows are B-WS03-4992..4994. Changed notes are prefixed `WS10 audit (finding-id)`.
- `WS03-sources.csv`: 75 sources. New sources are S-WS03-058..075. S-WS03-074 (OpenSLR 51) and S-WS03-075 (xAI STT docs) are recorded as not read.
- Nothing was re-applied, and no id was renumbered or reused.
