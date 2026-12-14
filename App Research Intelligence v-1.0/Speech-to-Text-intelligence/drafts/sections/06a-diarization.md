# 06a — Speaker Diarization: Leaderboard D (Deliverable 7)

> **Internal decision material.** Leaderboard D uses Artificial Analysis (AA) WDER and cpWER rows. Source: Artificial Analysis (artificialanalysis.ai). Under AA's data terms these rows are for internal research and decisions only. They may not be redistributed as a table, and no product preset or default may rest on them without AA's written consent (`data/scoring/wiring-decisions.md`, S-WS03-040). §4.4 gives the no-AA comparison. Any shareable or user-facing use should start from the no-AA ranking.

## Key findings

- **The target of 10 is met.** 38 diarization-capable systems are ranked: 11 standalone diarizers and 27 ASR services with native diarization. Another 79 are provisional. The no-AA variant still ranks 21. All ranks and scores come from `data/scoring/results.json` and `results-noaa.json`.
- **Nemotron 3 Diarization (NVIDIA) is rank 1 in every weight set and in the no-AA variant**, with a rank range of 1–1. It is open-weight (OpenMDW-1.1, commercial use allowed), runs streaming at 0.32 s or offline, documents overlapping output, and meets 9/9 checklist items. Its confidence is only **Medium**, for three reasons. Its DER evidence comes from NVIDIA's paper and from Argmax's runs of its own SpeakerKit port, with no independent run. Forced-alignment references favour it. And it is capped at 8 speakers.
- **pyannoteAI Precision-2 and Precision-3 have the strongest third-party accuracy evidence.** Precision-2 is best on every speaker-count bin of the independent ETH study [B]. Precision-3 has the lowest DER on 5 of 11 Argmax OpenBench sets [B]. Both are closed and run either in the cloud or on an Enterprise on-premises CUDA GPU. That package makes licence and usage calls, so neither is offline. The commercial-licence item reads "no" under the current terms (a counsel item).
- **Commercially usable, offline, open-weight standalone diarizers number five:** Nemotron 3 Diarization, Streaming Sortformer v2 and v2.1, pyannote community-1, and pyannote 3.1 (legacy). DiariZen v1 and v2 and Sortformer v1 rank well but are **CC-BY-NC-4.0, so not usable commercially**.
- **Native diarization in cloud ASR trails the dedicated systems, and real-time cloud diarization is weak.** The best native systems are AssemblyAI STT-3.7 (rank 9) and Amazon Transcribe (13). In the no-AA variant they are Speechmatics Enhanced (7) and STT-3.7 (8). In AssemblyAI's own real-time table (vendor-run, Tier C), the ranked systems' streaming DER runs from 7.34 % to 59.41 %.
- **Overlap handling is documented, not measured (wiring decision W13).** Only end-to-end or powerset systems document overlapping output: NVIDIA Sortformer and Nemotron, pyannote, DiariZen and pyannoteAI. **None of the 27 ranked native (ASR-bundled) systems documents overlapping speaker output**, so all score 0–2. 22 of them document one speaker per word, segment or turn. No evaluator publishes overlap-region DER for 3 or more catalogued systems. This is a reported shortfall, not a zero.
- **Protocol drives apparent differences, so DER is never pooled.** The same pyannote community-1 output scores 9.4 % or 20.3 % DER depending on the scorer (S-WS05-032). Precision-3 scores 30 % on AMI IHM under forced-alignment references (OpenBench) but 10.7 % in its vendor's table. §5.2 shows each evaluator in its own labelled table.
- **Speaker caps are hard product limits:** Sortformer 4 · Nemotron 3 and Gemini 3.5 Transcribe 8 · Mistral 10 (with speaker references) · Soniox 15 · Amazon 30 · AssemblyAI 10–30 depending on audio length · ElevenLabs 32. Clustering pipelines (pyannote, DiariZen, Precision) have no fixed cap.

## Scope and evidence base

This section covers 117 eligible systems (38 ranked, 79 provisional): records with category `diarization` or `asr+diarization-service`, plus ASR or audio-LLM records with documented native diarization. Retired models are excluded. Evidence comes from seven evaluators:

- Argmax OpenBench [B for cloud APIs, C for Argmax's own SpeakerKit ports];
- ETH Zurich [B, independent];
- the NVIDIA Nemotron 3 Diarization paper [recorded B, developer-authored];
- AssemblyAI's batch and real-time tables [C, vendor harness];
- Picovoice's VoxConverse harness [C, vendor];
- Artificial Analysis [B, internal-use].

Documented capability tables, rechecked by the scoring-tables workflow on 2026-12-14, add `diar-overlap`, `diar-compute` and `integration-diarization`. The narrative follows WS05 as corrected by its WS10 audit, together with WS08, WS09 and the reconciliation logs. This programme ran no diarization benchmark, installation or device test. Every number below is published evidence.

## 1. How to read this board

### 1.1 Native versus standalone diarization, and deployment classes

| Class | What it is | Ranked count | Examples (rank) |
|---|---|---:|---|
| **Standalone diarizer** (`diarization`) | Outputs "who spoke when" segments. Must be paired with any ASR (06b) | 11 | Nemotron 3 Diarization (1), Streaming Sortformer v2 (2), Precision-2/-3 (4, 5), community-1 (8), Falcon (11) |
| **Native, bundled with ASR** (`dedicated-asr`, `audio-llm`, `asr+diarization-service` with official diarization docs) | Speaker labels on the vendor's own words. The diarizer cannot be swapped | 27 | Nemotron 3.5 Transcribe (3, audio-LLM), AssemblyAI STT-3.7 (9), Amazon Transcribe (13), Speechmatics Enhanced (14) |

A system counts as "native diarization" only when official docs or reproducible evidence confirm it (brief §4). The table in §5.1 separates three deployment capabilities, all taken from the `integration-diarization` checklist and the catalogue:

- **cloud**: any `cloud-*` deployment;
- **offline**: `offline_verified` is documented. Inference that still needs an online licence check (Picovoice AccessKey, pyannoteAI on-premises) counts as **not** offline;
- **streaming diarization**: the `streaming_supported` checklist item. This is not the same as streaming transcription (see §1.3).

### 1.2 Metric conventions: DER collars, overlap scoring, cpWER and tcpWER

DER is (false alarm + missed speech + speaker confusion) ÷ reference speech time. Its value depends on the collar, on whether overlapped speech is scored, and on the reference boundary convention (WS05 §2.2). Each evaluator below uses one convention. Numbers from different rows of this table are **never** placed in one ranked column (§5.2).

| Evaluator (source) | Metric(s) | Collar | Overlapped speech | References | Tier | Rows used |
|---|---|---|---|---|---|---|
| Argmax OpenBench (S-WS05-018), run 2026-09-22 (AWS 2025-02-17) | DER, speaker-count accuracy | none | scored | AMI on forced-alignment (FA) references; others original | B (cloud APIs), C (Argmax SpeakerKit ports: Nemotron 3, Sortformer v2.1, community-1) | 11 sets |
| ETH Zurich study (S-WS05-016), 2025-09 | DER by speaker-count bin | 0.25 s | scored (pyannote.metrics) | original; pooled CALLHOME, VoxConverse, AMI and AliMeeting | B (independent) | 4 bins |
| NVIDIA Nemotron 3 Diarization paper (S-WS05-024), 2026-11 | DER; tcpWER (MeetEval, 5 s collar) | 0 (CALLHOME part 2: 0.25 s) | scored | FA for AMI, AliMeeting and NOTSOFAR | recorded B (developer-authored, see Limitations) | 5 sets |
| AssemblyAI batch table (S-WS03-031 = S-WS01A-035), snapshot 2026-11-14 | DER, cpWER | 0.25 s | **not scored** (per WS03) | original | C (vendor ranks its own model) | 6 sets |
| AssemblyAI real-time table (S-WS05-028 = S-WS01A-035), runs 2026-08..10 | DER, cpWER | as the batch table | as the batch table | original | C | 4 sets |
| Picovoice VoxConverse harness (S-WS05-030) | DER | **not stated** | not stated | VoxConverse English test | C (vendor) | 1 set |
| Artificial Analysis (S-WS03-008 = S-WS01C-132) | WDER (share of words with the wrong speaker), AA-variant cpWER | n/a (word-level) | n/a | AA's own set and NOTSOFAR-1 slice | B, **internal-use** | 4 groups |

- **cpWER** concatenates each speaker's words and scores the best speaker permutation, with no timing constraint.
- **tcpWER** adds a time constraint (MeetEval, 5 s collar in the NVIDIA paper). The gap tcpWER − cpWER is a proxy for timestamp quality.
- **WDER** depends on the ASR's word timings, so it measures the pipeline, not the diarizer alone.

### 1.3 Weights, criteria and what is not measured

R1 weights (`01-research-plan.md` §8.2): meeting DER 40 · overlap 15 · streaming 10 · speaker-count/long-form consistency 10 · compute/offline 10 · integration and licence 15. The plan defines **no H0 weight set for Leaderboard D**, so `spearman_H0_vs_R1` is null in `results.json`. Sensitivity therefore uses three stress sets (DER-heavy, streaming-heavy, offline-heavy) and Dirichlet rank ranges (§4.3).

| Criterion | Evidence (`data/scoring/derived/diarization--<criterion>.csv`) | Caveat |
|---|---|---|
| `meeting_der` (required) | `diar-quality-batch` groups. Within each group (one evaluator, dataset and collar), s = 10 × best ÷ value. Groups are weighted by meeting relevance. FA-reference AMI groups and cpWER twins are weighted ×0.5 | The leaderboard's "meeting_der" figure is a normalised sub-score, not a DER |
| `overlap` | `diar-overlap` table, **documented** capability 0–6 (W13, W29) | Measured overlap quality is a shortfall (§5.3) |
| `streaming` | 0.6 × catalogue `streaming_capability` rubric + 0.4 × AssemblyAI real-time DER/cpWER groups | The rubric reads the model's *transcription* streaming flag. Some systems whose diarization is documented only for files still get 6.0 (see §4.3 note) |
| `consistency` | OpenBench speaker-count accuracy and AA's 5–8-speaker WDER | AA-only for 20 of the 28 ranked systems with a value |
| `compute_offline` | `diar-compute` table 0–10 (10 = faster than real time on consumer CPU or NPU with ≤ 1 GB RAM offline; 7 = laptop-CPU real time; 5 = consumer GPU; 3 = server GPU; 1 = cloud only) | Measures compute class only. An air-gap check is in `integration` (W29) |
| `integration` | `integration-diarization` checklist (licence, offline, streaming, speaker limit, overlap docs, telemetry, maintenance, SDK, ungated download) | Cloud licence readings follow W26 and are counsel items |

## 2. Leaderboard D — generated ranking

The block below is generated by `scripts/render_leaderboards.py` from the results files. Its numbers are not retyped here. Rows tagged AA in the evidence column use Artificial Analysis data (internal-use; see the notice at the top).

<!-- include: generated/lb-diarization.md -->

## 3. Per-system rationale, weakness and primary URL

The decisive evidence below gives raw values with their evaluator and tier. Scores and ranks are in §2. "AA" marks Artificial Analysis rows (internal-use). "no-AA" refers to the rank in `results-noaa.json`.

### 3.1 Standalone diarization systems (11 ranked)

| Rank | System | Why it ranks here (evidence, tier) | Main weakness | Primary URL |
|---:|---|---|---|---|
| 1 | Nemotron 3 Diarization (NVIDIA) | OpenBench: AMI IHM/SDM (FA) DER 9 / 11, VoxConverse 8, DIHARD III 13 [C, SpeakerKit port]. NVIDIA paper: NOTSOFAR MHM (FA) 6.77, DIHARD III 12.73 [B dev.]. One model covers 0.32 s streaming to 30.4 s offline. Overlapping output plus downstream tcpWER published (overlap 6). 9/9 checklist. OpenMDW-1.1 | No run by anyone other than NVIDIA or Argmax. FA references favour it (down-weighted ×0.5). 8-speaker cap. Earnings-21 speaker-count 25 % vs best 64 %. CPU or phone speed unmeasured: compute 7 rests on the FluidInference Core ML port | https://huggingface.co/nvidia/Nemotron-3-Diarization |
| 2 | Streaming Sortformer 4spk v2 (NVIDIA) | ETH: DER 10.4 / 14.1 / 13.2 for 2 / 3 / 4 speakers [B]. Native streaming. CC-BY-4.0. Multitalker Parakeet card documents overlapped-speech transcription on it (overlap 6) | 4-speaker cap: ETH 5+ bin 22.7. Superseded by v2.1 and Nemotron 3 (no deprecation notice). No speaker-count evidence (coverage 90 %). It outranks its successor only because the two share no evaluator (§4.3) | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2 |
| 4 | pyannoteAI Precision-2 | Best on every ETH bin: 9.9 / 9.1 / 10.1 / 6.6 for 2 / 3 / 4 / 5+ speakers [B]. Vendor publishes crosstalk-region components (overlap 6). ETH's 11.2 % "overall" DER has an unstated aggregation (WS05-NUM-09, Not Independently Verified as pooled) | Closed. Cloud, or Enterprise on-premises CUDA GPU only, with licence and usage calls (not offline). `licence_commercial_clear` = no under the terms reading (S-WS09-426). 4/10 checklist. pyannoteAI says it will be deprecated once Precision-3 becomes the default | https://docs.pyannote.ai/models |
| 5 | pyannoteAI Precision-3 | OpenBench [B]: lowest DER on 5/11 sets outright (WS05), e.g. AISHELL-4 10, AliMeeting 11, Earnings-21 10, AVA-AVD 34. AMI IHM speaker-count 100 %. Tunable crosstalk detection with vendor overlap-region components (overlap 6) | AMI (FA) DER 30 / 32, against 10.7 % on AMI IHM in the vendor's own table: a reference-convention effect. Ego4D speaker-count 32 %. Not offline. Enterprise CUDA 13 GPU. Opt-in, with Precision-2 still the API default | https://docs.pyannote.ai/api-reference/diarize |
| 6 | Streaming Sortformer 4spk v2.1 (NVIDIA) | Native streaming at 1.04 s or 30.4 s latency. NVIDIA Open Model License (commercial). OpenBench and NVIDIA-paper evidence. Overlap 6. Moves to rank 3 under the streaming- and offline-heavy sets | 4-speaker cap shows in speaker counts: Earnings-21 2 %, AVA-AVD 4 %, Ego4D 16 %. Its AISHELL-4 0 % (B-WS05-526) is skipped by the scorer (§4.3). NOTSOFAR MHM (FA) DER 21.77 vs 6.77 for Nemotron 3. The card points users to Nemotron 3. The Core ML port's licence is in conflict (§6) | https://huggingface.co/nvidia/diar_streaming_sortformer_4spk-v2.1 |
| 7 | DiariZen Large-s80 v1 (BUT) | ETH: 11.4 / 10.3 / 12.7 / 7.1 [B], second only to Precision-2 at 5+ speakers. Powerset EEND with overlapping output (overlap 4). No telemetry; ungated | **CC-BY-NC-4.0: not for commercial use.** Research lifecycle. CPU is slower than real time (EEND RTF 2.36 on a Xeon E5-2640 v4). No streaming | https://github.com/BUTSpeechFIT/DiariZen |
| 8 | pyannote speaker-diarization community-1 | OpenBench [C, SpeakerKit port]: Earnings-21 10 (best), AISHELL-4 12, VoxConverse 11. Laptop real time without a GPU via FluidAudio (compute 7). CC-BY-4.0 weights, MIT code. 8/10 checklist. Separate exclusive (non-overlapping) output | AMI (FA) DER 36 / 38. CALLHOME speaker-count 42 %. Gated download (Hugging Face token plus marketing-email consent). pyannote.audio 4.x telemetry is on by default, though a switch removes it. Offline only | https://huggingface.co/pyannote/speaker-diarization-community-1 |
| 10 | Sortformer 4spk v1 offline (NVIDIA) | ETH 2-speaker DER 11.5 [B]. Paper documents multi-talker ASR built on it (overlap 6, research system) | **CC-BY-NC-4.0.** Research lifecycle. Limit of about 12 min per file on a 48 GB GPU, so meetings need chunking. ETH 4-speaker DER 21.3 | https://huggingface.co/nvidia/diar_sortformer_4spk-v1 |
| 11 | Picovoice Falcon | On-device on phone, desktop and browser. Vendor run: about 42× faster than real time per worker on a Ryzen 7 5700X, peak 0.1 GB (compute 10). VoxConverse DER 10.3 [C, vendor] | One vendor-run DER only, with collar unstated. One speaker per segment (overlap 0). Online AccessKey check, so not air-gapped. Licence "restricted". 2/9 checklist. Pricing page returned no content (not re-verified). Ranges from 7 to 18 | https://picovoice.ai/docs/falcon/ |
| 12 | DiariZen Large-s80 v2 (BUT) | NVIDIA paper (third-party run of DiariZen, checkpoint not stated): DIHARD III 14.5, NOTSOFAR MHM (FA) 14.2 [B]. Up to 4 overlapping speakers per window (overlap 4) | **CC-BY-NC-4.0.** Research. Needs a GPU for faster than real time | https://huggingface.co/BUT-FIT/diarizen-wavlm-large-s80-md-v2 |
| 15 | pyannote speaker-diarization 3.1 (legacy) | ETH 19.9 / 19.8 / 17.1 / 10.6 [B]; Picovoice VoxConverse 9.0 [C]. MIT. Runs on CPU (borderline compute 7, peak RAM 1.5 GB). No telemetry on 3.x | Superseded by community-1 and labelled legacy. ETH DER roughly double Precision-2's at 2–3 speakers. Gated download. `active_maintenance` = no | https://huggingface.co/pyannote/speaker-diarization-3.1 |

### 3.2 Native diarization bundled with ASR (27 ranked)

| Rank | System | Why it ranks here (evidence, tier) | Main weakness | Primary URL |
|---:|---|---|---|---|
| 3 | NVIDIA Nemotron 3.5 Transcribe 30B-A4B (audio-LLM, open-weight) | Speaker-tagged transcription through the integrated Nemotron 3 speaker encoder. Best AA WDER on both groups (NOTSOFAR-1 16.738, proprietary 2.182) and on the 5–8-speaker slice (6.099) [B, **AA**]. OpenMDW-1.1 | **Provisional without AA**: no non-AA diarization evidence. Overlap only named as a limitation (2). No streaming. Needs a consumer or server GPU (compute 5) | https://huggingface.co/nvidia/NVIDIA-Nemotron-3.5-Transcribe-30B-A4B |
| 9 | AssemblyAI STT-3.7 (pre-recorded) | AssemblyAI batch table [C]: lowest NOTSOFAR DER (5.0) and DiPCo DER (11.4) in that table, CALLHOME 13.2. AA cpWER 7.974 [AA]. Cap of 30 speakers for audio of 10 min or more. No-AA rank 8 | Vendor's own harness ranks it first. One speaker per word, with overlap named as a limitation (2). Cloud only (US/EU). No streaming diarization on this id | https://www.assemblyai.com/docs/getting-started/models |
| 13 | Amazon Transcribe | Broadest native evidence: OpenBench, 9 sets [B]; AssemblyAI batch and real-time tables [C]; Picovoice [C]. Batch and streaming speaker labels, up to 30 speakers. 7/8 checklist | OpenBench DER 42 on AliMeeting and 36 on DIHARD III. Real-time DER 23.79–32.09 (AssemblyAI table). One label per word (overlap 2). Cloud only | https://docs.aws.amazon.com/transcribe/latest/dg/diarization.html |
| 14 | Speechmatics Enhanced | Lowest AMI DER in the AssemblyAI batch table (16.9) [C]. Real-time CALLHOME DER 14.58 [C]. On-premises container. No speaker cap by default. Optional speaker identification. **No-AA rank 7** | NOTSOFAR batch DER 22.4, AA NOTSOFAR WDER 42.806 [AA]. One speaker per word (overlap 0); channel diarization is not overlap handling. No `diar-compute` row (gap) | https://docs.speechmatics.com/speech-to-text/batch/batch-diarization.md |
| 16 | AssemblyAI Universal-3.5 Pro | AssemblyAI batch table: NOTSOFAR 5.3, VoxConverse 10.2 [C] | **Deprecated 2026-11-17** (retirement date to be announced; traffic routes to STT-3.7). Not for new integration | https://www.assemblyai.com/docs/getting-started/models |
| 17 | Gladia Solaria-1 | AssemblyAI batch table: VoxConverse 10.5, CALLHOME 15.4 [C]. Enterprise on-premises on NVIDIA GPUs (compute 3) | One speaker per utterance (overlap 0). Live diarization is priced, but no live parameter is documented (contradiction preserved). Its streaming score credits streaming ASR (§4.3) | https://docs.gladia.io/chapters/audio-intelligence/speaker-diarization.md |
| 18 | Meta Muse Voice Transcribe 1.0 | Best in the AssemblyAI real-time table on most sets: NOTSOFAR DER 7.34, DiPCo 14.81, CALLHOME cpWER 12.54 [C]. Streaming diarization mode | **Provisional without AA** (batch DER evidence is AA only). Attribution per turn, not per word (overlap 0). The model page dev.meta.ai/models/muse-voice-transcribe was blocked (HTTP 503) during verification, so GA status is inferred and not re-verified | https://dev.meta.ai/docs/speech-to-text |
| 19 | Zoom Scribe en-pro | AA cpWER 7.568 [AA]. Diarization in Fast, Batch and Live modes | Provisional without AA. One label per segment (overlap 0). Zoom advises fewer than 20 speakers. `licence_commercial_clear` = no | https://developers.zoom.us/docs/ai-services/scribe.md |
| 20 | AssemblyAI Universal-2 | AA rows only [AA] | Provisional without AA. Overlap 2. Cloud only | https://www.assemblyai.com/docs/getting-started/models |
| 21 | ElevenLabs Scribe v2 | AssemblyAI batch table: lowest CALLHOME DER (11.6) and MSDWild DER (10.6) in that table [C]. Up to 32 speakers | AA 5–8-speaker WDER 19.633 [AA]. Overlap 0. Succeeded by v3 but still available. `licence_commercial_clear` = no | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 22 | Rev Reverb (Rev.ai machine) | AA rows only. CPU on-premises container (compute 6; not offline) | AA NOTSOFAR WDER 42.999. One speaker per monologue (overlap 0). Provisional without AA. Rev's open Reverb diarization weights are non-production licensed. Rev's `fusion` transcriber was deprecated 2026-08-20 (separate from this record) | https://docs.rev.ai/api/asynchronous/ |
| 23 | Microsoft MAI-Transcribe-2 | Lowest AA cpWER (7.397) [AA] | Provisional without AA. Lifecycle unknown. One speaker per segment (overlap 0). Available only through Azure fast transcription | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 24 | Mistral Voxtral Small Transcribe 3 | AA proprietary WDER 6.083 [AA] | **Public Preview:** no zero data retention, and preview data may be used for training. Docs: "Overlapping speech … is not supported in this version" (overlap 0). 10-speaker limit with references. Provisional without AA | https://docs.mistral.ai/llms/models/voxtral-small-transcribe-3-0/llms.txt |
| 25 | Speechmatics Melia 1 | AA rows only | Diarization on SaaS only, not on-premises. AA NOTSOFAR WDER 48.348. Lifecycle unknown | https://docs.speechmatics.com/speech-to-text/models.md |
| 26 | Microsoft MAI-Transcribe-2.5 | AA rows only | No release date or lifecycle published. Overlap 0. Provisional without AA | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 27 | ElevenLabs Scribe v3 | Current ElevenLabs batch flagship, up to 32 speakers. AA rows only | No published non-AA diarization result (WS05 open item 4). Overlap 0. Provisional without AA. The generated board links the wrong page for this row (§4.3) | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 28 | Alibaba Fun-ASR | AA rows only. Diarization on the async file API (mono; ≤ 2 h recommended) | `licence_commercial_clear` = no (affiliate-wide competing-product clause, W26). Provisional without AA | https://www.alibabacloud.com/help/en/model-studio/non-realtime-speech-recognition-user-guide |
| 29 | Smallest Pulse | Per-word speaker with confidence. AssemblyAI real-time table [C] | Real-time AMI DER 59.41. Streaming diarization is Enterprise-only. Provisional without AA | https://docs.smallest.ai/models/speech-to-text/features/diarization |
| 30 | Gladia Solaria-3 | AA rows only. Same diarization add-on as Solaria-1 | The vendor reports live DER for Solaria-3 although the docs say live is Solaria-1 only (contradiction). Overlap 0 | https://docs.gladia.io/chapters/introduction/models.md |
| 31 | Mistral Voxtral Mini Transcribe 3 | AA rows only | Public Preview (no zero data retention; training use possible). Overlap not supported. Provisional without AA | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-3-0/llms.txt |
| 32 | Mistral Voxtral Mini Transcribe 2 (`voxtral-mini-2602`) | AssemblyAI batch table [C], so it stays ranked without AA (no-AA 18) | **Deprecated 2026-10-31, retires 2027-04-30**; replaced by Voxtral Mini Transcribe 3. Not for new integration | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-26-02/llms.txt |
| 33 | Google Cloud STT `latest_long` (V1) | Picovoice VoxConverse DER 24.0 [C] | One vendor-run number only. V1 diarization is a Preview feature, en-US only, with default min/max speakers of 2/6 | https://docs.cloud.google.com/speech-to-text/docs/v1/multiple-voices |
| 34 | Google Gemini 3.5 Transcribe | AA rows only. Up to 8 speakers | 3+ speaker attribution is experimental. 30 min cap. AA NOTSOFAR WDER 42.82. Google names `gemini-transcribe-1` as the replacement. Provisional without AA | https://aistudio.google.com/docs/models/gemini-3.5-transcribe |
| 35 | OpenAI GPT-4o Transcribe Diarize | AA rows only | **Deprecated. OpenAI API shutdown 2027-02-26.** The named replacements return no speaker labels. Not for new integration | https://developers.openai.com/api/docs/guides/speech-to-text |
| 36 | Soniox stt-async-v5 | AssemblyAI batch table [C] (no-AA 19) | **Deprecated; removed 2026-12-15**, after which requests auto-route to v6. Every Soniox diarization row measures v5. Not for new integration | https://docs.soniox.com/stt/concepts/speaker-diarization |
| 37 | Soniox stt-async-v6 | AA rows only. Up to 15 speakers | No non-AA diarization result. `licence_commercial_clear` = no (W26). Provisional without AA | https://docs.soniox.com/stt/models |
| 38 | Google Cloud STT V1, model unset | Picovoice VoxConverse DER 50.2 [C] | Legacy `default` model. Preview diarization, en-US only | https://docs.cloud.google.com/speech-to-text/docs/release-notes |

## 4. Shortfall, provisional list, sensitivity and the no-AA comparison

### 4.1 Count against the target of 10

| Variant | Ranked | Standalone | Native | Target (spec §13: 10) |
|---|---:|---:|---:|---|
| R1 with AA (`results.json`) | 38 | 11 | 27 | met |
| No-AA (`results-noaa.json`) | 21 | 11 | 10 | met |

The target is met in both variants, but the depth is uneven:

- Only **5** ranked standalone systems are open-weight with clear commercial use **and** a documented offline route: Nemotron 3 Diarization, Sortformer v2, Sortformer v2.1, community-1 and pyannote 3.1.
- Only **3** ranked open-weight systems document streaming diarization on the user's own hardware: Nemotron 3 Diarization, Sortformer v2 and Sortformer v2.1. Speechmatics Enhanced documents it in a proprietary on-premises container.
- Nobody publishes an independent, non-vendor accuracy run for Nemotron 3, Sortformer v2.1 or community-1 on the same harness as the top closed systems.

### 4.2 Provisional systems

79 systems are provisional (full list in `data/scoring/results.md`). 76 have no evidence for the required criterion (meeting DER), which is reported as a gap, not a zero. Three are `leaderboard-only` identities: `bytedance/doubao`, `mlc-slm2/cake-vpbank` and `mlc-slm2/moss-transcribe-diarize-system`. These groups matter for the product:

| Group | Systems (provisional score/coverage in §2) | Why provisional | What would move them |
|---|---|---|---|
| Local streaming diarizers | LS-EEND Core ML (`fluidinference/ls-eend-coreml`), Diart, pyannoteAI Live-1 (8 speakers, 5 h per stream), sherpa-onnx speaker diarization, Senko | No DER in any scoring group. Their published DER uses other scorers or data (e.g. FluidAudio's forgiving scorer) | A same-protocol meeting DER run (07c protocol) |
| Joint ASR+diarization models | VibeVoice-ASR and VibeVoice-ASR-Streaming-7B, MOSS-Transcribe-Diarize 0.9B, WhisperX | No DER group. VibeVoice-ASR-Streaming report (S-WS05-092) not extracted. The MOSS challenge win belongs to a different system (WS05-NUM-01) | Extraction or a reproducible run |
| Current cloud versions without a diarization result | Universal-3.6 Pro, AssemblyAI STT-3.7 Realtime, Speechmatics Standard, Azure standard STT, IBM Watson, Scribe v3 Live, Voxtral Mini Transcribe Realtime 3, Soniox stt-rt-v6 | No published batch DER in a ranked group | A vendor table or independent run |
| Meeting-challenge systems | NOTSOFAR-1 baseline and team systems, CHiME-8 NeMo DASR baseline, ESPnet SpeechLM diarization | Evidence uses tcpWER or tcORC-WER or is not released | Not product candidates; method references |

WhisperX is catalogued as `asr+diarization-service` with `weights_available: true`, after the WS12 decision that reconciled WS05's `alignment` label (identity summary §5). It is a pipeline that wraps a pyannote diarizer, not a model of its own.

### 4.3 Sensitivity

- **Spearman ρ(H0, R1):** not applicable. Leaderboard D has no H0 weight set (§1.3).
- **Stable at the top.** Nemotron 3 Diarization is rank 1 under every stress set, with a Dirichlet rank range of 1–1. Ranks 2–6 (Sortformer v2, Nemotron 3.5 Transcribe, Precision-2, Precision-3, Sortformer v2.1) swap places within ranges of 2–7.
- **Moves of 3 or more places** (from the generated block):
  - Sortformer v2.1 rises 6→3 under both the streaming-heavy and offline-heavy sets.
  - Picovoice Falcon rises 11→7 offline-heavy and falls 11→15 streaming-heavy, with the widest range (7–18).
  - Speechmatics Enhanced rises 14→7 streaming-heavy, as does Meta Muse 18→10.
  - AssemblyAI STT-3.7 falls 9→14 offline-heavy.
- **Wide rank ranges (p95 − p5 ≥ 5)** cover 20 systems. Half are the AA-only cloud services in ranks 22–31, whose scores rest on 3–4 AA groups and differ by only a few tenths.

The following artefacts of the scoring are reported, not corrected:

| Observation | Effect | Evidence |
|---|---|---|
| The `streaming` criterion's rubric part reads the model's transcription streaming flag, not documented streaming diarization | Systems documented as file-only for diarization still get 6.0: Gemini 3.5 Transcribe ("file processing only"), Gladia Solaria-1 (no live diarization parameter), Fun-ASR (not documented for realtime), Rev (streaming offers only speaker-switch events) | `derived/diarization--streaming.csv` vs the `streaming_supported` checklist (§5.1) |
| Superseded Sortformer v2 (rank 2) outranks its successor v2.1 (rank 6) | The two share no evaluator. v2's DER comes only from ETH (0.25 s collar, original references); v2.1's comes from OpenBench and the NVIDIA paper (no collar, FA references). v2 has no consistency evidence | `derived/diarization--meeting_der.csv` |
| Sortformer v2.1's AISHELL-4 speaker-count result of 0 % (B-WS05-526) is skipped because the scorer ignores non-positive values | v2.1's consistency score leaves out its worst set | group rationale in `groups/diar.json` |
| Primary-source links in the generated block | The Scribe v3 row links the MOSS-Transcribe-Diarize card, Precision-2 links the community-1 card, Sortformer v2 links the v2.1 card, and Falcon links the benchmark repo. §3 gives the correct primary page for each | `drafts/generated/lb-diarization.md` |
| Speechmatics Enhanced has an on-premises container but no `diar-compute` row | Coverage 90 %. In the no-AA variant it drops out of the offline-heavy stress set (coverage falls below 70 %) | `results-noaa.json` alt ranks |

### 4.4 No-AA comparison

None of the standalone systems uses AA rows. Removing the AA groups, as AA's data terms require, moves each of them by at most one place, only as AA-dependent cloud systems drop out or move up. The native cloud services split into two sets:

| Effect | Systems |
|---|---|
| Move up 3 or more places (non-AA batch evidence from the AssemblyAI table, OpenBench or Picovoice) | Speechmatics Enhanced 14→7, Universal-3.5 Pro 16→10 (deprecated), Scribe v2 21→17, Voxtral Mini 2602 32→18 (deprecated), Google `latest_long` 33→20, Soniox v5 36→19 (deprecated), Google V1 38→21 |
| Become provisional (AA was their only DER evidence) | Nemotron 3.5 Transcribe (3), Meta Muse (18), Zoom Scribe en-pro (19), Universal-2 (20), Rev Reverb (22), MAI-Transcribe-2 and 2.5 (23, 26), Voxtral Small and Mini Transcribe 3 (24, 31), Melia 1 (25), Scribe v3 (27), Fun-ASR (28), Pulse (29), Solaria-3 (30), Gemini 3.5 Transcribe (34), GPT-4o Transcribe Diarize (35), Soniox v6 (37) |

**Consequence for presets:** a shareable or user-facing diarization ranking can only use the no-AA list. That list ranks 21 systems, but three of the 10 native services it ranks are deprecated: Universal-3.5 Pro, Voxtral Mini 2602 and Soniox v5. Three AA-only systems are current flagships with no non-AA diarization number at all: Scribe v3, Soniox v6 and Nemotron 3.5 Transcribe. Measuring these with the 07c protocol is the cheapest way to close the gap.

## 5. Capability comparison: cloud, offline and streaming

### 5.1 Capability matrix of ranked systems

The table is generated from the catalogue, the `integration-diarization` checklist and the results file. Overlap and compute are the board's sub-scores (0–6 and 0–10). "—" under max speakers means the catalogue has no number: either no cap is documented or the system has no fixed cap (see §5.4).

| Rank | System | Type | Cloud | Offline (documented) | Streaming diarization | Max speakers (catalogue) | Overlap 0–6 | Compute 0–10 | Weights licence / commercial | Default telemetry | Lifecycle |
|---:|---|---|---|---|---|---|---:|---:|---|---|---|
| 1 | Nemotron 3 Diarization | standalone | no | yes | yes | 8 | 6 | 7 | OpenMDW License Agreement v1.1 / yes | none by default | GA |
| 2 | Streaming Sortformer v2 | standalone | no | yes | yes | 4 | 6 | 7 | CC-BY-4.0 / yes | none by default | GA |
| 3 | Nemotron 3.5 Transcribe 30B-A4B | native (audio-llm) | yes | yes | no | — | 2 | 5 | OpenMDW-1.1 (model card) / yes | none by default | GA |
| 4 | pyannoteAI Precision-2 | standalone | yes | no | no | — | 6 | 4 | proprietary / yes | yes (licence/usage calls) | GA |
| 5 | pyannoteAI Precision-3 | standalone | yes | no | no | — | 6 | 4 | proprietary / yes | yes (licence/usage calls) | GA |
| 6 | Streaming Sortformer v2.1 | standalone | no | yes | yes | 4 | 6 | 7 | NVIDIA Open Model License / yes | none by default | GA |
| 7 | DiariZen Large-s80 v1 | standalone | no | yes | no | — | 4 | 5 | CC-BY-NC-4.0 / no | none by default | research |
| 8 | pyannote community-1 | standalone | yes | yes | no | — | 4 | 7 | CC-BY-4.0 / yes | none by default | GA |
| 9 | AssemblyAI STT-3.7 | native (dedicated-asr) | yes | no | no | 30 | 2 | 1 | proprietary / yes | n/a (cloud) | GA |
| 10 | Sortformer v1 (offline) | standalone | no | yes | no | 4 | 6 | 5 | CC-BY-NC-4.0 / no | none by default | research |
| 11 | Picovoice Falcon | standalone | no | no | no | — | 0 | 10 | proprietary / restricted | yes (licence/usage calls) | GA |
| 12 | DiariZen Large-s80 v2 | standalone | no | yes | no | — | 4 | 5 | CC-BY-NC-4.0 / no | none by default | research |
| 13 | Amazon Transcribe | native (dedicated-asr) | yes | no | yes | 30 | 2 | 1 | proprietary / yes | n/a (cloud) | GA |
| 14 | Speechmatics Enhanced | native (dedicated-asr) | yes | yes | yes | — | 0 | no row | proprietary / yes | none by default | GA |
| 15 | pyannote 3.1 (legacy) | standalone | no | yes | no | — | 4 | 7 | MIT / yes | none by default | GA |
| 16 | AssemblyAI Universal-3.5 Pro | native (dedicated-asr) | yes | no | no | — | 2 | 1 | proprietary / yes | n/a (cloud) | deprecated |
| 17 | Gladia Solaria-1 | native (dedicated-asr) | yes | yes | no | — | 0 | 3 | proprietary / yes | none by default | GA |
| 18 | Meta Muse Voice Transcribe 1.0 | native (dedicated-asr) | yes | no | yes | — | 0 | 1 | proprietary / yes | n/a (cloud) | GA |
| 19 | Zoom Scribe en-pro | native (dedicated-asr) | yes | no | yes | — | 0 | 1 | proprietary / yes | n/a (cloud) | GA |
| 20 | AssemblyAI Universal-2 | native (dedicated-asr) | yes | no | no | 30 | 2 | 1 | proprietary / yes | n/a (cloud) | GA |
| 21 | ElevenLabs Scribe v2 | native (dedicated-asr) | yes | unknown | no | 32 | 0 | 1 | proprietary / yes | unknown | GA |
| 22 | Rev Reverb | native (dedicated-asr) | yes | no | no | — | 0 | 6 | proprietary / yes | n/a (cloud) | GA |
| 23 | MAI-Transcribe-2 | native (dedicated-asr) | yes | no | no | — | 0 | 1 | proprietary / yes | n/a (cloud) | unknown |
| 24 | Voxtral Small Transcribe 3 | native (dedicated-asr) | yes | no | no | 10 | 0 | 1 | proprietary / restricted | n/a (cloud) | preview |
| 25 | Speechmatics Melia 1 | native (dedicated-asr) | yes | no | yes | — | 0 | 1 | proprietary / yes | n/a (cloud) | unknown |
| 26 | MAI-Transcribe-2.5 | native (dedicated-asr) | yes | no | no | — | 0 | 1 | proprietary / yes | n/a (cloud) | unknown |
| 27 | ElevenLabs Scribe v3 | native (dedicated-asr) | yes | no | no | 32 | 0 | 1 | proprietary / yes | n/a (cloud) | GA |
| 28 | Alibaba Fun-ASR | native (dedicated-asr) | yes | no | no | — | 0 | 1 | proprietary / yes | n/a (cloud) | GA |
| 29 | Smallest Pulse | native (dedicated-asr) | yes | no | yes | — | 0 | 1 | proprietary / yes | n/a (cloud) | GA |
| 30 | Gladia Solaria-3 | native (dedicated-asr) | yes | yes | no | — | 0 | 3 | proprietary / yes | none by default | GA |
| 31 | Voxtral Mini Transcribe 3 | native (dedicated-asr) | yes | no | no | 10 | 0 | 1 | proprietary / restricted | n/a (cloud) | preview |
| 32 | Voxtral Mini Transcribe 2 (2602) | native (dedicated-asr) | yes | no | no | — | 0 | 1 | proprietary / yes | n/a (cloud) | deprecated |
| 33 | Google STT latest_long | native (dedicated-asr) | yes | no | yes | — | 0 | 1 | proprietary / yes | n/a (cloud) | GA |
| 34 | Gemini 3.5 Transcribe | native (dedicated-asr) | yes | no | no | 8 | 0 | 1 | proprietary / yes | n/a (cloud) | GA |
| 35 | GPT-4o Transcribe Diarize | native (asr+diarization-service) | yes | no | no | — | 0 | 1 | proprietary / yes | n/a (cloud) | deprecated |
| 36 | Soniox stt-async-v5 | native (dedicated-asr) | yes | no | no | 15 | 0 | 1 | proprietary / unknown | n/a (cloud) | deprecated |
| 37 | Soniox stt-async-v6 | native (dedicated-asr) | yes | no | no | 15 | 0 | 1 | proprietary / yes | n/a (cloud) | GA |
| 38 | Google STT V1 (model unset) | native (dedicated-asr) | yes | no | yes | — | 0 | 1 | proprietary / yes | n/a (cloud) | GA |

### 5.2 DER, cpWER and speaker-count evidence by evaluator (never pooled)

Each table holds one evaluator under one convention (§1.2), with lower DER better. Values are copied by script from `data/scoring/derived/diarization--*.csv` and keyed to rows in `data/model-benchmarks.csv`. The tier column is the benchmark row's tier. Only ranked systems are shown. AA WDER and cpWER values are not reproduced as a table, because the data terms forbid that; they appear only as single attributed data points in §3 (benchmark ids B-WS03-1549…1698).

**(a) Argmax OpenBench: DER %, no collar, overlap scored, AMI on FA references (×0.5 weight)** [S-WS05-018]

| Rank | System | Tier | AMI IHM (FA) | AMI SDM (FA) | AISHELL-4 | AliMeeting | CALLHOME | DIHARD III | Earnings-21 | VoxConverse | MSDWild | Ego4D | AVA-AVD |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Nemotron 3 Diarization | C | 9 | 11 | 11 | 18 | 15 | 13 | 20 | 8 | 23 | 41 | 45 |
| 5 | pyannoteAI Precision-3 | B | 30 | 32 | 10 | 11 | 15 | 14 | 10 | 9 | 22 | 37 | 34 |
| 6 | Streaming Sortformer 4spk v2.1 | C | 18 | 23 | 32 | 21 | 19 | 21 | 45 | 22 | 33 | 50 | 60 |
| 8 | pyannote speaker-diarization community-1 | C | 36 | 38 | 12 | 23 | 30 | 22 | 10 | 11 | 33 | 48 | 48 |
| 13 | Amazon Transcribe | B | — | — | 22 | 42 | 37 | 36 | 18 | 13 | 40 | 61 | 61 |

*Benchmark rows: 53 (B-WS05-429 … B-WS05-570, `data/model-benchmarks.csv`; per-row group, best value and sub-score in `data/scoring/derived/diarization--*.csv`).*

**(b) ETH Zurich (independent): DER % by number of speakers per file, collar 0.25 s, overlap scored** [S-WS05-016]. The 5+ bin is about 94 % VoxConverse broadcast audio, so it is a stress condition and not evidence for meetings with more than 8 speakers. The study's overall 11.2 % figure is not used (aggregation unstated, WS05-NUM-09).

| Rank | System | Tier | 2 speakers | 3 speakers | 4 speakers | 5+ speakers |
|---:|---|---|---:|---:|---:|---:|
| 2 | Streaming Sortformer 4spk v2 | B | 10.4 | 14.1 | 13.2 | 22.7 |
| 4 | pyannoteAI Precision-2 | B | 9.9 | 9.1 | 10.1 | 6.6 |
| 7 | DiariZen Large-s80 (v1) | B | 11.4 | 10.3 | 12.7 | 7.1 |
| 10 | Sortformer 4spk v1 (offline) | B | 11.5 | 14.7 | 21.3 | 23.9 |
| 15 | pyannote speaker-diarization 3.1 (legacy) | B | 19.9 | 19.8 | 17.1 | 10.6 |

*Benchmark rows: 20 (B-WS05-396 … B-WS05-419, `data/model-benchmarks.csv`; per-row group, best value and sub-score in `data/scoring/derived/diarization--*.csv`).*

**(c) NVIDIA Nemotron 3 Diarization paper: DER %, overlap scored** [S-WS05-024, developer-authored]. FA references favour NVIDIA's FA-trained models (WS05 C3, S-WS05-025).

| Rank | System | Tier | AMI MHM (FA, c=0) | AliMeeting near (FA, c=0) | NOTSOFAR MHM (FA, c=0) | DIHARD III (c=0) | CALLHOME pt 2 (c=0.25 s) |
|---:|---|---|---:|---:|---:|---:|---:|
| 1 | Nemotron 3 Diarization | B | 9.25 | 6.4 | 6.77 | 12.73 | 9.1 |
| 6 | Streaming Sortformer 4spk v2.1 | B | 15.81 | 11.57 | 21.77 | 19.09 | 10.32 |
| 12 | DiariZen Large-s80 v2 | B | 15.56 | 16.78 | 14.2 | 14.5 | 14.68 |

*Benchmark rows: 15 (B-WS05-062 … B-WS05-116, `data/model-benchmarks.csv`; per-row group, best value and sub-score in `data/scoring/derived/diarization--*.csv`).*

**(d) AssemblyAI batch table: DER %, 0.25 s collar, overlapped speech not scored (per WS03)** [S-WS03-031, vendor harness ranking its own model first, Tier C]

| Rank | System | Tier | AMI | CALLHOME | DiPCo | NOTSOFAR | MSDWild | VoxConverse |
|---:|---|---|---:|---:|---:|---:|---:|---:|
| 9 | AssemblyAI-STT-3.7 (pre-recorded) | C | 21.1 | 13.2 | 11.4 | 5 | 11.7 | 9.9 |
| 13 | Amazon Transcribe | C | 22.1 | 20.2 | 17.1 | 12.6 | 18.1 | 11.2 |
| 14 | Speechmatics Enhanced | C | 16.9 | 15 | 14.3 | 22.4 | 17.9 | 10.7 |
| 16 | Universal-3.5 Pro | C | 19.4 | 14.7 | 12.4 | 5.3 | 11.2 | 10.2 |
| 17 | Gladia Solaria-1 | C | 23.1 | 15.4 | 20.8 | 13.5 | 16.8 | 10.5 |
| 21 | Scribe v2 | C | 25.6 | 11.6 | 17.3 | 10.9 | 10.6 | 11.5 |
| 32 | Voxtral Mini Transcribe 2 | C | 22.4 | 13.9 | 15.4 | 17.3 | 15.2 | 11.4 |
| 36 | Soniox stt-async-v5 (v5 async generation; deprecated) | C | 46.4 | 14.5 | 22.8 | 26.6 | 15.3 | 19.6 |

*Benchmark rows: 48 (B-WS03-4542 … B-WS03-4610, `data/model-benchmarks.csv`; per-row group, best value and sub-score in `data/scoring/derived/diarization--*.csv`).*

cpWER % on the same files (weighted ×0.5 in scoring so each file counts once):

| Rank | System | Tier | AMI | CALLHOME | DiPCo | NOTSOFAR |
|---:|---|---|---:|---:|---:|---:|
| 9 | AssemblyAI-STT-3.7 (pre-recorded) | C | 21.6 | 15.9 | 28.1 | 31.2 |
| 13 | Amazon Transcribe | C | 25.9 | 23.8 | 35.5 | 42.9 |
| 14 | Speechmatics Enhanced | C | 20.7 | 21.8 | 35.5 | 56.6 |
| 16 | Universal-3.5 Pro | C | 26.2 | 17.6 | 29.1 | 33.7 |
| 17 | Gladia Solaria-1 | C | 34.5 | 20.1 | 43.5 | 47.9 |
| 21 | Scribe v2 | C | 25.4 | 14.2 | 34.3 | 31.7 |
| 32 | Voxtral Mini Transcribe 2 | C | 34.6 | 26.6 | 39.3 | 52 |
| 36 | Soniox stt-async-v5 (v5 async generation; deprecated) | C | 59.8 | 17.2 | 42.4 | 55.9 |

*Benchmark rows: 32 (B-WS03-4492 … B-WS03-4540, `data/model-benchmarks.csv`; per-row group, best value and sub-score in `data/scoring/derived/diarization--*.csv`).*

**(e) AssemblyAI real-time table: every system on its public streaming API at default settings** [S-WS05-028, Tier C]. This is the only measured streaming-diarization evidence for cloud services.

| Rank | System | Tier | DER AMI | DER CALLHOME | DER DiPCo | DER NOTSOFAR | cpWER AMI | cpWER CALLHOME | cpWER DiPCo | cpWER NOTSOFAR |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 13 | Amazon Transcribe | C | 26.16 | 27.89 | 32.09 | 23.79 | 38.72 | 41.66 | 47.91 | 55.98 |
| 14 | Speechmatics Enhanced | C | 19.96 | 14.58 | 28.37 | 25.74 | 23.01 | 24.69 | 42.59 | 58.25 |
| 18 | Muse Voice Transcribe 1.0 | C | 19.45 | 16.44 | 14.81 | 7.34 | 22.66 | 12.54 | 26.65 | 35.07 |
| 29 | Pulse STT | C | 59.41 | 27.16 | 50.98 | 27.87 | 65.89 | 31.65 | 62.56 | 53.26 |

*Benchmark rows: 32 (B-WS05-643 … B-WS05-750, `data/model-benchmarks.csv`; per-row group, best value and sub-score in `data/scoring/derived/diarization--*.csv`).*

**(f) Picovoice VoxConverse harness: DER %, collar not stated, pyannote revision unspecified** [S-WS05-030, vendor-run, Tier C]

| Rank | System | Tier | VoxConverse DER |
|---:|---|---|---:|
| 11 | Picovoice Falcon Speaker Diarization | C | 10.3 |
| 13 | Amazon Transcribe | C | 11.1 |
| 15 | pyannote speaker-diarization 3.1 (legacy) | C | 9 |
| 33 | Google Cloud STT latest_long | C | 24 |
| 38 | Google Cloud STT V1 (model unset) | C | 50.2 |

*Benchmark rows: 5 (B-WS05-771 … B-WS05-781, `data/model-benchmarks.csv`; per-row group, best value and sub-score in `data/scoring/derived/diarization--*.csv`).*

### 5.3 Overlap handling (W13)

Overlapped speech is common in meetings and is where diarizers fail most. ESPnet SpeechLM, for example, has 46.01 % DER in overlapped regions of AMI IHM-Mix against 12.26 % in single-speaker regions (B-WS05-865, developer-reported). Measured overlap-region metrics exist for **one** catalogued model (B-WS05-865) and for 2020 LibriCSS baselines, so no measured group can be built. The criterion therefore scores **documented** behaviour (W13; rubric `_SCORING-BRIEF.md` §5, W29 clarifications):

| Level | Meaning | Ranked systems |
|---:|---|---|
| 6 | Overlap-aware **and** either multi-talker transcription of overlapped words or a developer-published overlap-region metric | Nemotron 3 Diarization, Sortformer v1 / v2 / v2.1 (Multitalker Parakeet, DiCoW conditioning, Sortformer-paper SOT ASR), Precision-2 / Precision-3 (vendor crosstalk-region missed detection 4.09 → 3.30 and confusion 1.59 → 1.26, averaged over 15 datasets, protocol unstated) |
| 4 | Overlap-aware model (powerset or EEND) whose output can contain overlapping segments | community-1, pyannote 3.1, DiariZen v1 and v2 |
| 2 | Overlap only named as a limitation, or handled heuristically | Nemotron 3.5 Transcribe, AssemblyAI STT-3.7 / Universal-3.5 Pro / Universal-2, Amazon Transcribe |
| 0 | Documented one speaker per word, segment or turn with no overlap detection, or overlap documented as unsupported | Falcon and 22 ranked cloud services, including Speechmatics (channel diarization is not counted), Mistral Voxtral 3 ("not supported in this version"), ElevenLabs, Zoom, Google, OpenAI and Soniox |

Rubric limitations reported under W29:

- Serialized multi-talker ASR without timestamps (VibeVoice-ASR-Streaming) can score at most 2 (review-diarization §7.4).
- `revai/reverb-diarization-v2` has no row (review-diarization §7.5).
- Documentation is not measured quality. A 6 means the developer documents the mechanism, not that it performs well.

**Shortfall:** no ranked system has an independent overlap-region DER or overlap-region WER. A product that needs to know how well crosstalk is handled must measure it (07c protocol).

### 5.4 Speaker-count accuracy and maximum speakers

**Speaker-count accuracy:** the percentage of files where the system outputs exactly the reference number of speakers (OpenBench, same run and tiers as table (a)). Higher is better.

| Rank | System | Tier | AMI IHM (FA) | AMI SDM (FA) | AISHELL-4 | AliMeeting | CALLHOME | DIHARD III | Earnings-21 | VoxConverse | MSDWild | Ego4D | AVA-AVD |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Nemotron 3 Diarization | C | 88 | 88 | 90 | 100 | 92 | 83 | 25 | 53 | 59 | 92 | 13 |
| 5 | pyannoteAI Precision-3 | B | 100 | 75 | 70 | 95 | 82 | 78 | 64 | 44 | 50 | 32 | 15 |
| 6 | Streaming Sortformer 4spk v2.1 | C | 94 | 94 | — | 70 | 82 | 70 | 2 | 28 | 45 | 16 | 4 |
| 8 | pyannote speaker-diarization community-1 | C | 75 | 69 | 60 | 65 | 42 | 44 | 57 | 44 | 28 | 50 | 13 |
| 13 | Amazon Transcribe | B | — | — | 75 | 90 | 60 | 72 | 50 | 46 | 39 | 34 | 13 |

*Benchmark rows: 52 (B-WS05-430 … B-WS05-571, `data/model-benchmarks.csv`; per-row group, best value and sub-score in `data/scoring/derived/diarization--*.csv`).*

Two patterns stand out:

- End-to-end models with fixed output slots count well in small meetings but collapse beyond their cap. Sortformer v2.1 scores 2 % on Earnings-21, against 64 % for Precision-3.
- Clustering systems degrade more gently. In ETH's 5+ bin, Precision-2 scores 6.6, DiariZen v1 7.1 and pyannote 3.1 10.6, against 22.7 for Sortformer v2 and 23.9 for Sortformer v1.

AA's 5–8-speaker WDER slice is the only other consistency evidence for 20 cloud services (internal-use).

| Documented maximum speakers (official docs; WS05 headline 5 and catalogue) | Systems |
|---|---|
| 4 | Sortformer v1, v2, v2.1 |
| 8 | Nemotron 3 Diarization; Gemini 3.5 Transcribe (3+ speakers experimental); pyannoteAI Live-1 (provisional) |
| 10 | Mistral Voxtral Transcribe 3 Small and Mini, when speaker references are used; no cap documented without references |
| 15 | Soniox v5 and v6 |
| 10–30, depending on audio length | AssemblyAI pre-recorded (no limit for 0–2 min, 10 for 2–10 min, 30 for 10+ min); `speakers_expected` bounds are hard (extra speakers are merged) |
| 30 | Amazon Transcribe (batch and streaming) |
| 32 | ElevenLabs Scribe v2 and v3 (`num_speakers`) |
| Advised < 20 | Zoom Scribe (no maximum documented) |
| No fixed cap / not stated | Speechmatics (no limit by default; realtime `max_speakers` optional), pyannote community-1 and 3.1, DiariZen, Precision-2/-3 (clustering), Falcon, Gladia (hints only), Rev, Microsoft MAI, Fun-ASR, Smallest Pulse, OpenAI GPT-4o Transcribe Diarize |

**Long-form limits that affect meetings:**

- Sortformer v1: about 12 min per file on a 48 GB GPU.
- Sortformer v2.1: "may degrade on very long recordings" (card).
- Gemini 3.5 Transcribe: 30 min cap.
- Fun-ASR with diarization: ≤ 2 h recommended.
- GPT-4o Transcribe Diarize: 25 MB files, with chunking needed above 30 s.
- pyannoteAI Live-1: 5 h per stream.

### 5.5 Compute for offline diarization

This is the `diar-compute` criterion (0–10, evidence required; values in §5.1). No figure below was measured by this programme.

| Compute class | Ranked systems | Evidence (tier) |
|---|---|---|
| 10: faster than real time on consumer CPU or NPU, ≤ 1 GB RAM | Picovoice Falcon | Vendor run, Ryzen 7 5700X, about 42× real time per worker, peak 0.1 GB [C]. Needs an online AccessKey check, so not air-gapped (W29) |
| 7: laptop real time without a discrete GPU | Nemotron 3 Diarization, Sortformer v2 and v2.1, community-1, pyannote 3.1 | Third-party ports: FluidInference Core ML on Apple M-series (Nemotron 3 31×–904× wall RTFx on an M5 Pro; Sortformer about 127× on an M2; community-1 about 323× on an M5 Pro) [C]. pyannote 3.1 from Picovoice's CPU run (about 5 busy threads for real time, 1.5 GB RAM) [C]. None has a RAM figure or a phone measurement |
| 6: CPU server container | Rev Reverb (on-premises Docker, 1 CPU and 7.5 GB per file, not offline) | Vendor sheet [C] |
| 5: needs a consumer or workstation GPU | Nemotron 3.5 Transcribe (8–32 GB GGUF settings), DiariZen v1/v2 (RTF 0.02 on an RTX A5000 vs 2.36 on CPU), Sortformer v1 (RTX A6000) | Developer papers [B/C] |
| 3–4: server or Enterprise GPU | Precision-2/-3 (CUDA only, CPU unsupported), Gladia Solaria-1/-3 (on-premises NVIDIA GPUs) | Vendor docs [C] |
| 1: cloud only | 21 other cloud services | Official docs [C] |

Review-diarization §7.2 notes that the step from 7 to 8 is not an anchor. Values of 7 and 8 rest on comparable evidence, so the compute ordering among local systems is coarse.

### 5.6 Word-attributed metrics: cpWER, tcpWER and WDER

A meeting app needs who said **which words**, not only who spoke when. Three kinds of evidence exist:

- **cpWER from vendor and AA harnesses:** tables (d) and (e) above, and AA's internal-use cpWER. These are native ASR+diarization pipelines.
- **WDER (AA, internal-use):** this metric depends on the ASR's word timings. It is the only diarization metric for 20 ranked cloud services.
- **Diarizer-conditioning comparison with one ASR held fixed** (NVIDIA paper, tcpWER with MeetEval 5 s collar and chime8 normaliser, Tier B developer-authored): DiCoW v3.3-large conditioned on different diarizers. This is the cleanest published evidence of how much the diarizer choice changes speaker-attributed WER. These are pipelines **measured by NVIDIA**, not by this programme:

| Diarizer conditioning DiCoW v3.3-large | AMI MHM | AMI SDM | NOTSOFAR-1 MHM | NOTSOFAR-1 SC (single channel) | Benchmark ids |
|---|---:|---:|---:|---:|---|
| Oracle (reference) diarization | 11.72 | 15.27 | 8.78 | 15.45 | B-WS05-149, B-WS05-150, B-WS05-151, B-WS05-152 |
| Nemotron 3 Diarization, soft | 12.35 | 17.06 | 10.3 | 18.95 | B-WS05-165, B-WS05-166, B-WS05-167, B-WS05-168 |
| Nemotron 3 Diarization, hard | 12.65 | 17.19 | 10.47 | 19.23 | B-WS05-161, B-WS05-162, B-WS05-163, B-WS05-164 |
| DiariZen (NVIDIA run) | 15.17 | 19.32 | 18.57 | 25.63 | B-WS05-153, B-WS05-154, B-WS05-155, B-WS05-156 |
| Streaming Sortformer v2.1 | 18.17 | 30.11 | 30.14 | 42.56 | B-WS05-157, B-WS05-158, B-WS05-159, B-WS05-160 |

*tcpWER %, lower is better; NVIDIA paper S-WS05-024, Tier B developer-authored; MeetEval default collar 5 s; chime8 normaliser.*

On AMI SDM, Nemotron 3 conditioning (soft) comes within 1.79 tcpWER points of oracle diarization. Sortformer v2.1 conditioning is 14.84 points above oracle, which is consistent with its 4-speaker and far-field weakness. Untested combinations (for example, a cloud ASR combined with an offline diarizer by timestamps) are **proposed architectures** and are covered in 06b.

## 6. Licences, telemetry and lifecycle

| Item | Status (2026-12-14) | Source |
|---|---|---|
| NVIDIA licence drift across diarization checkpoints | Sortformer v1 **CC-BY-NC-4.0** → Streaming v2 **CC-BY-4.0** → v2.1 **NVIDIA Open Model License** (commercial; guardrail, ethics, attribution, unilateral-update and export conditions) → Nemotron 3 Diarization and Nemotron 3.5 Transcribe **OpenMDW-1.1**. The licence belongs to each checkpoint, so pin the exact version and re-read on upgrade (WS09 C-03). The Nemotron NIM page footer naming OpenMDW-1.1 is a preserved contradiction | WS09; review-diarization §6 |
| **Sortformer Core ML port licence conflict (WS08 COM-F07, unresolved)** | `FluidInference/diar-streaming-sortformer-coreml` is tagged cc-by-4.0 with base model v2.1, ships both `*_v2` and `*_v2.1` files, and has an unlabelled default `Sortformer.mlmodelc`. Treat the default and v2.1 files as NVIDIA OML until FluidInference states a licence per file | S-WS08-099 |
| FlexML runtime and AMD `.rai` cache licences (WS08 COM-F17) | Not Independently Verified. Relevant only if a diarizer is deployed through those runtimes | WS08 audit |
| **pyannote.audio 4.x telemetry** | **On by default** (`metrics_enabled: true`, endpoint `otel.pyannote.ai`, tags 4.0.0–4.2.0). It sends pipeline origin, file duration and speaker-count settings, not audio. `PYANNOTE_METRICS_ENABLED=0` or `set_telemetry_metrics(False, save_choice_as_default=True)` removes it, so `no_default_telemetry` = yes under the checklist rule. pyannote 3.x, DiariZen's vendored 3.1.1 and Diart have no telemetry module. Hugging Face Hub downloads have their own telemetry (`HF_HUB_DISABLE_TELEMETRY`, `HF_HUB_OFFLINE`) | S-WS09-009, S-WS09-010 |
| pyannote gated downloads | community-1 and 3.1 need a Hugging Face token after giving company and use-case details and agreeing to marketing emails. Bundle the weights or use a local path for offline installs | review-diarization; S-WS05-001 |
| pyannoteAI on-premises (Precision-2/-3) | The terms require licence authorisation and per-job usage calls (Appendix 2), so it is not offline by contract. The terms grant a "personal, limited and non-exclusive" licence. `licence_commercial_clear` = no pending counsel | S-WS09-426 |
| Picovoice Falcon | Proprietary engine under revocable terms. Online AccessKey validation, and usage counts against account limits. Commercial use "restricted". The engine terms behind the pricing page could not be read (the same gap as Cobra, WS06 COM-F16) | S-WS09-021, S-WS05-094 |
| Non-commercial open weights | DiariZen v1 and v2 (CC-BY-NC-4.0, "research and academic purposes only"), Sortformer v1 (CC-BY-NC-4.0), Rev Reverb diarization v1 and v2 (Rev Model Non-Production License). These are benchmark references only, not product candidates | WS05 audit |
| Cloud terms (W26) | AssemblyAI, Amazon, Speechmatics, OpenAI and Rev read as commercially clear. Alibaba, Soniox, Smallest, Zoom, ElevenLabs and Mistral Transcribe 3 read as not clear (competing-product or field-of-use clauses). Gladia, Microsoft MAI and Voxtral Mini 2602 are `unknown`. The three Google rows still carry `n/a`, although W26 says `n/a` is not used for cloud services. Every cloud row remains a counsel item | `tables/decisions-integration.md` |
| Biometrics and privacy | Anonymous diarization still computes per-speaker embeddings in memory. Voiceprint features (pyannoteAI voiceprints, Speechmatics speaker identifiers, OpenAI and Mistral speaker references, ElevenLabs speaker library) may count as biometric processing (GDPR Art. 9, BIPA; orientation only, not legal advice). Keep diarization anonymous by default and make enrolment explicit, consented and deletable. Recording-consent rules (e.g. California PC 632, WS06 COM-F12, unresolved) apply to capture and are covered in 09b | WS05 §2.1, S-WS05-097 |

**Lifecycle on this board:**

- Deprecated and not for new integration:
  - OpenAI `gpt-4o-transcribe-diarize`: shutdown 2027-02-26 (the whole whisper-1 and gpt-4o-transcribe family shuts down that day, and no replacement returns speaker labels).
  - Mistral Voxtral Mini Transcribe 2: deprecated 2026-10-31, retires 2027-04-30.
  - Soniox v5: removed 2026-12-15, then v6.
  - AssemblyAI Universal-3.5 Pro: deprecated 2026-11-17.
- Superseded without a deprecation notice: Sortformer v2 and pyannote 3.1.
- Announced future deprecation: Precision-2, after Precision-3 becomes the API default.
- Preview: Voxtral Small and Mini Transcribe 3 (Public Preview, no zero data retention, preview data may be used for training).
- Lifecycle unknown: MAI-Transcribe-2 and 2.5, and Speechmatics Melia 1.

## 7. Charts

![Leaderboard D rank stability](charts/r-diarization.svg)

The rank-stability chart shows the Dirichlet p5–p95 ranges and stress-set ranks for the 38 ranked systems. The underlying numbers are in the generated block in §2 and in `data/scoring/results.json`.

Two AA charts exist for internal use only. Source: Artificial Analysis (artificialanalysis.ai). They are internal decision material and must not be shared outside the team or used for presets.

- `charts/c7-aa-wder-vs-price.svg`: WDER against list price, 19 cloud points, 5 Pareto-optimal (table view `charts/data/c7-aa-wder-vs-price.csv`).
- `charts/c8-aa-wder-vs-speed.svg`: WDER against processing speed, 19 points, 3 Pareto-optimal; speed is an approximation (table view `charts/data/c8-aa-wder-vs-speed.csv`).

No non-AA diarization chart exists, because no other evaluator covers enough systems on one axis.

## Limitations and open questions

- **No independent run for the top open systems.** Nemotron 3 Diarization, Sortformer v2.1 and community-1 accuracy comes from the developer's paper or Argmax's runs of Argmax's own ports. ETH (independent) predates Nemotron 3 and community-1.
- **Tier labelling of developer papers.** NVIDIA-paper rows are recorded as Tier B ("developer-authored"). The coordinator has not decided whether such rows must be Tier C (WS05 audit open item 8). Reclassifying them would lower confidence for Nemotron 3 and Sortformer v2.1, but not their DER sub-scores.
- **FA references.** OpenBench's and NVIDIA's AMI, AliMeeting and NOTSOFAR results use forced-alignment references, which favour FA-trained models. They are weighted ×0.5, but the gap against vendors' original-reference figures (Precision-3: 30 % vs 10.7 % on AMI IHM) is not resolved.
- **Overlap.** No measured overlap-region quality exists for any ranked system (W13 shortfall).
- **Streaming criterion.** It partly credits transcription streaming (§4.3).
- **Missing numbers.** No CPU or phone RAM figures exist for any open diarizer. Scribe v3, Soniox v6, STT-3.7 Realtime and the other current versions listed in §4.2 have no non-AA diarization result.
- **AssemblyAI tables.** They are a vendor harness that ranks its own model first. Seven systems' real-time run dates are recorded only as `2026-10` (WS05 audit residual 1).
- **Not re-verified, because sites were blocked (HTTP 503):** dev.meta.ai/models (Muse lifecycle), build.nvidia.com (NIM licence footer) and modelscope.cn (3D-Speaker). The recorded evidence is used.
- **Datasets.** Dataset terms (LDC CALLHOME and DIHARD, AMI) for training LS-EEND, DiariZen and DiarizationLM are open legal items (WS05 audit item 9). The CHiME-6 licence conflict (WS07 C13) affects any in-house overlap benchmark built on it.
- **Open questions:**
  - Does Nemotron 3 Diarization hold its OpenBench lead on original-reference meeting audio in an independent run?
  - What is real overlap-region DER on 4–8-speaker far-field meetings?
  - How do CPU and phone RAM and latency behave for the Nemotron 3 and Sortformer Core ML or GGUF ports?

## Sources used

- **Evaluators and benchmarks:** S-WS05-018 (Argmax OpenBench), S-WS05-016 (ETH Zurich), S-WS05-024 (NVIDIA Nemotron 3 Diarization paper), S-WS05-025 (FA-reference critique), S-WS01A-035 (AssemblyAI benchmarks; aliases S-WS03-031, S-WS05-028), S-WS05-030 and S-WS05-029 (Picovoice), S-WS05-032 (FluidAudio), S-WS05-060 (ESPnet SpeechLM overlap), S-WS01C-132 (Artificial Analysis; alias S-WS03-008), S-WS03-040 (AA data terms).
- **Standalone systems:** S-WS01C-076 (Nemotron 3 Diarization card), S-WS08-103, S-WS05-006, S-WS05-007, S-WS08-099 (Sortformer v2, v2.1, v1, Core ML port), S-WS13TABT07-020, S-WS13TABT07-021, S-WS02-020 (Sortformer papers, Multitalker Parakeet), S-WS05-001, S-WS05-002, S-WS05-003 (pyannote), S-WS05-019, S-WS05-021, S-WS05-072, S-WS12ORPHA-036, S-WS13TABT29-003 (pyannoteAI), S-WS05-009, S-WS05-010, S-WS13TABT26-002 (DiariZen), S-WS13TABT34-013, S-WS05-094 (Picovoice Falcon), S-WS05-092 (VibeVoice-ASR-Streaming).
- **Native services:** S-WS01C-027 (Nemotron 3.5 Transcribe), S-WS01A-033, S-WS12CONFB-004 (AssemblyAI), S-WS01A-053, S-WS05-039 (Amazon), S-WS01B-003, S-WS01B-006, S-WS01B-007, S-WS05-081, S-WS05-082 (Speechmatics), S-WS01B-016, S-WS01B-020, S-WS01B-022 (Gladia), S-WS01A-082, S-WS11CLOUD4-005 (Meta), S-WS01A-087 (Zoom), S-WS01A-056, S-WS05-080 (ElevenLabs), S-WS01A-070 (Rev), S-WS01A-021 (Microsoft MAI), S-WS01B-040, S-WS13TABT13-001, S-WS13TABT13-003, S-WS13TABT30-012 (Mistral), S-WS01B-051 (Alibaba), S-WS01B-105 (Smallest), S-WS11CLOUD2B-025 (Google STT), S-WS01A-045 (Gemini), S-WS01A-001 (OpenAI), S-WS05-049, S-WS01A-061 (Soniox).
- **Licences, privacy and telemetry:** S-WS09-009, S-WS09-010 (pyannote telemetry), S-WS09-426 (pyannoteAI terms), S-WS09-021 (Picovoice terms), S-WS05-097 (GDPR).
- **Programme files:** `data/scoring/results.json`, `results-noaa.json`, `derived/diarization--*.csv`, `tables/review-diarization.md`, `tables/decisions-integration.md`, `wiring-decisions.md` (W9, W13, W14, W26, W29), `workstreams/WS05-speaker-diarization.md` and `WS10-audit/WS05.md`, `WS10-audit/WS08.md` (COM-F07, COM-F17), `data/reconcile/identity-and-conflicts-summary.md` §5.
