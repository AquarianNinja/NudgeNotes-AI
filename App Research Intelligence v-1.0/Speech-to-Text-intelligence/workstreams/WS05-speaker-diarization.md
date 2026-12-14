# WS05 — Speaker Diarization Intelligence

**Workstream:** WS05 (spec §06 Agent 05; feeds §13 Leaderboard D and §14) · **Date:** 2026-12-12 · **Status:** AUDITED — WS10 corrections applied 2026-12-13 (see the final section and `workstreams/WS10-audit/WS05.md`)
**Data:** `data/partials/WS05-models.json` (47 records), `data/partials/WS05-benchmarks.csv` (907 rows), `data/partials/WS05-sources.csv` (97 sources)
**Nothing in this report was measured, installed or run by WS05.** All numbers are published evidence with their original conditions. Untested
ASR + diarization pairings are labelled **PROPOSED**.

---

## 1. Scope and method

- **Questions:** spec §06 Agent 05 (native vs external; real-time vs post-processing; DER, JER, speaker-attributed WER, cpWER, tcpWER; speaker
  counting, switching, confusion; overlap; max speakers; long-recording consistency; timestamp alignment; offline; compute; licences;
  telemetry), §13 Leaderboard D, §14 combinations, definitions of diarization vs recognition/identification/verification/separation.
- **Discovery method (2026-12-12).** The built-in web-search tool failed in this environment and Bing/DuckDuckGo/Brave/Mojeek returned bot walls.
  Discovery therefore used **primary APIs**: Hugging Face Hub model search (`diariz`, `sortformer`, `diarizen`, `multitalker`, `eend`, `speaker`,
  `vibevoice`, `dicow`, `speakerkit` …; S-WS05-004), the **arXiv API** (120 most recent `ti:diarization` papers, May 2025 → Dec 2026, plus
  NOTSOFAR/CHiME-8 queries; S-WS05-038), GitHub READMEs / raw benchmark files, and vendor documentation fetched directly. This biases discovery
  toward open-weight models and vendors with known URLs (see §5).
- **Evidence tiers** (brief §2): vendor multi-vendor benchmarks (AssemblyAI, Picovoice, pyannoteAI) = **C**. Developer-authored arXiv papers
  = **B, flagged "developer-reported"**. Argmax OpenBench rows for *third-party* systems = **B** (open harness, but Argmax sells a competing
  SDK); rows for Argmax's own SpeakerKit runtime = **C**. Rows for a benchmark co-author's own product are **C** even inside an academic
  paper (WS10: Sarvam's rows in Indic DiarBench). Challenge-organiser scoring on hidden eval sets (NOTSOFAR-1, MLC-SLM 2) = **A**.
  The **only fully independent academic multi-system comparison found** is ETH Zurich's *Benchmarking Diarization Models* (S-WS05-016, B).

## 2. Definitions

### 2.1 Task taxonomy

| Term | Question answered | Output | Enrolment? | Privacy class |
|---|---|---|---|---|
| **Speaker diarization** | *Who spoke when?* | Anonymous labels (SPK_0 …) + time segments | No | Voice = personal data (GDPR); labels not tied to identity |
| **Speaker recognition** | Umbrella for identity tasks from voice | — | Yes | Biometric |
| **Speaker identification** | *Which of N known people is this?* (1:N) | Identity label | Yes (voiceprints) | **Biometric identification** (orientation only, not legal advice: GDPR Art. 9 special category when used to uniquely identify; US state laws such as Illinois BIPA require notice, written consent, retention/destruction schedules) |
| **Speaker verification** | *Is this the claimed person?* (1:1) | Accept/reject score | Yes | Biometric authentication |
| **Source separation** | *Split the mixture into per-speaker waveforms* | N audio streams | No | Signal processing, no identity |
| **Speaker-attributed ASR (SA-ASR)** | *Who said which words?* | Words + speaker labels (+ times) | No (anonymous) / Yes (named via voiceprint) | As diarization, or biometric if names come from voiceprints |

**Why identification creates obligations.** *Not legal advice — orientation summaries of GDPR Art. 4(14)/Art. 9 and 740 ILCS 14/10, 14/15
(S-WS05-097; the WS10 fixer did not re-read the primary texts, and BIPA still needs a re-check on ilga.gov); counsel review required (WS09).*
Diarization output is likely to be treated as biometric processing when the product (a) stores a per-person voiceprint/embedding, or
(b) matches new audio against stored voiceprints. Note that even anonymous diarization computes per-speaker embeddings in memory (e.g.
community-1's WeSpeaker embeddings), and BIPA has no purpose test, so design the retention and deletion of those embeddings conservatively.
Systems in this study that expose identification features: pyannoteAI voiceprinting/identification (S-WS05-062, priced per voiceprint
S-WS05-075), Speechmatics speaker identifiers (≤50 per session, S-WS05-081), OpenAI `known_speaker_references` (≤4 clips, S-WS05-042),
Mistral `speaker_references` (≤8 clips, S-WS05-052), FluidAudio/WeSpeaker speaker pre-enrolment (S-WS05-031), and **ElevenLabs
`use_speaker_library`**, which matches detected speakers against speakers registered in the workspace speaker library (S-WS05-080; how
speakers are registered is not documented, so treat it as voiceprint-based until WS09 confirms). Naming speakers **from transcript
content** (ElevenLabs `infer_speaker_names`, AssemblyAI speaker identification by name/role — S-WS05-043/027) is not voiceprint matching,
but is still personal-data processing and can be wrong. Legal analysis belongs to WS09; product recommendation: keep diarization anonymous
by default and make voiceprint enrolment an explicit, consented, deletable feature.

### 2.2 Metrics and why protocol matters

| Metric | Definition (short) | Notes |
|---|---|---|
| DER | (false alarm + missed speech + speaker confusion) / total reference speech time | Sensitive to collar, overlap scoring, reference boundary convention |
| JER | 1 − mean per-speaker Jaccard overlap after optimal mapping | Weights every speaker equally → penalises missed minor speakers |
| WDER | share of ASR words given the wrong speaker | Word-level; depends on ASR word timings |
| cpWER / cpCER | WER after concatenating each speaker's words and taking the best speaker permutation | No timing constraint |
| tcpWER | cpWER with a time constraint (MeetEval; default collar 5 s in Nemotron paper) | Penalises wrong timestamps; gap tcpWER − cpWER ≈ timing quality |
| tcORC-WER | speaker-agnostic time-constrained optimal reference combination WER | Used by NOTSOFAR-1 |
| Speaker count accuracy / MAE | exact-count hit rate; mean absolute error in #speakers | OpenBench, Nemotron card |

**Scoring protocol names** (pyannote 3.1 card calls the strictest setting "Full": no collar, overlap scored — S-WS05-002). Two other settings
are common: 0.25 s collar with overlap scored, and 0.25 s collar with overlapped speech **excluded** (the most forgiving). *(The "Fair"/"Forgiving"
labels for these come from pyannote literature and were not re-verified on a primary page today.)* Evidence of how much this matters:

| Same system, same audio | Scoring | DER | Source |
|---|---|---:|---|
| pyannote community-1 CoreML (FluidAudio CLI defaults, overlapping output), AMI headset-mix, 16 test meetings, 2026-10-30 | FluidAudio forgiving scorer: 0.25 s collar, overlap **skipped**, extra speakers not charged | **9.4 %** (exclusive output: 9.6 %) | S-WS05-032 |
| same output | collar 0, overlap scored (pyannote.metrics, `only_words` refs) | **20.3 %** (exclusive output: 24.2 %; 18.3 % tuned step) | S-WS05-032 |
| pyannote community-1 PyTorch (published) | Full protocol | 17.0 % | S-WS05-001 |
| SpeechBrain ECAPA + spectral clustering, AMI Array-1 | 0.25 s collar, overlap ignored (VAD setting not stated) | 3.3 % | S-WS05-071 |
| pyannoteAI precision-3 on AMI IHM | no collar, **forced-alignment** references (OpenBench) | 30 % | S-WS05-018 |
| pyannoteAI precision-3 on AMI IHM | vendor docs table (conditions not stated; same protocol as the card inferred) | 10.7 % | S-WS05-072 |
| pyannoteAI precision-2 on AMI IHM | Full, `only_words` references | 12.9 % | S-WS05-001 |

*(WS10 correction: an earlier FluidAudio run reported 10.6 % on this audio, but it used exclusive output and old threshold semantics
(2026-07-03), so it is not the same output as the 20.3 % run. The like-for-like pairs are above.)*

**Rule used in this report:** DER values are only compared inside a comparison group with the same dataset subset, reference annotations,
collar and overlap rule. The CSV `condition` column carries these fields for every row.

## 3. Discovery log

| Candidate | Type | Status in WS05 | Reason |
|---|---|---|---|
| pyannote community-1 (2025-09) | open pipeline | **Included** | Current open pyannote default; CC-BY-4.0 |
| pyannote 3.1 | open pipeline | Included (legacy) | Baseline everywhere; labelled "legacy" |
| pyannote 2.x `speaker-diarization` | open pipeline | Included only as benchmark anchor | Superseded (no vendor deprecation notice; MIT verified) |
| pyannoteAI precision-2 / **precision-3** (2026-09-17) / **live-1** (2026-10) | proprietary API + on-prem | **Included** | Leading accuracy evidence; live-1 has vendor-only evidence (DIHARD III 19.8 %, sub-300 ms, 8 speakers; S-WS05-072) |
| NVIDIA **Nemotron 3 Diarization** (2026-09-23) | open-weight E2E | **Included** | 8 spk, streaming + offline, OpenMDW-1.1 |
| Streaming Sortformer v2 / **v2.1** | open-weight E2E | Included | 4 spk; v2 CC-BY-4.0, v2.1 NVIDIA Open Model Licence |
| Sortformer v1 | open-weight E2E | Included, flagged | CC-BY-NC-4.0, offline, ~12 min max |
| NeMo clustering + MSDD | open cascade | Included (low) | Still documented; no current evidence; CHiME baseline |
| **Multitalker-Parakeet streaming 0.6B** | SA-ASR conditioned on diarizer (needs external diarizer) | Included (`dedicated-asr`) | Measured cpWER/tcpWER with Sortformer and Nemotron 3 |
| **DiariZen** base / large-s80 / **large-s80-v2** | open-weight hybrid EEND+VBx | Included | Best open far-field DER; **non-commercial weights** |
| **DiCoW v3.3 large** (BUT) | diarization-conditioned Whisper (needs external diarizer) | Included (`dedicated-asr`) | Best published single-mic tcpWER with Nemotron 3 |
| **VibeVoice-ASR** (8.67B, 2026-01), **VibeVoice-ASR-Streaming** (2026-09; technical report arXiv 2609.02812, S-WS05-092) | joint ASR+diarization audio-LLM | Included | MIT; 60 min single pass; streaming report not yet extracted |
| **MOSS-Transcribe-Diarize** 0.9B (2026-07) | joint ASR+diarization audio-LLM | Included | Apache-2.0; developer-reported evidence only — the MLC-SLM 2 Task 1 win (Tier A) belongs to the team's Whisper-large-v3 + Qwen3-8B system, not this 0.9B checkpoint (WS10) |
| DiarizationLM (Llama-3-8B; **Gemma-4-E4B v1/v2**, 2026-10/11) | text-only LLM post-corrector (needs ASR + diarizer output) | Included | Measured WDER/cpWER gains. WS10 found a 12B sibling (`DiarizationLM-Gemma-4-12B-v1`, Apache-2.0) and the `diarizers` pipeline (PyPI 1.3.0, Apache-2.0); not evaluated |
| LS-EEND (Westlake) via FluidAudio CoreML | open-weight streaming EEND | Included (low) | On-device default streaming diarizer in FluidAudio; MIT (upstream verified) |
| 3D-Speaker (Alibaba) | open toolkit | Included (low) | Collar not stated |
| Senko | open fast pipeline | Included (low) | Speed claims only |
| Rev Reverb diarization v2 | open-weight (gated, Rev Model Non-Production License) | Included (low) | WDER only; not for production/commercial use |
| Picovoice Falcon | proprietary on-device SDK | Included (low) | Vendor-only accuracy; very low compute |
| Diart | open streaming framework | Included (low) | Pins pyannote.audio <3.1; stale |
| sherpa-onnx diarization | open runtime | Included (runtime record) | Android/WASM path |
| FluidAudio, Argmax SpeakerKit, LiteRT port, MLX/GGUF/ONNX conversions | **runtimes / conversions** | Not separate records | One underlying model = one record; listed under `local.runtimes` |
| EEND-TA (Fano Labs) | research E2E | Record, not ranked | No public weights; SOTA reference point |
| EEND-EDA/EEND-VC (ESPnet `espnet/diar_ami_eend_eda`), SpeechBrain ECAPA+SC | research recipes | Discovery only / SpeechBrain row kept as forgiving-protocol example | Old, low downloads |
| Community 8-speaker Sortformer fine-tunes (`mago-ai/ultra_diar_streaming_sortformer_8spk_v1`, `G-STAR-SA-ASR/gstar_streaming_sortformer_8spk_v0`) | community | **Rejected** | No verified evidence; superseded by Nemotron 3 (8 spk) |
| 2026 research papers: S2SND-v2, O-EENC-SD, eDIAR, FASTDIAR, Surprise-Gated Memory, SphereVBx, TagSpeech, DiaScriber, DM-ASR, SpeakerLM, SE-DiCoW, ESPnet-SpeechLM diarization | research | Discovery only (SpeechLM evidence kept) | Not deployable products |
| CHiME-7/8 DASR & NOTSOFAR-1 top systems (STCON, NTT, USTC-NERCSLIP, BUT/JHU) | challenge systems | Evidence only | Not products; show TS-VAD refinement + multi-channel value |
| Cloud native diarization: AssemblyAI, Deepgram, Speechmatics, AWS, Azure, Google Chirp 3, ElevenLabs, OpenAI, Gladia, Soniox, Mistral, **Meta Muse Voice Transcribe** (added by WS10) | proprietary services | **Included** (`asr+diarization-service`) | Capabilities verified on official docs. Soniox v5 is deprecated (removed 2026-12-15); v6 is current |
| Reson8, Smallest Pulse, xAI Grok STT, Sarvam, ByteDance Doubao, Gemini 2.5/3 Pro, GPT-4o Transcribe | services / audio-LLMs | Benchmark rows only (no record) | Appear only in third-party/vendor tables; identity/API not verified by WS05 — hand to WS01x |
| Rev.ai API, Microsoft multichannel conversation transcription, iFlytek/Tencent/Baidu/Yandex diarization | services | **Not covered** | Not reachable without search; evidence gap |

## 4. Findings

### 4.1 Headline findings

1. **The field changed in 2025–26; 3.1-era defaults are obsolete.** New: pyannote community-1, pyannoteAI precision-3 + live-1, NVIDIA
   Streaming Sortformer v2.1 and **Nemotron 3 Diarization** (8 speakers, one model for 0.32 s streaming through offline), DiariZen v2,
   joint ASR+diarization LLMs (**VibeVoice-ASR**, **MOSS-Transcribe-Diarize**), **Multitalker-Parakeet**, **DiCoW v3.3**, DiarizationLM on
   Gemma 4. OpenAI's only diarizing model (`gpt-4o-transcribe-diarize`) is deprecated (shutdown 2027-02-26), and Soniox's v5 models — the only
   Soniox versions benchmarked — are deprecated and removed on 2026-12-15 (replaced by `stt-async-v6` / `stt-rt-v6`, 2026-11-03).
2. **Protocol and reference conventions dominate apparent differences** (§2.2): 9.4 % vs 20.3 % DER for the same community-1 output (FluidAudio
   forgiving scorer vs pyannote full protocol; 9.6 % vs 24.2 % for exclusive output). precision-3 looks ≈3× (2.9–3.3×) worse than Nemotron 3 on AMI
   only under NTT forced-alignment references (which Nemotron 3 was trained to match); pyannoteAI's own table gives precision-3 10.7 % on AMI IHM and
   13.5 % on AMI SDM. Never pool DER.
3. **Offline accuracy leaders:** pyannoteAI precision-2/3 (closed) — best in the only independent study (ETH, overall DER 11.2 %, aggregation not
   stated), lowest DER on 5/11 OpenBench sets outright (7/11 including ties) and the best published vendor DER on AMI SDM/IHM, CALLHOME and MSDWild;
   **Nemotron 3** — lowest DER on the other 4/11 OpenBench sets with the lowest macro average, best open-weight evidence and commercially licensed,
   but evidence is NVIDIA- and Argmax-run only; **DiariZen v2** — best open model under original annotations but **CC-BY-NC-4.0 (not usable
   commercially)**.
4. **Streaming:** end-to-end streaming diarizers (Nemotron 3: +0.8–3.5 DER points at 0.32 s vs 30.4 s; Sortformer v2.1; LS-EEND) are far better than
   clustering-based streaming (pyannote streaming in FluidAudio: 38–56 % DER on the AMI headset mix read by its `ami-sdm` flag, forgiving scorer,
   over-counting 5–11 speakers vs 4). Cloud real-time diarization remains weak (vendor-run: DER 14.5–41 %, cpWER 24–56 %), and several real-time APIs
   have none (Deepgram Flux, Google Chirp 3 streaming, OpenAI Realtime, Gladia live per docs/benchmark page).
5. **Speaker caps are hard product constraints:** Sortformer 4 · Nemotron 3 8 · pyannoteAI Live-1 8 · LS-EEND 8 (paper) / 10 (FluidAudio) · Mistral 10
   (stated only when speaker references are used) · AssemblyAI streaming 10 · Soniox 15 · AWS 30 · ElevenLabs Scribe v3 32 · Azure fast transcription
   35 · Speechmatics no limit by default · clustering pipelines (pyannote, DiariZen, pyannoteAI precision) have no fixed cap and degraded least at 5+
   speakers in ETH (precision-2 6.6, DiariZen v1 7.1, pyannote 3.1 10.6 vs Sortformer 22.7–23.9; that bucket is ~94 % VoxConverse broadcast, so it
   is not evidence for >8-speaker meetings).
6. **Best measured ASR+diarization pipelines are diarization-conditioned multi-talker ASR**, not "best ASR + best diarizer glued by timestamps":
   DiCoW v3.3 + Nemotron 3 (soft) tcpWER AMI-SDM 17.06 / NOTSOFAR SC 18.95 vs oracle-diarization ceiling 15.27 / 15.45 (NVIDIA, Tier B).

### 4.2 Standalone diarization — offline / post-processing

**G1 — Full protocol (collar 0, overlap scored), standard references; developer-reported** (S-WS05-001/002/009/026/034):

| System | AMI SDM | AMI IHM | AliMeeting far/ch1 | AISHELL-4 | NOTSOFAR-1 SC | DIHARD III | CALLHOME p2 | VoxConverse | MSDWild | Weights licence |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| pyannote 3.1 | 22.4–22.7 | 18.8 | 24.4–24.5 | 12.2 | — | 21.4–21.7 | 28.5 | 11.2–11.3 | 25.3–25.4 | MIT |
| pyannote community-1 | 19.9 | 17.0 | 20.3 | 11.7 | — | 20.2 | 26.7 | 11.2 | 22.8 | CC-BY-4.0 |
| pyannoteAI precision-2 | 15.6 | 12.9 | 15.2 | 11.4 | — | 14.7 | 16.6 | **8.5** | 17.3 | proprietary |
| pyannoteAI precision-3† | **13.5** | **10.7** | 11.1 | 10.4 | — | 14.5 | **15.6** | 8.6 | **15.3** | proprietary |
| DiariZen Base-s80 | 15.8 | — | 14.1 | 10.7 | 20.3 | 15.9 | — | 9.7 | 17.4 | CC-BY-NC-4.0 |
| DiariZen Large-s80 v2 | 13.9 | — | **10.8** | **10.1** | **16.7** | 14.5 | — | 9.1 | 15.8 | CC-BY-NC-4.0 |
| EEND-TA + FT (Fano) | 15.33 | 11.04 | 11.41 | 12.21 | — | **14.49** | 17.24 | 14.29 | — | not public |
| 3D-Speaker* | 21.76 | — | 19.73 | 10.30 | — | — | — | 11.75 | — | Apache-2.0 |

\*collar/overlap not stated. †pyannoteAI docs table "last updated in October 2026" (S-WS05-072, Tier C; also AVA-AVD 32.7, Ego4D dev 36.8,
RAMC 10.5, REPERE 7.8 — CSV B-WS05-890..901). The page does not state scoring conditions; its community-1 and precision-2 columns are identical to
the card values above (Full protocol), so the same protocol is inferred — *Not Independently Verified*. Vendor also states a 15-dataset average of
**14.35 vs 16.02** for precision-2 (−10.4 % relative), with crosstalk-region confusion −20.7 % and miss −19.3 % (S-WS05-021, C). DIHARD III: EEND-TA
14.49 and precision-3 / DiariZen v2 14.5 are effectively tied.

**G2 — forced-alignment references for AMI/AliMeeting/NOTSOFAR, collar 0 (CALLHOME 0.25 s), overlap scored; NVIDIA paper** (S-WS05-024, B dev.):

| System | latency | AMI SDM | AMI MHM | Ali far | Ali near | NSF1 SC | NSF1 MHM | DIHARD III | CALLHOME p2 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| DiariZen (NVIDIA run) | offline | — | 15.56 | — | 16.78 | — | 14.20 | 14.5 | 14.68 |
| Sortformer v2.1 | 30.4 s | 21.42 | 15.81 | 13.69 | 11.57 | 30.49 | 21.77 | 19.09 | 10.32 |
| **Nemotron 3 Diarization** | 30.4 s | **11.14** | **9.25** | **10.47** | **6.40** | **11.00** | **6.77** | **12.73** | **9.10** |
| Nemotron 3 Diarization | 1.04 s | 12.80 | 9.48 | 10.80 | 6.59 | 12.77 | 7.70 | 13.18 | 10.29 |
| Nemotron 3 Diarization | 0.32 s | 12.95 | 10.05 | 11.60 | 7.19 | 14.53 | 8.65 | 13.55 | 11.32 |

**G3 — ETH Zurich, independent** (collar 0.25 s, overlap scored, defaults, 196.6 h of CALLHOME + VoxConverse + AMI + AliMeeting; how the
"overall" DER aggregates files is not stated — *Not Independently Verified* as pooled; S-WS05-016, B):

| System | Overall | Eng | Zho | Deu | Jpn | Spa | 2 spk | 4 spk | 5+ spk | RTFx (A6000) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| pyannoteAI (precision-2 API) | **11.2** | **6.6** | 10.0 | **8.3** | 13.8 | **14.3** | **9.9** | **10.1** | **6.6** | n/a (cloud) |
| DiariZen large-s80 (v1) | 13.3 | 7.0 | 10.1 | 11.6 | 15.6 | 19.1 | 11.4 | 12.7 | 7.1 | 20.2 |
| Sortformer v2 (streamed full-length) | — | 14.1 | 9.4 | 9.6 | **12.7** | 21.1 | 10.4 | 13.2 | 22.7 | 209.5 |
| Sortformer v1 (12-min chunks) | — | 15.5 | 13.1 | 11.1 | 16.5 | 21.9 | 11.5 | 21.3 | 23.9 | 164.7 |
| pyannote 3.1 | — | 11.5 | 19.8 | 19.0 | 28.8 | 27.3 | 19.9 | 17.1 | 10.6 | 45.0 |

Missed speech was the dominant error for most systems (onset/offset timing); Sortformer's main weakness was speaker confusion; Sortformer degrades
beyond its 4-speaker design. ETH's "RTF" is audio length / processing time (higher is better), i.e. RTFx. The 5+ speaker bucket is CALLHOME 2.6 h +
VoxConverse 43.6 h (~94 % broadcast). Per-system worst/best language ratios are 2.0–2.7×, Spanish is worst for 5 of 6 systems (Japanese for
pyannote 3.1), and language is confounded with corpus (German, Japanese and Spanish come only from CALLHOME). precision-3 and community-1 were not
evaluated.

**G4 — Argmax OpenBench** (no collar; 11 datasets; AMI on forced-alignment refs; runs 2026-09-22, except AWS whose latest run is 2025-02-17;
S-WS05-018, B for AWS/Deepgram/pyannoteAI, C for Argmax SpeakerKit rows):

| Dataset | AWS Transcribe | Deepgram nova-3 (diarize v1) | pyannoteAI precision-3 | community-1 (SpeakerKit) | Sortformer v2.1 (SpeakerKit) | Nemotron 3 (SpeakerKit) |
|---|---:|---:|---:|---:|---:|---:|
| AISHELL-4 | 22 | 96 | **10** | 12 | 32 | 11 |
| AMI-IHM (FA refs) | — | 36 | 30 | 36 | 18 | **9** |
| AMI-SDM (FA refs) | — | 44 | 32 | 38 | 23 | **11** |
| AVA-AVD | 61 | 67 | **34** | 48 | 60 | 45 |
| AliMeeting | 42 | 95 | **11** | 23 | 21 | 18 |
| CALLHOME | 37 | 66 | **15** | 30 | 19 | **15** |
| DIHARD-III | 36 | 37 | 14 | 22 | 21 | **13** |
| EGO4D | 61 | 70 | **37** | 48 | 50 | 41 |
| Earnings-21 | 18 | 20 | **10** | **10** | 45 | 20 |
| MSDWILD | 40 | 65 | **22** | 33 | 33 | 23 |
| VoxConverse | 13 | 17 | 9 | 11 | 22 | **8** |
| **Macro avg DER** | 37 (9 sets) | 56 | 20 | 28 | 31 | **19** |
| **Speaker-count accuracy avg** | 53 | 32 | 64 | 50 | 46 | **71** |
| **Speed factor avg** | 6× | 322× | 50× | 558× (M2 Ultra) | 162× | 242× |

precision-3 is lowest outright on 5/11 sets and tied on 2 more; Nemotron 3 is lowest on 4/11 and has the lowest macro average. AWS has no AMI
rows, and OpenBench itself says averages over different dataset sets "are not directly comparable" (this also applies to speaker-count accuracy
and speed factor); on the 9 datasets both ran, Deepgram averages 59 vs AWS 37. AWS's speed factor 6× means 6× faster than real time, including the
API round-trip. The Sortformer v2.1 (`384_94MB`) and Nemotron 3 (`684_74MB`) SpeakerKit builds live in the proprietary `argmaxinc/speakerkit-pro`
repo (NDA; S-WS05-087).
(Deepgram's Chinese outliers are attributed by Argmax to language auto-detect; both third-party benchmarks of Deepgram used the deprecated
`diarize=true`, which routes to the **v1** diarizer — Deepgram's v2 batch diarizer is unbenchmarked; S-WS05-040.)

### 4.3 Standalone diarization — streaming / real-time

| System | Mechanism | Latency | Max spk | Meeting evidence (conditions) | Licence | Tier |
|---|---|---|---:|---|---|---|
| **Nemotron 3 Diarization** | E2E Sortformer-style + Arrival-Order Speaker Cache | 0.32 / 0.64 / 1.04 s buffer (+compute) | 8 | AMI SDM (FA) 12.95, NSF1 SC 14.53, DIHARD III 13.55 @0.32 s; RTFx 54 (B1, compiled, RTX PRO 5000) | OpenMDW-1.1 | B dev. |
| Streaming Sortformer v2.1 | E2E + AOSC | 1.04 s (also 30.4 s) | 4 | AMI SDM (FA) 20.57 (card) / 21.73 (paper) @1.04 s; NSF1 ≥5 spk 36.76 | NVIDIA OML | C/B |
| LS-EEND (FluidAudio CoreML) | E2E online attractors | 100 ms frames, 900 ms preview | 8 (paper) / 10 (FluidAudio) | AMI 20.7 (FluidAudio harness, labelled SDM; channel and collar not documented for this run), RTFx 74.5 M4 Max CPU; paper online AMI headset mix 20.76 (no collar), CALLHOME 12.11 (0.25 s collar) | MIT (upstream verified; LDC-data checkpoints) | C/B |
| pyannote community-1 chunked streaming (FluidAudio) | per-chunk clustering | 3–10 s chunks | — | AMI headset mix (read by FluidAudio's `ami-sdm` flag) 38.2 (10 s/0 s) … 55.9 (5 s/2 s) DER, forgiving scorer; speaker over-count. Pipeline is community-1 per Benchmarks.md but pyannote 3.1 per README (C14) | CC-BY-4.0 | C |
| Diart | incremental clustering | 0.5–5 s | — | results only as image; pins pyannote <3.1 | MIT | C |
| pyannoteAI live-1 | undisclosed (cloud, WebSocket, 100 ms chunks) | sub-300 ms (vendor-stated) | 8 | DIHARD III 19.8 (FA 4.8 / miss 7.7 / confusion 7.3; collar not stated); no meeting-set evidence; up to 5 h per stream | proprietary (~EUR 0.17–0.20/h, table-order inference) | C |

Long-recording consistency mechanism matters: FluidAudio's Sortformer v2.1 **without** speaker cache (independent 30.72 s windows) scores 56.7 %
DER (speaker confusion 32.7) vs **26.4 %** (confusion 2.4) **with** the streaming speaker cache on the same AMI SDM files (S-WS05-032). Speech-LLM
diarization decoded per 30 s window gives 66.3 % DER on AMI until VBx speaker linking brings it to ~22–24 % (S-WS05-060).

### 4.4 ASR with built-in diarization

**4.4.1 Cloud services — capability verification (official docs, S-WS05-039…054; Tier C)**

| Service | Batch diarization | Streaming diarization | Max speakers | Speaker naming / enrolment | Notable limits |
|---|---|---|---|---|---|
| AssemblyAI (`assemblyai-stt-3-7`; RT `assemblyai-stt-3-7-realtime`, `universal-3-6-pro`) | yes (speakers_expected, min/max hard bounds) | **beta** | streaming 1–10 hard cap; batch not stated | name/role identification | RT: overlap assigned to one speaker; first 1–2 turns may be wrong; <1 s turns `PENDING`; STT-3.7-Realtime has no published diarization result |
| Deepgram (Nova-1/2/3) | yes, `diarize_model` v2 (batch) | yes, v1 only | not documented | — | `diarize=true` deprecated → v1; Whisper not supported; Flux has no diarization (Deepgram's own page, S-WS05-040) |
| Speechmatics (`model`: `enhanced`, `standard`, `melia-1`, `oak-1`; `operating_point` deprecated in SaaS) | yes | yes (per-word labels) | `max_speakers` ≥2, no limit by default (S-WS05-082) | speaker identifiers (≤50 per session) — biometric (S-WS05-081) | identification not on Melia 1 / Oak 1 (diarization is) |
| AWS Transcribe | yes | yes | **30** | — | — |
| Azure AI Speech | yes (fast/batch, maxSpeakers 2–**35**) | yes (ConversationTranscriber) | 35 | — | mono only |
| Google Chirp 3 (`chirp_3`) | yes (Recognize, BatchRecognize) | **no** (chirp_3 streams transcription only) | hints only | — | mono; 20 min cap with word timestamps |
| ElevenLabs Scribe v3 (`scribe_v3`) / v3 Live | yes | yes (v3 Live) | **32** | `infer_speaker_names` (content-based; "free for now on all plans"); `use_speaker_library` known-speaker identification — treat as biometric | Scribe v2 Realtime had none; v3 diarization unbenchmarked; silence is billed |
| OpenAI `gpt-4o-transcribe-diarize` | yes | streamed segments only, not Realtime API | 4 known-speaker refs | voiceprint references — biometric | **deprecated, shutdown 2027-02-26** |
| Gladia (`solaria-1` default; `solaria-3` pre-recorded only) | yes | not documented (live transcription only) | hints only | — | — |
| Soniox (`stt-async-v6` / `stt-rt-v6`; v5 deprecated, removed 2026-12-15) | yes | yes | **15** | — | RT labels may flip before stabilising; v6 diarization unbenchmarked |
| Mistral Voxtral Mini Transcribe 3 / Realtime 3 | yes | yes | 10 stated only with speaker references (≤8 clips); no cap documented otherwise | voice references — biometric | **no overlapping speech**; RT segments lack timestamps; diarize incompatible with turn detection |
| Meta Muse Voice Transcribe (`muse-voice-transcribe-1.0`; S-WS05-079) | yes (DIARIZATION mode) | yes (realtime WebSocket speaker events) | not stated | — | **turn-level timestamps only** (no word timestamps); USD 0.18/h; lifecycle and launch date not stated |

**4.4.2 Cloud accuracy evidence — vendor-run, Tier C (AssemblyAI benchmark, S-WS05-028; collar/overlap undisclosed; competitor-run)**

| Batch | mean DER (AMI, CallHome, DiPCo, NOTSOFAR, VoxConverse, MSDWild) | mean cpWER (4 sets) |
|---|---:|---:|
| AssemblyAI-STT-3.7 | 12.05 | 24.22 |
| AssemblyAI Universal-3.5 Pro (deprecated) | 12.20 | 26.66 |
| ElevenLabs Scribe v2 | 14.58 | 26.41 |
| Grok STT | 15.43 | 36.03 |
| Voxtral Mini Transcribe 2 | 15.93 | 38.11 |
| Speechmatics Enhanced | 16.22 | 33.67 |
| Gladia Solaria-1 | 16.69 | 36.51 |
| AWS Transcribe | 16.88 | 32.02 |
| Deepgram Nova-3 (diarizer version not stated) | 17.40 | 34.82 |
| Soniox stt-async-v5 (deprecated; removed 2026-12-15) | 24.19 | 43.83 |

| Real-time | mean DER (CALLHOME, AMI, DiPCo, NOTSOFAR) | mean cpWER | NOTSOFAR DER |
|---|---:|---:|---:|
| Meta Muse Voice Transcribe (`muse-voice-transcribe-1.0`; turn-level timestamps; run 2026-09-03..09-15) | 14.51 | 24.23 | 7.34 |
| AssemblyAI Universal-3.6 Pro Realtime (previous generation; STT-3.7-Realtime not benchmarked; run 2026-09-15..10-24) | 16.68 | 30.92 | 12.09 |
| Reson8 (4-speaker cap) | 16.72 | 34.32 | 18.98 |
| Azure Realtime STT | 20.43 | 40.95 | 19.19 |
| Speechmatics Enhanced RT | 22.16 | 37.14 | 25.74 |
| Speechmatics Standard RT | 25.71 | 48.85 | 31.47 |
| AWS Transcribe Streaming | 27.48 | 46.07 | 23.79 |
| Soniox Realtime (presumably stt-rt-v5, now deprecated; run 2026-09-21..09-23) | 31.77 | 42.78 | 33.76 |
| Deepgram Nova-3 Multi / Nova-3 | 32.05 / 34.01 | 52.41 / 56.09 | 26.03 / 26.37 |
| Smallest Pulse | 41.35 | 53.34 | 27.87 |

Independent-ish cross-checks disagree on ordering: **Indic DiarBench** (22 Indian languages, no collar, overlap scored; Sarvam co-authored —
third-party rows B, Sarvam's own rows C): Sarvam 16.0 DER / 38.8 cpWER, AWS 23.5 / 43.7, Deepgram 32.0 / 63.2, Azure 34.8 / 60.8, ElevenLabs
(version not stated) 35.0 / 58.3, GPT-4o 36.2 / 83.1, AssemblyAI Universal-2 40.5 / 88.6, Gemini 3 Pro 74.0 / 58.9. **OpenBench**: AWS 37 % vs
Deepgram 59 % mean DER on the 9 datasets both ran (AWS run 2025-02-17). **Picovoice** (VoxConverse EN, older, C): AWS 11.1, Azure 15.7, Google
enhanced 24.0, Google standard 50.2, Falcon 10.3, pyannote 9.0.

**4.4.3 Joint open-weight ASR + diarization models**

| Model | Size / licence | Evidence | Notes |
|---|---|---|---|
| **VibeVoice-ASR** | 8.67B / MIT | Dev. report (B): DER AMI-SDM 13.43, AMI-IHM 11.92, AISHELL-4 6.77, AliMeeting 10.92; cpWER/tcpWER AMI-SDM 28.82/29.80 vs Gemini 2.5 Pro 34.78/41.39 and Gemini 3 Pro 26.91/**64.86** (Gemini evaluated by Microsoft on 240 s chunks; VibeVoice on full audio) | tcpWER≈cpWER ⇒ good timing; Gemini's tcpWER gap suggests poor timestamps, but the chunked input confounds it. MOSS card: VibeVoice podcast/movies cpCER 48.3/42.5 (weak out of meetings). Organiser MLC-SLM 2 baseline built on fine-tuned VibeVoice-ASR: dev tcpMER 79.15. |
| **MOSS-Transcribe-Diarize** | 0.9B / Apache-2.0 | **Developer-reported only** (own card, C): cpCER AISHELL-4 15.83 vs Gemini 3 Pro 27.43, ElevenLabs 37.95, Doubao 27.86 — several comparator values (Gemini 3 Pro, Gemini 2.5 Pro AliMeeting, VibeVoice) are copied from Microsoft's VibeVoice report, where Gemini got 240 s chunks. The MLC-SLM 2 Task 1 win (organiser-scored eval tcpMER 14.93, Tier A, 2-speaker) was by the MOSS team's Whisper-large-v3 + Qwen3-8B system, not this checkpoint (its config is Qwen3-0.6B-sized with a whisper-medium-sized encoder) | 90 min single pass; no DER published; cpCER < CER oddity (§5, C6); contradictions C15, C17 |
| Multitalker-Parakeet streaming 0.6B (not native — needs an external diarizer) | 0.6B / NVIDIA OML | cpWER AMI-IHM 21.26, AMI-SDM 37.44 with Sortformer v2; tcpWER AMI-SDM 21.18 with Nemotron 3 vs 34.13 with Sortformer v2.1 | one ASR instance per speaker |
| VibeVoice-ASR-Streaming "7B" / "1.5B" | 8.67B / 2.81B params; MIT | technical report arXiv 2609.02812 (S-WS05-092) not yet extracted | 10 languages |

### 4.5 ASR + diarization combination evidence (spec §14)

Measured (published) combinations:

| Combination | Metric / dataset | Result | Oracle-diarization ceiling | Tier |
|---|---|---:|---:|---|
| DiCoW v3.3-large + **Nemotron 3 (soft)** | tcpWER AMI-SDM / NSF1-SC / AMI-MHM / NSF1-MHM | **17.06 / 18.95 / 12.35 / 10.30** | 15.27 / 15.45 / 11.72 / 8.78 | B dev. |
| DiCoW v3.3-large + DiariZen | same | 19.32 / 25.63 / 15.17 / 18.57 | — | B dev. |
| DiCoW v3.3-large + Sortformer v2.1 | same | 30.11 / 42.56 / 18.17 / 30.14 | — | B dev. |
| Multitalker-Parakeet (1.12 s) + Nemotron 3 | same | 21.18 / 31.65 / 13.84 / 18.68 | 17.79 / 26.34 / 12.66 / 16.86 | B dev. |
| Multitalker-Parakeet (1.12 s) + Sortformer v2.1 | same | 34.13 / 51.35 / 18.64 / 35.59 | — | B dev. |
| WhisperX (faster-whisper + wav2vec2 alignment + pyannote) | DER / WER AMI-SDM; AliMeeting | 23.05 / 39.65; 35.53 / 36.62 | — | B (3rd-party) |
| DiarizationLM-8B post-correction on USM + turn-to-diarize | WDER / cpWER Fisher; CALLHOME | 5.32→3.28 / 21.19→18.37; 7.72→6.66 / 24.39→23.57 | — | C |
| DiarizationLM-Gemma-4-E4B-v2 on USM frontend | cpWER Fisher / CALLHOME / AMI / ICSI | 17.63 / 21.03 / 39.54 / 43.28 | — | C |
| Argmax WhisperKit Pro (Parakeet v3) + SpeakerKit Pro | WDER CALLHOME-EN / Earnings-21 | 5.99 / 5.16 (Deepgram nova-3: 5.01 / 6.18) | — | C |
| NOTSOFAR-1 winner (USTC) | tcpWER single-ch / multi-ch (per-session macro-average — not comparable to the compound tcpWER rows above; Nemotron paper fn. 13) | 22.2 / 10.8 (baseline 41.4 / 28.3) | — | A |

Lessons: (1) the diarizer is the biggest lever on speaker-attributed WER — the same ASR swings from 17 to 30 tcpWER on AMI-SDM; (2) lower DER does
not always mean lower tcpWER (NOTSOFAR winner had the worst dev DER, 14.19 vs 7.9–10.4; S-WS05-059); (3) LLM post-processing helps 2-speaker
telephony WDER but CHiME reviews found LLM post-processing marginal at high cost in far-field meetings (S-WS05-058); (4) multi-channel audio
halves NOTSOFAR tcpWER, but most top teams still diarized single-channel.

**Recommended pipelines per scenario** — everything below is a **PROPOSED architecture** unless the row cites a measured combination above.

| Scenario | Proposed pipeline | Alignment approach | Resources | Privacy | Main limitation | Confidence |
|---|---|---|---|---|---|---|
| Premium cloud batch | Best-WER batch ASR (per WS01/WS03) + **pyannoteAI precision-3** exclusive diarization (opt-in `model='precision-3'`; pyannoteAI can itself orchestrate `parakeet-tdt-0.6b-v3` / `faster-whisper-large-v3-turbo`); alt: native AssemblyAI-STT-3.7 or ElevenLabs Scribe v3 (v3 unbenchmarked; evidence is Scribe v2) | word timestamps → exclusive speaker turns; `speakerProbability` for overlap | cloud only; precision-3 list price EUR 0.112/h (~USD 0.121/h, Developer plan, S-WS05-075) | audio to 2 vendors; pyannoteAI keeps outputs 24 h and `media://` uploads ≤48 h, says it does not train on customer audio, and runs batch jobs in any region by default — select the EU region and use the delete endpoints | precision-3 per-dataset evidence is vendor-only (Tier C, scoring conditions not stated); precision-2 is still the API default | Medium |
| Budget cloud batch | Native diarization of the chosen ASR (AWS, Deepgram `diarize_model=v2`, Speechmatics) **or** self-hosted Parakeet + Nemotron 3 on a rented GPU (Nemotron 3 RTFx > 1,000 offline) | native word-level speaker labels | cloud or 1 GPU | single vendor | Deepgram v2 unbenchmarked; AWS speed factor only 6× real time (lowest in OpenBench) | Low |
| Premium real-time cloud | AssemblyAI STT-3.7 Realtime (beta, ≤10 spk; no published diarization result — the vendor's benchmarked RT row is the previous-generation Universal-3.6 Pro Realtime, mean DER 16.68) or Meta Muse Voice Transcribe (best vendor-run RT DER 14.51, but turn-level timestamps only) or Speechmatics Enhanced RT or Azure ConversationTranscriber; standalone option: pyannoteAI Live-1 (sub-300 ms, 8 spk; one vendor DIHARD III figure) joined to a streaming ASR; re-diarize the full recording in batch afterwards (precision-3 / Nemotron 3) and reconcile labels | per-word RT labels; post-meeting relabel | cloud | Live-1 streams are processed in the EEA and not stored | RT mean DER ≥ 14.5 % for all 11 systems in the vendor-run table (≥ 16.7 % excluding Meta Muse) | Low–Medium |
| Ultra-low-latency live | Local **Nemotron 3 @ 0.32–1.04 s** + streaming ASR (e.g. Nemotron/Parakeet streaming) joined on word times; or **Multitalker-Parakeet + Nemotron 3** (measured tcpWER AMI-SDM 21.18 @1.12 s) | frame-level speaker activity × word times | NVIDIA GPU (or CoreML port) | on-device | 8-speaker cap; GPU | Medium (measured for MT-Parakeet) |
| Fully offline mobile (iOS) | FluidAudio: Parakeet TDT v3 CoreML + **LS-EEND** or Nemotron 3 CoreML (`FluidInference/nemotron-3-diarization-coreml`, OpenMDW-1.1) (live) and community-1 CoreML (post-meeting pass); set FluidAudio's `ModelHub.offlineMode = true` and bundle the models | timeline join; exclusive segments for word attribution | ANE. The Argmax SpeakerKit Pro builds (Nemotron 3 `684_74MB`, Sortformer v2.1 `384_94MB`) are proprietary/NDA and need a commercial Argmax licence | fully local | Evidence vendor-reported; LS-EEND is MIT but its real-data checkpoints were adapted on LDC CALLHOME/DIHARD data (dataset-terms review, WS09) | Low–Medium |
| Fully offline mobile (Android) | sherpa-onnx: pyannote segmentation-3.0 + 3D-Speaker/NeMo int8 embeddings + Whisper/Parakeet ONNX; or Nemotron 3 LiteRT/ONNX conversions | segment join | CPU int8 | local | No DER published for sherpa-onnx | Low |
| Fully offline desktop | WhisperX-style: faster-whisper or Parakeet + wav2vec2 alignment + **community-1** (commercial-safe) or Nemotron 3 (NeMo-Speech.cpp); on Mac, FluidAudio or Argmax's open `speakerkit-coreml` (framework MIT, models CC BY 4.0, S-WS05-066; SpeakerKit Pro needs a commercial Argmax licence) | forced alignment + exclusive diarization | 8 GB GPU or Apple silicon | local; pyannote telemetry must be disabled (`PYANNOTE_METRICS_ENABLED=0`) | Overlap handling weak in WhisperX | Medium |
| High-end workstation | **DiCoW v3.3 + Nemotron 3 soft** (measured best tcpWER) or VibeVoice-ASR 8.67B (single-pass ≤60 min); DiariZen v2 only for non-commercial research | diarization-conditioned decoding | VibeVoice 8.67B params in BF16 ≈ 17.3 GB (16.2 GiB) of weights, excluding KV cache and activations, so a ≥24 GB GPU is a planning assumption, not a measured figure | local | research code; DiCoW per-speaker compute | Medium (measured on AMI/NOTSOFAR) |
| Noisy conference room | Nemotron 3 (NSF1 SC 11.0 FA refs) or precision-3 (vendor noise-robustness claims, S-WS05-068) + overlap-aware SA-ASR (DiCoW); use multi-channel arrays where available | as above | GPU | — | Far-field + >8 speakers breaks Nemotron 3 | Medium |
| Multilingual meetings | Acoustic diarizer (precision-3 / Nemotron 3 / community-1) is language-agnostic, but ETH shows DER varies 2.0–2.7× across languages (Spanish worst for 5/6 systems; language confounded with corpus); joint models: MOSS 0.9B (developer claims 50+ languages; the 14-language MLC-SLM 2 win was by the team's larger Whisper-large-v3 + Qwen3-8B system), VibeVoice (50+); Indic: Sarvam (own rows Tier C in a co-authored benchmark) | — | — | — | Code-switching diarization evidence absent | Low |
| Long recordings (1–3 h+) | Speaker-cache streaming models (Nemotron 3, Sortformer v2.1 — no max duration) or clustering pipelines (community-1, precision-3); avoid window-independent decoding (Sortformer offline windows, Speech-LLM 30 s windows) | — | — | — | VibeVoice 60 min / MOSS 90 min single-pass caps; Sortformer v1 ~12 min | Medium |
| High speaker count (>8) | Clustering pipelines (pyannoteAI precision-2/3, community-1, DiariZen) — ETH 5+ spk: precision-2 6.6, DiariZen v1 7.1, pyannote 3.1 10.6 vs Sortformer 22.7–23.9 (precision-3 and community-1 not in ETH); cloud: AWS (30), ElevenLabs (32), Azure (35), Speechmatics (no default limit) | — | — | — | ETH's 5+ bucket is ~94 % VoxConverse broadcast — no >8-speaker meeting evidence. Avoid Sortformer (4), Nemotron 3 (8), pyannoteAI Live-1 (8), Mistral (10 with speaker references), AssemblyAI streaming (10), Soniox (15) | Medium |

### 4.6 Leaderboard D (input for §13) — rubric ordinal ranking, not a computed score

Rubric (plan §8.2 diarization weights): meeting DER 40 · overlap 15 · streaming 10 · speaker-count / long-form 10 · compute / offline 10 ·
integration / licence 15. Ranks are WS05 judgements from the comparison groups above; the coordinator's scoring script should recompute.

**D1 — Standalone diarization systems**

| # | System | Deploy | Mode | Why | Key weakness | Confidence |
|---|---|---|---|---|---|---|
| 1 | pyannoteAI **precision-3** (precision-2 evidence carries over) | cloud API / paid on-prem | offline | Best in only independent study (prec-2, overall 11.2 %); lowest DER on 5/11 OpenBench sets outright (7/11 incl. ties); best published vendor DER on AMI SDM/IHM, CALLHOME and MSDWild (G1); best 5+ speaker result in ETH (prec-2) | closed; per-dataset numbers vendor-only (Tier C); opt-in on the API; FA-reference AMI ≈3× Nemotron 3 | Medium-High |
| 2 | NVIDIA **Nemotron 3 Diarization** | local (GPU, CoreML/ONNX ports) | **offline + streaming** | Best open-weight DER (NVIDIA + OpenBench), best speaker counting (71 %), 0.32 s streaming, commercial licence | 8 speakers; no independent academic replication; FA-convention advantage on AMI | Medium |
| 3 | **DiariZen large-s80 v2** | local GPU | offline | Best open far-field DER (original refs); independent ETH confirmation (v1) | **non-commercial weights**; RTFx ≈20 (≈20× faster than real time on A6000, ETH v1) — far slower than Sortformer/Nemotron | High (accuracy) / blocked (commercial) |
| 4 | pyannote **community-1** | local (CPU/GPU/CoreML) or hosted on the pyannoteAI API | offline | Commercial-safe CC-BY-4.0, mature ecosystem, fast on ANE (558× M2 Ultra) | 0.3–10.3 DER points behind precision-2 on its card (median ≈5); ~9 points behind Nemotron 3 on the OpenBench macro average | High |
| 5 | Streaming **Sortformer v2.1** | local | streaming | Fast, proven in SA-ASR stacks | 4 speakers; far behind Nemotron 3 | High |
| 6 | **LS-EEND** (FluidAudio) | on-device | streaming | Best documented on-device streaming DER (FluidAudio harness 20.7 on AMI labelled SDM, scorer settings not stated; paper online AMI headset mix 20.76 at collar 0); MIT | research prototype; LDC-data checkpoints (dataset terms); developer + FluidAudio evidence only | Low |
| — | Provisional (insufficient comparable evidence): 3D-Speaker, Senko, Picovoice Falcon, Rev Reverb v2 (non-production licence), Diart, NeMo MSDD, pyannoteAI live-1 (one vendor DIHARD III figure), sherpa-onnx | | | | | Low |

**D2 — ASR with built-in (native/joint) diarization** — provisional: cloud evidence is vendor-run (Tier C) and inconsistent across benchmarks.

| # | System | Deploy | Mode | Basis | Confidence |
|---|---|---|---|---|---|
| 1 | AssemblyAI-STT-3.7 (pre-recorded) | cloud | batch (RT via STT-3.7-Realtime, beta diarization, unbenchmarked) | Best batch DER/cpWER in its *own* benchmark (12.05 / 24.22). Its benchmarked RT row is the previous-generation Universal-3.6 Pro Realtime (2nd of 11, 16.68); STT-3.7-Realtime has no published diarization result; poor older-model Indic result | Low |
| 2 | ElevenLabs Scribe v2 (v3 is current, diarization unbenchmarked) | cloud | batch (+ v3 Live RT) | 3rd batch DER / 2nd batch cpWER (competitor-run); Scribe v3 supports 32 speakers | Low |
| 3 | Meta Muse Voice Transcribe (`muse-voice-transcribe-1.0`) | cloud | batch + RT | Best RT mean DER / cpWER in the vendor-run RT table (14.51 / 24.23; competitor-run, Tier C); turn-level timestamps only; max speakers and lifecycle not stated | Low |
| 4 | VibeVoice-ASR 8.67B | local | batch | Dev-reported DER 6.8–13.4 on meetings, MIT | Low–Medium |
| 5 | MOSS-Transcribe-Diarize 0.9B | local | batch | Developer-reported cpCER only (comparators partly copied); the Tier-A MLC-SLM 2 win was the team's larger Whisper-large-v3 + Qwen3-8B system; Apache-2.0 | Low |
| 6 | Speechmatics Enhanced | cloud / on-prem | batch + RT | mid-pack in both modes; no default speaker limit; enrolment | Low |
| 7 | AWS Transcribe | cloud | batch + RT | 30 speakers; mid DER; 2nd in Indic DiarBench; slowest in OpenBench (6× real time) | Low–Medium |
| 8 | Azure AI Speech | cloud | batch + RT | 4th of 11 RT mean DER (20.43 %, vendor data); 35 speakers | Low |
| 9 | Deepgram Nova-3 | cloud / self-host | batch + RT | Fast; benchmarks measured only diarizer v1 | Low |
| — | Gladia Solaria-1, Mistral Voxtral Transcribe 3, Soniox v6 (only the deprecated v5 was benchmarked), Google Chirp 3 (no evidence), OpenAI gpt-4o-transcribe-diarize (**deprecated**) | | | | Low |

Multitalker-Parakeet and DiCoW are not in D2: they are speaker-attributed ASR models that need an external diarizer (see §4.5).

**Shortfall:** the spec's "Top 10 diarization systems" cannot be filled with *comparable, ranked* evidence: 6 standalone + 9 native systems qualify
for an ordinal rank; the rest are provisional. No padding was done.

### 4.7 Other required dimensions

| Dimension | Evidence found | Gap |
|---|---|---|
| Speaker counting | OpenBench SCA (Nemotron 3 71 %, precision-3 64 %, AWS 53 %, community-1 50 %, Sortformer 46 %, Deepgram 32 %); Nemotron card DIHARD III count acc. 76–81 % (MAE 0.27–0.33); FluidAudio 12–15/16 AMI meetings correct; clustering streaming over-counts | No cloud vendor publishes counting accuracy |
| Speaker switching | No system publishes a turn-change / switching metric. Proxies: AssemblyAI RT first 1–2 turns misassigned, `PENDING` <1 s turns; Soniox RT labels flip; Speechmatics `prefer_current_speaker` trades missed brief turns | Metric gap — propose label-flip rate + turn-boundary F1 in benchmark protocol |
| Speaker confusion | Component values: pyannote 3.1 (AMI SDM 7.5), precision-3 vs -2 (single-speaker 2.57 vs 3.13, crosstalk 1.26 vs 1.59), FluidAudio per-meeting SE | — |
| Overlap | precision-3 crosstalk miss −19.3 %; DiariZen 4 overlapping speakers per window; FluidAudio: community-1 outputs ≥2 speakers on 45.8–63.7 % of overlapped speech; exclusive output adds 4–5 DER points; Mistral: overlap unsupported; AssemblyAI RT: overlap → single speaker; WhisperX: overlap poorly handled; SpeechLM overlap DER 46 % | No vendor publishes overlap-region DER except pyannoteAI |
| Max speakers | §4.1 item 5 | Google, Gladia, Deepgram, AssemblyAI batch, Meta Muse: not documented |
| Long-recording consistency | speaker-cache vs windowed (26.4 vs 56.7 % DER); Speech-LLM local labels (66.3 % → 22 % with VBx); single-pass caps VibeVoice 60 min, MOSS 90 min; Sortformer v1 ~12 min; Sortformer v2.1 card: may degrade on very long audio | No 2-hour+ benchmark found for any system |
| Timestamp alignment | tcpWER vs cpWER gap (VibeVoice ≈1 pt; Gemini 3 Pro ≈38 pt, but Microsoft fed Gemini 240 s chunks); Meta Muse returns turn-level timestamps only; WhisperX wav2vec2 forced alignment (no timing for numerals/symbols outside aligner vocab); Google Chirp 3 word timestamps cap batch at 20 min; Mistral RT segments without timestamps; OpenAI streaming assigns speaker only at segment end | No ms-level speaker-boundary error metrics published |
| Offline compatibility | Verified offline paths: pyannote (local clone), NeMo/Nemotron 3 (ungated HF), DiariZen, FluidAudio (offline-only mode `ModelHub.offlineMode = true`, off by default — bundle the model assets; fetches then fail with `DownloadError.networkDisabled`), sherpa-onnx, Senko. Picovoice Falcon runs inference offline but needs online AccessKey validation against Picovoice licence servers, so it is not air-gap capable (S-WS05-094) | — |
| Compute | RTFx: Nemotron 3 1,340 (B1 eager) – 15,113 (B32 compiled) offline, 12.5–292 at 0.32 s (RTX PRO 5000); Sortformer v2 214, pyannote 3.1 45, DiariZen 20 (A6000, ETH); community-1 31 s/h, precision-2 14 s/h (H100); precision-3 3.05 s/h accuracy mode (B200); Senko 5 s/h (RTX 4090), 7.7 s/h (M3); Picovoice Falcon 0.1 GB RAM, "2 core-hours" vs pyannote 442 (vendor, definition ambiguous) | Phone-class energy/RAM unmeasured |
| Licences | Commercial-OK weights: community-1 (CC-BY-4.0, attribution), pyannote 3.1 and 2.x (MIT), Sortformer v2 (CC-BY-4.0), LS-EEND (MIT; LDC-data checkpoints), DiarizationLM-Gemma-4 (Apache-2.0 on an Apache-2.0 base; LDC/ICSI/AMI training data), MOSS (Apache-2.0), VibeVoice (MIT), DiCoW (CC-BY-4.0). **Commercial with conditions**: Nemotron 3 (OpenMDW-1.1 — keep the agreement and notices; rights end on patent/copyright suits), Sortformer v2.1 & Multitalker-Parakeet (NVIDIA OML — NOTICE file when redistributing, revocable, guardrail/Trustworthy-AI and export terms). **Non-commercial**: DiariZen (all weights), Sortformer v1, Rev Reverb v1/v2 (Rev Model Non-Production License; outputs restricted too). **Proprietary/NDA**: Argmax SpeakerKit Pro builds (incl. Nemotron 3 `684_74MB`, Sortformer v2.1 `384_94MB`). Restricted: DiarizationLM-Llama (Llama 3 licence). FluidAudio's Sortformer CoreML repo carries one cc-by-4.0 tag but bundles v2 (CC-BY-4.0) and v2.1 (NVIDIA OML) variants — each file's base licence governs | WS09 to confirm OpenMDW-1.1, NVIDIA OML and Rev terms, and the dataset-terms questions (LDC, AMI) |
| Telemetry | pyannote.audio collects model origin, pipeline class, per-file duration and speaker-count parameters by default; opt-out `PYANNOTE_METRICS_ENABLED=0` or `set_telemetry_metrics(False)`; gated HF downloads share user info with pyannote | No telemetry statement found for NeMo, DiariZen, FluidAudio, sherpa-onnx (unknown ≠ none) |

### 4.8 Benchmark protocol for diarization (spec §11, for later execution)

1. **Datasets:** AMI SDM + IHM (both `only_words` and NTT forced-alignment refs), NOTSOFAR-1 SC + MC, AliMeeting far, AISHELL-4, DiPCo/CHiME-6,
   DIHARD III full, CALLHOME p2, VoxConverse v0.3, MSDWild, Earnings-21, MLC-SLM 2 dev, Indic DiarBench; plus in-house 5/15/30/60/120-min and
   multi-hour recordings with 2/4/8/12 speakers, phone-loudspeaker playback captured by a phone mic, and code-switched meetings.
2. **Scoring:** primary = collar 0 + overlap scored (pyannote.metrics); secondary = 0.25 s collar with and without overlap; always report FA / miss /
   confusion, JER, speaker-count accuracy and MAE, overlap-region DER. SA-ASR: cpWER and tcpWER (MeetEval, fixed collar, one normaliser), WDER.
3. **Streaming:** algorithmic latency + measured compute latency (P50/P95), label-flip rate (labels changed after first emission), time-to-stable
   label, turn-boundary F1 at ±250 ms.
4. **Configs:** vendor defaults **and** best-documented settings (e.g. Deepgram `diarize_model=v2`, AssemblyAI speaker bounds) recorded per run; no
   oracle speaker count unless a separate column.
5. **Hardware/variance:** fixed GPU/CPU/Apple-silicon/phone classes; 3 runs for cloud APIs on different days; report mean ± SD and API model
   revision/date.

## 5. Contradictions and root-cause notes

| # | Claim A | Claim B | Hypothesis | Evidence | Verdict |
|---|---|---|---|---|---|
| C1 | pyannote 3.1 AMI SDM 22.4, AliMeeting 24.4, DIHARD 21.7 (3.1 card) | 22.7 / 24.5 / 21.4 ("legacy" column, community-1 card 2025-09) | re-run with newer pyannote.audio/refs | both Full protocol | Partly explained; both kept |
| C2 | Sortformer v2.1 AMI SDM 17.80 @30.4 s, NOTSOFAR "Eval SC (full)" 27.07 (v2.1 card) | 21.42, NSF1 SC 30.49 (Nemotron paper) | NOTSOFAR: the card uses original references (it states FA RTTMs only for AMI and AliMeeting) while the paper uses FastMSS FA references — plausibly explains 27.07 vs 30.49 (both single-channel). AMI SDM: both use NTT FA references, so the gap is unexplained | v2.1 card; Nemotron paper (WS10 NUM-08) | Partly explained (NOTSOFAR); AMI unexplained; both kept |
| C3 | precision-2 AMI IHM 12.9 (pyannote) | precision-3 AMI IHM 30 (OpenBench) | forced-alignment vs `only_words` references; Nemotron 3 trained on FA refs | OpenBench footnote; Horiguchi et al. (S-WS05-025) | Explained (annotation convention) |
| C4 | community-1 AMI IHM 17.0 (pyannote, PyTorch) | 9.4 (FluidAudio CoreML, forgiving scorer, overlapping output; an earlier exclusive-output run gave 10.6) | forgiving scorer, plus the CoreML port | the same output scored with the pyannote protocol gives 20.3 (18.3 tuned), so the port is ~1–3 points worse than PyTorch and the scorer explains the rest | Explained |
| C5 | DiariZen VoxConverse 9.1–9.7 (BUT) | 28.39 (3D-Speaker table) | old checkpoint / config / scoring | 3D-Speaker states no version/collar | Unexplained — both kept |
| C6 | MOSS AliMeeting cpCER 22.17 < CER 24.86 | cpCER ≥ CER for same hypothesis | different normalisation/segmentation between metrics | not described | Unexplained — flagged, lowers confidence |
| C7 | pyannote best DER on VoxConverse (9.0, Picovoice) | Falcon best JER (19.9 vs 27.4) | JER weights minor speakers equally | Picovoice repo | Explained (metric choice) |
| C8 | Deepgram nova-3 batch DER 17.4 (AssemblyAI) / macro 56 % (OpenBench) | Deepgram docs: v2 batch diarizer is "latest" | OpenBench used deprecated `diarize=true` → v1 and enabled language detection (Chinese failure); AssemblyAI's Deepgram configuration is not disclosed | OpenBench config; Deepgram docs | Explained — Deepgram v2 untested |
| C9 | OpenBench DER table header "Sortformer v2" | other OpenBench tables "Sortformer v2.1 (384_94MB)" | header typo | same run date | Probably typo; treated as v2.1 |
| C10 | LS-EEND max 8 speakers (paper) | up to 10 (FluidAudio README) | FluidAudio's configuration of the converted model vs the paper's trained/evaluated maximum (WS10 verifier read the conversion card as max_speakers 10, output capacity 12 — not re-checked) | not documented upstream | Partly explained; both recorded |
| C11 | VibeVoice-ASR MLC-SLM DER 0.16–7.98, avg 3.42 (own report) | MLC-SLM 2 organiser baseline built on fine-tuned VibeVoice-ASR: dev tcpMER 79.15 | different challenge edition/data, different metric (tcpMER), baseline config; possible train/test overlap in self-report | not resolvable from text | Unexplained — both kept; self-report treated cautiously |
| C12 | NOTSOFAR winner lowest tcpWER | winner's dev DER worst of top-4 (14.19 vs 7.9–10.4) | ASR/separation gains dominate; DERs self-reported, not comparable | organiser summary | Explained (DER ≠ tcpWER) |
| C13 | FluidAudio Sortformer CoreML repo licence tag cc-by-4.0 | v2.1 base model is NVIDIA Open Model Licence | the repo bundles both v2 (CC-BY-4.0) and v2.1 (NVIDIA OML) variants under one tag (base_model metadata v2.1) | HF API tree + v2 card (S-WS05-055/093) | Explained: the tag is right for the v2 files only; each file's base licence governs |
| C14 | FluidAudio Benchmarks.md: "Both offline and online versions use the community-1 model" | FluidAudio README: "Pyannote 3.1 pipeline (segmentation + WeSpeaker embeddings) for online/streaming diarization" | documentation drift between two vendor pages | S-WS05-031/032 | Unexplained; streaming rows stay keyed to community-1 with the caveat |
| C15 | MOSS card (0.9B): "won first place in the 2nd MLC-SLM Challenge" | organiser paper: the winning MOSS system is Whisper-large-v3 + acoustic adaptor + Qwen3-8B; the released config is Qwen3-0.6B-sized with a whisper-medium-sized encoder (908.5M params) | the card reports the team/family result | S-WS05-011/067/093 | Explained: the Tier-A row is re-keyed to the team system, not the 0.9B checkpoint |
| C16 | AssemblyAI benchmarks Figure 1: "AssemblyAI DER 16.7" as its real-time result | same page: "no published result" for STT-3.7-Realtime / -Agent; Table 19: 16.68 is Universal-3.6 Pro Realtime | the figure uses the previous-generation model | S-WS05-028 | Explained: attributed to Universal-3.6 Pro Realtime |
| C17 | MOSS card: Gemini 2.5 Pro AISHELL-4 42.70 CER / 53.42 cpCER | VibeVoice report: 22.42 WER / 31.59 cpWER for the same system and set (other card comparators are digit-identical to that report) | a separate MOSS-team run or configuration (not described) | S-WS05-011/014 | Unexplained; both kept |

## 6. Evidence gaps and open questions

- **No fully independent multi-vendor cloud diarization benchmark exists** in what WS05 could reach: AssemblyAI (vendor), OpenBench (competitor;
  only AWS/Deepgram/pyannoteAI), Picovoice (vendor, old), Indic DiarBench (Sarvam co-authored). Cloud rankings are therefore provisional.
- pyannoteAI precision-3 per-dataset DER is published only by the vendor (docs table, scoring conditions not stated); the pyannote.ai benchmark
  page's cloud-vendor charts remain non-extractable; live-1 has one vendor figure (DIHARD III 19.8 %) and a vendor-stated latency (sub-300 ms),
  with no independent evaluation and no GA/beta label.
- Nemotron 3 evidence is NVIDIA- and Argmax-run; no academic replication yet (released 2026-09-23).
- VibeVoice-ASR/MOSS: developer-run; possible overlap between training data and AMI/AISHELL-4/AliMeeting/MLC-SLM not ruled out. The
  VibeVoice-ASR-Streaming technical report (arXiv 2609.02812) has not been extracted.
- Unbenchmarked current versions: Soniox v6 (all Soniox evidence is the deprecated v5), ElevenLabs Scribe v3, AssemblyAI STT-3.7-Realtime and
  Deepgram's v2 batch diarizer.
- CHiME-8 per-team DER/tcpWER tables are dynamically rendered and could not be extracted (S-WS05-057).
- Not covered (search unavailable): Rev.ai API diarization, iFlytek/Tencent/Baidu/Alibaba Cloud/Yandex/Naver diarization, Microsoft multichannel
  conversation transcription status, Picovoice Falcon licence/pricing detail (platforms now verified), NeMo code licence re-read. Whether
  ElevenLabs' speaker library uses voiceprints is undocumented (WS09).
- No published evidence for: speaker-switching accuracy, phone-loudspeaker (acoustic-capture) diarization, code-switching diarization, >2-hour
  recordings, on-phone energy/RAM for Nemotron 3 / LS-EEND.

## 7. Self-verification checklist (spec §11 / §18)

| Criterion | Status | Why |
|---|---|---|
| Cloud model qualifies only if identity + availability verified | PARTIAL | Diarization capabilities verified on official doc pages. WS10: Soniox v5 deprecation (removed 2026-12-15) corrected and a v6 record added; `scribe_v3`, `solaria-1`, `muse-voice-transcribe-1.0` and Speechmatics `model` values verified; realtime model strings / endpoints for Scribe v3 Live, Mistral realtime and Azure real-time not re-verified; pricing deferred to WS01x except pyannoteAI and Meta |
| Local model qualifies only with downloadable weights + offline path | PASS | Weights URLs and offline paths from model cards/READMEs; Picovoice AccessKey dependency flagged |
| Performance ranking only with comparable evidence | PASS | Ranks built inside comparison groups G1–G4; provisional groups listed separately; shortfall stated |
| Native diarization only if official docs or reproducible evidence | PASS | Every `native_diarization: yes` cites an official doc or model card |
| Numerical claims traceable to source and conditions | PASS | 907 CSV rows each with dataset/subset/condition/evaluator/date/tier/source; protocol unknowns stated |
| Commercial redistribution only after licence verified | PARTIAL | WS10 read the Rev Non-Production licence, the Argmax SpeakerKit Pro notice, LS-EEND MIT, the Gemma 4 (Apache-2.0), NVIDIA OML and OpenMDW-1.1 texts (orientation only); Llama 3 terms and dataset terms (LDC, AMI) not read — WS09 |
| Tier classification applied; vendor benchmarks = C | PASS | AssemblyAI/Picovoice/pyannoteAI tables = C; competitor-run OpenBench = B/C split; a benchmark co-author's own rows = C (Sarvam) |
| Contradictions preserved with root cause | PASS | 17 entries in §5 |
| No claim of running benchmarks/installing models | PASS | Report states published evidence only |
| Calculations correct | PASS | Only copied values; derived figures (e.g. ~116× from 31 s/h) labelled. WS10 recomputed the OpenBench ratios (2.9–3.3×) and 9-dataset means, the ETH language ratios (2.0–2.7×) and the EUR→USD conversions (ECB 1.0820, 2026-12-11) |

## Audit corrections (WS10, 2026-12-13)

WS10 ran three independent verifier lenses over this workstream. They checked 282 claims, confirmed 204 as stated and raised 66 findings
(2 critical, 17 important, 47 minor). Disposition: **65 APPLIED** (some in a modified form, explained in the log), **1 UNRESOLVED**
(WS05-NUM-09, caveat added), **0 REJECTED**. The per-finding table, evidence URLs and open items are in `workstreams/WS10-audit/WS05.md`.
Record ids were kept stable: superseded models keep their records, with `lifecycle` and `deprecation_notes` set. No benchmark or source id was
renumbered; the new rows are B-WS05-890..907 and the new sources are S-WS05-072..097.

- **Critical: Soniox lifecycle (WS05-ID-001; the fixer re-read docs.soniox.com/stt/models).** `stt-async-v5` and `stt-rt-v5` are deprecated
  and are removed on 2026-12-15, after which requests are auto-routed to v6. The v5 record is now `deprecated`, and a new
  `soniox/stt-async-v6` record (routes `stt-async-v6` and `stt-rt-v6`, released 2026-11-03, unbenchmarked) was added. All Soniox benchmark rows
  are v5 evidence.
- **Critical: MOSS identity (WS05-NUM-01; the fixer re-read the organiser paper, arXiv 2609.27514).** The MLC-SLM 2 Task 1 win (tcpMER 14.93,
  Tier A) was by the team's Whisper-large-v3 + Qwen3-8B system, not by the released 0.9B checkpoint (908.5M parameters). B-WS05-872 was
  re-keyed to `mlc-slm2/moss-transcribe-diarize-system`. §3, §4.4.3, §4.5 and D2 now treat the 0.9B checkpoint as developer-reported only
  (D2 #5, Low), and C15 was added.
- **Identity and records.** New records:
  - `meta/muse-voice-transcribe-1.0`: identity verified on Meta's developer docs; now D2 #3.
  - `assemblyai/universal-3-6-pro`: the model behind AssemblyAI's own real-time benchmark row.
  - `assemblyai/assemblyai-stt-3-7-realtime`: no published diarization result.
  - `elevenlabs/scribe_v2` and `speechmatics/standard`.

  Re-keyed: `elevenlabs/scribe-v3` → `elevenlabs/scribe_v3`, `westlake/ls-eend` → `fluidinference/ls-eend-coreml`, and 80 benchmark rows to
  record ids (WS05-ID-011); each re-keyed row keeps its old id in its notes.
- **Categories.**
  - Multitalker-Parakeet and DiCoW → `dedicated-asr`. Both need an external diarizer, so Multitalker-Parakeet left D2.
  - WhisperX → `alignment`. It is a pipeline with no weights of its own.
  - MOSS and both VibeVoice models → `audio-llm`.
  - The DiarizationLM records are flagged as text post-correctors.
- **Licences and lifecycle.**
  - Sortformer v2: CC-BY-4.0, commercial use yes, GA and superseded (no deprecation notice).
  - pyannote 2.x: MIT, commercial use yes.
  - DiarizationLM-Gemma-4-E4B-v2: Apache-2.0 on an Apache-2.0 base.
  - LS-EEND: MIT upstream, with a dataset-terms caveat.
  - Rev Reverb diarization v1 and v2: Rev Model Non-Production License, so commercial use is **no**. This also restricts the Reverb
    segmentation path in sherpa-onnx.
  - NVIDIA OML and OpenMDW-1.1: their conditions are now listed.
  - Argmax SpeakerKit Pro: proprietary. §4.5 names open alternatives.
- **pyannoteAI.**
  - precision-3: vendor per-dataset DER added (G1, B-WS05-890..901), and the G1 leaders were re-checked.
  - Live-1: limits added (8 speakers, 5 h per stream, vendor-stated sub-300 ms latency, WebSocket via `/v1/live`), plus its vendor DIHARD III
    figure (B-WS05-902..905).
  - community-1: hosted route added.
  - All pyannoteAI routes: retention, residency, training use, rate limits and EUR list prices recorded (converted to USD at the ECB rate of
    1.0820, 2026-12-11).
- **Numbers.**
  - Protocol example: 9.4 % vs 20.3 % (was 10.6 % vs 20.3 %; B-WS05-906/907).
  - OpenBench: precision-3 is best on 5/11 sets outright (was 6/11) and is ≈3× (2.9–3.3×) worse than Nemotron 3 on AMI with forced-alignment
    references. AWS is 37 % vs Deepgram 59 % on the 9 datasets both ran.
  - AssemblyAI table: run dates are now per system. Real-time DER is ≥14.5 % for all 11 systems, and Azure is 4th of 11.
  - FluidAudio: the "SDM" rows are relabelled as the AMI headset mix, with the forgiving scorer stated. LS-EEND collars are now set per source.
  - ETH: 5+ speaker values, a 2.0–2.7× language spread and DiariZen RTFx ≈20. The Sortformer v2 streaming rows are full-length audio.
  - C2: the NOTSOFAR rows use the original references.
  - Tiers and provenance: Sarvam's own rows are now Tier C, and the MOSS and VibeVoice comparator tables carry provenance caveats.
  - Sizes and caps: VibeVoice is 8.67B parameters (≈17.3 GB). The AssemblyAI batch speaker cap was removed and the Mistral cap qualified.
- **Privacy and platform.**
  - §2.1 is hedged as orientation, not legal advice (GDPR Art. 4(14)/9 and BIPA; counsel review via WS09), and now lists ElevenLabs' speaker
    library.
  - Picovoice: AccessKey dependency and supported platforms recorded.
  - ElevenLabs `infer_speaker_names` is described as "free for now".
  - FluidAudio's offline mode is `ModelHub.offlineMode = true`.
  - sherpa-onnx streaming is corrected to `none`, because its stream API runs offline diarization over the stream.
- **Unresolved (WS05-NUM-09).** ETH does not state how its "overall" 11.2 % DER aggregates files. "Pooled" was dropped, and the figure is
  marked *Not Independently Verified* as a pooled value.
