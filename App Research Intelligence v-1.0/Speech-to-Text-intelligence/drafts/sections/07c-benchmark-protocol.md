# Part C — Reproducible benchmark methodology (spec §11, deliverable 19)



> **Status:** methodology only. Nothing in this programme was measured with this protocol. All figures elsewhere
> are *published evidence*. This protocol exists so that the shortlisted models can later be compared
> apples-to-apples on audio that resembles the product's real workload and that no model has trained on.

### P1. Principles

1. **Pre-register** the corpus, configs, metrics and pass/fail gates before the first run; never tune on the test set.
2. **Same audio, same references, same normaliser, same scorer** for every model. Each model is run with (a) its
   documented default configuration and (b) one documented "best-effort" configuration (language hint, key terms,
   diarization on). Both are reported.
3. **Recording-level statistics.** Errors are correlated within a recording; confidence intervals are bootstrapped
   over recordings, not utterances.
4. **Report variation, not the best run.** Cloud APIs are re-run ≥3 times on different days; local models are run
   ≥3 times with fixed seeds and thread counts.
5. **Contamination control.** A private hold-out set recorded *after* the release date of every model under test is
   the primary ranking set; public corpora are secondary and flagged as possibly seen in training.

### P2. Test-suite matrix

| Suite | Condition | Durations | Speakers | Languages | Source | Primary metrics |
|---|---|---|---|---|---|---|
| S1 | Close-talk meeting (headsets / laptop mics, each participant) | 5, 15, 30 min | 2, 4 | en | Private + AMI IHM | WER, cpWER |
| S2 | Far-field conference room (single table mic or array, mixed) | 15, 30, 60 min | 4, 8 | en | Private + AMI SDM, NOTSOFAR-1 | WER, tcpWER, DER |
| S3 | Phone-speaker playback re-recorded acoustically (§P3) | 5, 15, 30 min | 2, 4 | en + 1 non-en | Private (re-recorded S1/S5) | WER delta vs S1, DER |
| S4 | Telephony (8 kHz, G.711 / AMR-NB / Opus 16 kbps) | 5, 15 min | 2 | en, es, hi | Private + CALLHOME | WER, DER |
| S5 | Heavy overlap / rapid turn-taking (debate, brainstorm) | 15, 30 min | 4, 8 | en | Private + AliMeeting/AISHELL-4 (zh) | ORC-WER, tcpWER, DER (overlap), speaker-count error |
| S6 | Long-form | 60, 120, 180–240 min | 4–8 | en | Private (concatenation **not** allowed — real sessions) | WER per 10-min window (drift), hallucination, DER |
| S7 | Multilingual meeting (turn-level language changes) | 15, 30 min | 4 | en+hi, en+es, en+zh | Private | WER/CER per language, LID accuracy |
| S8 | Intra-sentential code-switching | 5, 15 min | 2 | hi-en, zh-en, es-en | Private + public CS sets | MER (mixed error rate), CS-span WER |
| S9 | Heavy accents (en) | 5, 15 min | 2, 4 | en (≥8 L1 backgrounds) | Private + EdAcc-style | WER per accent group |
| S10 | Technical / business jargon, numbers, names | 15, 30 min | 4 | en | Private (glossary-rich) + Earnings-22 | WER, entity/number recall, keyterm recall |
| S11 | Long silences + background speech/noise (hallucination probe) | 15, 30 min | 2 | en | Private (inserted 10–120 s silences, café noise at 5/10/20 dB SNR) | Non-speech insertion rate, WER |

Minimum private corpus: ≈ 40 recordings, ≈ 25 h, ≥ 60 distinct speakers, balanced gender and accent; every
participant gives written consent for recording, annotation and benchmark use (see 09 / 10 for consent
workflow). Store raw multichannel originals; derive mixtures programmatically.

### P3. Acoustic phone-speaker capture procedure (Suite S3)

1. Source: the close-talk S1/S5 recordings (known references).
2. Playback devices: ≥3 phones (low-end Android, mid-range Android, current iPhone) on speakerphone, plus one
   USB conference speaker; playback level calibrated to 65 dB(A) at 1 m (pink-noise calibration, logged SPL meter).
3. Capture devices: the app's target devices (iPhone, Android mid-range, laptop built-in mic, web browser on
   laptop) at 0.5 m, 1 m and 2 m; record with and without OS voice-processing (AEC/NS/AGC on/off where the
   platform allows).
4. Rooms: small office (RT60 ≈ 0.3–0.4 s) and meeting room (RT60 ≈ 0.6–0.9 s); measure RT60 and background
   noise (dB(A)) and log them per file.
5. Alignment: a 1 kHz sync chirp at start/end allows sample-accurate alignment to the source reference.
6. Report the **WER/DER delta** vs the close-talk original for each model — this isolates acoustic-path
   robustness from intrinsic model accuracy.

### P4. References and annotation

| Artifact | Format | Notes |
|---|---|---|
| Verbatim transcript | SegLST JSON (meeteval) / STM | Speaker-attributed segments with start/end; verbatim (fillers kept) and clean-verbatim tiers |
| Speaker turns | RTTM | Overlaps annotated explicitly; non-speech regions marked |
| Word timings | CTM | Derived by forced alignment of verified references, spot-checked (≥5 % of words) by hand |
| Entity list | CSV | Names, organisations, products, numbers, dates, currency — for entity/number recall |
| Language spans | CSV | Per-word language tag for S7/S8 |

Double-annotate ≥20 % of files; adjudicate disagreements; report inter-annotator WER (it is the floor below which
model differences are not meaningful).

### P5. Text normalisation and scoring tracks

- **Track N (normalised):** lower-case, punctuation removed, numbers/spellings normalised with the Whisper English
  normaliser (as used by the Hugging Face Open ASR Leaderboard) and language-specific normalisers otherwise. Use
  CER for Chinese/Japanese/Korean; MER for code-switched zh-en.
- **Track F (formatted):** punctuation, casing and number formatting kept — measures what users actually read.
- Always publish the normaliser version and the exact diff of any custom rules.

### P6. Metrics and scorers

| Metric | Definition / tool | Meeting implication |
|---|---|---|
| WER, S/I/D | jiwer or meeteval `cpwer` single-speaker; report S, I, D separately | High I in silence = hallucination; high D under overlap = dropped speech |
| cpWER | meeteval — best speaker permutation over concatenated per-speaker transcripts | End-to-end "who said what" quality |
| tcpWER | meeteval — time-constrained cpWER (collar 5 s) | Penalises attributing words at the wrong time |
| ORC-WER | meeteval — optimal reference combination, speaker-agnostic, overlap-aware | ASR quality under overlap without diarization |
| DER, JER | pyannote.metrics / dscore; report collar 0 s **and** 0.25 s, overlap scored | Diarization quality; collar and overlap choices change DER by many points |
| Speaker-count error | |est − ref| speakers per file | Wrong count → merged or split speakers |
| Non-speech insertion rate | words emitted inside reference non-speech ≥ 2 s, per hour | Hallucination during silences |
| Long-form drift | WER per 10-min window vs window index (slope) | Degradation in multi-hour sessions |
| Word-timestamp error | median / P90 absolute start-time error vs CTM | Click-to-seek accuracy, alignment with diarization |
| Entity / number recall | exact match of entity-list items | Names, figures and action items |
| LID accuracy | per-turn language identification accuracy | Multilingual routing |

### P7. Streaming latency harness

- Replay audio **in real time** (paced 20 ms or provider-recommended frames) over the provider's streaming protocol
  from fixed client regions (e.g. us-east, eu-west, ap-south); log monotonic timestamps for every message.
- **Time to first partial (TTFP):** speech onset (from RTTM) → first non-empty partial.
- **Final latency:** reference word end → first final transcript containing that word (per word; report P50/P95/P99).
- **Stability / flicker:** share of partial tokens later revised; number of revisions per final segment.
- **Endpointing latency:** end of utterance → final/"end of turn" event.
- **Degraded network:** repeat with netem-style 1 % and 5 % packet loss and 150 ms jitter; record disconnect/recovery
  behaviour and lost audio.
- ≥50 sessions per model per region; report P50/P95/P99 with bootstrap CIs.
- Local streaming models: same harness with an in-process audio source; log per-chunk compute time and queueing.

### P8. Batch throughput and resource utilisation

- Wall-clock per audio hour, with and without upload time; RTFx = audio duration ÷ processing time.
- Cloud: concurrency 1, 4, 16; record throttling/429s.
- Local: peak RSS / VRAM, average CPU/GPU/NPU utilisation, disk footprint, model load time, cold vs warm start.
- Energy: iOS (Xcode Energy Organizer / MetricKit), Android (batterystats / on-device power rails where available),
  macOS (`powermetrics`), NVIDIA (`nvidia-smi --query-gpu=power.draw`); report Wh per audio hour and % battery per
  hour at fixed screen state; record thermal state and throttling.

### P9. Hardware configurations (fixed, documented)

| Tier | Example configuration to procure | Notes |
|---|---|---|
| Phone — low | Android, 4 GB RAM, entry SoC | Battery + thermal focus |
| Phone — mid | Android, 8 GB RAM, mid-range SoC with NPU | NNAPI/QNN paths |
| Phone — flagship | Current iPhone Pro + current flagship Android | ANE / Hexagon NPU |
| Laptop — CPU-only | x86, 16 GB RAM, no dGPU | Windows + Linux |
| Laptop — Apple Silicon | M-series, 16 GB unified memory | Core ML / MLX / Metal |
| Workstation | 24–32 GB consumer NVIDIA GPU | CUDA, TensorRT |
| Server | Data-centre GPU (e.g. L4 / L40S / H100 class) | Batch throughput and cost per hour |

Record OS build, runtime and model revisions, quantization, threads, batch size, power mode, ambient temperature.

### P10. Cost measurement

- Cloud: list price × billed duration including minimum-billing increments, per-request minimums, diarization or
  feature add-ons, streaming vs batch rates; record the invoice-level figure for one test month.
- Self-hosted: (instance $/hour ÷ measured RTFx at target concurrency) + storage/egress; report $/audio-hour.
- Local: device energy cost is negligible financially but reported as battery impact.

### P11. Statistics and reporting

- Per-file results published as CSV with the same columns as `data/model-benchmarks.csv`.
- Summary: median and IQR across recordings; 95 % bootstrap CI (10,000 resamples over recordings).
- Pairwise model comparisons: paired bootstrap on per-file WER differences; flag differences whose CI includes zero
  as "not distinguishable".
- Inter-annotator WER is the noise floor; differences smaller than it are not ranked.

### P12. Integration gates (pre-registered pass/fail)

| Gate | Threshold (proposal — calibrate on pilot) |
|---|---|
| Meeting accuracy | Track N WER on S2 within 20 % (relative) of the best model in its deployment class |
| Hallucination | Non-speech insertion rate ≤ 5 words / hour on S11 |
| Long-form stability | No statistically significant positive WER drift slope over 120 min (S6) |
| Speaker attribution | tcpWER on S2 within 25 % (relative) of best in class, when diarization is offered |
| Live latency | Final-latency P95 ≤ 1.5 s (cloud) / ≤ 2.5 s (local) on S1 |
| Reliability | ≥ 99.5 % sessions without unrecovered disconnect under 1 % packet loss |
| Privacy | Offline mode: zero outbound network connections observed during a full S6 run (packet capture) |
