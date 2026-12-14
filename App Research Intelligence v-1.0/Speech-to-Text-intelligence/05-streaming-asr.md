# 05 — Real-Time (Streaming) ASR: Leaderboard C



## Key findings

1. **Cloud part C1 ranks 48 models, so the target of 10 is met; 40 more are provisional.** The top four (AirCaps AI Live-1, Zoom Scribe API Pro High-Accuracy, Meta Muse Voice Transcribe 1.0, Reson8 Rumble-2) have overlapping rank ranges (1–4, 1–4, 1–5, 3–6). Read ranks 1–4 as a cluster, not an order.
2. **The ordering depends on Artificial Analysis (AA) rows.** Without them 34 models are ranked (14 fall to provisional) and Gemini Transcribe Live 1 moves from 9 to 1, with AirCaps AI Live-1 at 2, Zoom Scribe API Pro High-Accuracy at 3 and Rumble-2 at 4. Only the no-AA variant may feed presets or the model-selection UX (10c).
3. **Rank 1 is a single-evaluator result and not a meeting-ready product.** AirCaps AI Live-1's latency (p50 15 ms) and accuracy come from Coval only. The model documents no speaker labels, suppresses background voices by default and uses customer audio for training by default. The score measures streaming suitability under R1 weights, not fitness for multi-speaker capture.
4. **Live speaker labels are the largest gap for meetings.** Of 48 ranked models, 25 document no streaming speaker labels (including Gemini Transcribe Live 1, AirCaps AI Live-1 and Rime STT), 1 documents speaker-change markers only, 19 document stable labels with limits, and 3 (Speechmatics Linden 1, Speechmatics Enhanced, Amazon Transcribe) reach 6 of 6 on documentation. The only measured live diarization quality is a vendor-run benchmark (Tier C, competitor-run).
5. **Latency figures cannot be compared across evaluators.** The same service sits 1.1× to 6.7× apart between AA, Coval and Pipecat (table in 1.2). All three anchor on an end-of-speech marker and, for providers that accept one, send a finalise or forced-endpoint signal, so none measures how late a server decides that a speaker has finished in continuous multi-speaker audio. Wiring decision W5 therefore scores latency relative to the best model within each evaluator.
6. **Streaming is less accurate than the same vendor's batch model in all 8 AA pairs (+0.38 to +4.22 pp), and partial text is less stable than final text for some models.** AA's first-partial WER on AgentTalk is close to final for Universal-3.6 Pro, Zoom Scribe English, MAI-Transcribe-2-Streaming, Rumble-2 and Scribe v3 Live, and far above it for Qwen3-ASR-Flash-Realtime (11.40% vs 2.47%) and Zoom Scribe Pro v2.1 (6.45% vs 1.94%). No benchmark publishes revision counts or time to stable text, so stability is known only through this proxy and vendor documentation.
7. **Six of the 48 ranked cloud models are deprecated and 7 more are preview, beta or of unknown lifecycle.** Soniox v5 (rank 5) is removed on 2026-12-15, one day after the research date. None of these is recommended for new integration; the dates are in 2.3.
8. **Local part C2 ranks 7 models, a shortfall of 3 against the target of 10.** Every score rests on Picovoice's vendor-run benchmark (Tier C), whose word-emission delay is not comparable with cloud time-to-final. NVIDIA Nemotron 3.5 ASR Streaming 0.6B is first (rank range 1–2), followed by the three Moonshine Streaming sizes. None of the seven emits speaker labels natively. Pairing any of them with a diarizer is a proposed architecture (06b), not a tested combination.

## Scope and evidence base

This section delivers Deliverable 6 (spec §06 Agent 04, §13 Leaderboard C): C1 ranks cloud real-time (streaming) transcription and C2 ranks on-device streaming. Ranks, scores, coverage, confidence and rank ranges are copied from [`data/scoring/results.json`](data/scoring/results.json) (R1 weights) and [`results-noaa.json`](data/scoring/results-noaa.json) through generated includes; the per-criterion evidence is in `data/scoring/derived/cloud-realtime--*.csv` and `local-realtime--*.csv`. Nothing here was benchmarked, installed or tested by this programme.

Evidence tiers: Coval accuracy and WildASR rows are Tier A (open runner, S-WS03-026); Coval latency probes, Pipecat (S-WS03-027) and Artificial Analysis streaming (S-WS03-009) rows are Tier B; Picovoice (S-WS03-012), vendor documentation and AssemblyAI's diarization benchmark (S-WS05-028) are Tier C. To document partial-result behaviour, this section re-read three vendor pages directly on 2026-12-14 (Amazon Transcribe, Speechmatics, Microsoft Learn); they are listed under Sources used. Scope exclusions of the programme are stated in 03a.

**Artificial Analysis data terms.** AA rows are internal decision material (AA Data Platform Terms v1.1, S-WS03-040). Every table below that uses them is marked **AA** and carries: *Source: Artificial Analysis (artificialanalysis.ai); internal use only.* No preset or default may rely on AA numbers without AA's written consent; the no-AA variant is the only one that can.

## 1. What "real-time" means here: the five properties that matter

| Property | What a meeting product needs from it | Best evidence available here | What no evaluator measures |
|---|---|---|---|
| Streaming accuracy vs batch accuracy | Live captions that are close to the final transcript | AA batch and streaming indices for the same vendor (Tier B, AA); Coval and Pipecat streaming WER (A, B) | Streaming WER on real meeting rooms with several speakers |
| Partial vs final latency | Words appear fast, final text arrives soon after a speaker stops | AA, Coval and Pipecat time to final; AA first-partial rows | Server-side endpointing delay in continuous multi-speaker audio; end-to-end delay from microphone to screen |
| Transcript stability | Text on screen does not flicker or change after it is shown | AA first-partial vs final WER gap (proxy); vendor documentation | Revision counts, time to stable text |
| Endpointing | Segments end at the right place without cutting speakers off | Vendor documentation only | Any measured endpointing error on meeting audio |
| Streaming diarization / speaker labels | Who is speaking, live, with labels that do not flip | Documented capability (attribution-stream table); one vendor-run live DER table (Tier C) | Independent live DER or cpWER; label-flip rate |

### 1.1 Streaming accuracy vs batch accuracy

A streaming model sees less right-context and must commit text early, so it is usually less accurate than the same vendor's batch model. AA publishes both indices with the same weighting (AgentTalk 50%, VoxPopuli 25%, Earnings22 25%), which gives eight same-vendor pairs among the ranked models. Streaming is worse in every pair.

*Source: Artificial Analysis (artificialanalysis.ai); internal use only. AA rows [B].*

| Same vendor, batch -> streaming | Batch AA-WER index, % | Streaming AA-WER index (final), % | Difference, pp | Benchmark ids |
|---|---|---|---|---|
| ElevenLabs Scribe v3 -> Scribe v3 Live | 1.95 | 2.86 | +0.91 | B-WS03-015, B-WS03-606 |
| Zoom Scribe Pro v2.1 batch -> Live | 2.06 | 2.44 | +0.38 | B-WS03-029, B-WS03-534 |
| MAI-Transcribe-2 -> MAI-Transcribe-2-Streaming | 2.04 | 2.51 | +0.47 | B-WS03-022, B-WS03-552 |
| Voxtral Mini Transcribe 3 -> Realtime 3 (960 ms setting) | 2.22 | 3.35 | +1.12 | B-WS03-057, B-WS03-750 |
| Gemini 3.5 Transcribe batch -> Live variant | 2.60 | 4.00 | +1.40 | B-WS03-092, B-WS03-948 |
| Gladia Solaria-1 batch -> live | 4.07 | 7.82 | +3.75 | B-WS03-294, B-WS03-1398 |
| Speechmatics Enhanced batch -> real-time | 4.05 | 8.05 | +4.00 | B-WS03-270, B-WS03-1434 |
| Rev Reverb batch -> streaming | 5.92 | 10.14 | +4.22 | B-WS03-481, B-WS03-1488 |

- **Range of the penalty:** +0.38 pp (Zoom Scribe Pro v2.1) to +4.22 pp (Rev Reverb), with small penalties for ElevenLabs, Zoom and MAI (+0.38 to +0.91 pp) and large ones for Gladia, Speechmatics Enhanced and Rev (+3.75 to +4.22 pp). The Voxtral pair uses AA's 960 ms setting; the lower-delay 480 ms setting scores worse (3.57% final WER, 755 ms time to final, B-WS03-804).
- **The penalty is tunable where the vendor documents it.** Speechmatics states that a `max_delay` of 0.7–1.5 s costs under 5% relative accuracy against its batch service, 2.0 s costs about 1%, and 4.0 s (the default) matches batch (vendor documentation, Tier C, read 2026-12-14). Amazon Transcribe offers a partial-result stabilisation setting (low, medium, high) that trades some accuracy for earlier stable words (see 1.3).
- **Some vendors re-decode the final.** Microsoft documents post-stream refinement: a second recognition pass runs in parallel and only the final result is replaced by a more accurate version that uses broader audio context, while intermediate and partial results stay low-latency (Microsoft Learn, S-WS07-195, Tier C).
- **Levels are not comparable across evaluators.** Pipecat reports semantic WER from an LLM judge on 1,000 single turns, Coval reports literal WER with the Whisper English normaliser plus Coval rules on 877–897 turns, and AA reports AA-WER v2.2 on three datasets. Each ranking compares models only within one evaluator group.
- **Meeting implication:** use the streaming model for live captions and for triggers that tolerate error, and schedule a batch re-transcription of the recording after the meeting for the stored transcript. The AA pairs and the Speechmatics `max_delay` figures show the size of the difference to expect (WS03 conflict C7).

### 1.2 Partial vs final latency, and why latency is scored within each evaluator (W5)

Two latencies matter. **Time to first partial** (TTFT) is when the first provisional word appears; **time to final** (TTFS) is when the last final segment for an utterance arrives after speech ends. The evaluators define them differently:

| Evaluator | What is measured | Anchor | Setup | Tier |
|---|---|---|---|---|
| Artificial Analysis streaming (S-WS03-009) | Mean ms from end of speech to the final transcript; also time to first partial. No p50 or p95 is published | SileroVAD end-of-speech or a forced endpoint signal | 20 ms chunks; network included; one location; sample-weighted over three datasets | B (AA, internal use) |
| Coval open runner (S-WS03-026) | p50 and p95 time to the final segment | Shared VAD end-of-speech anchor; connection set-up excluded | 100 ms chunks from us-east-1; one fixed clip probed every 30 min, n=47 in the last 24 h | B |
| Pipecat stt-benchmark (S-WS03-027) | TTFS p50, p95 and p99: last final minus speech end | The live VAD's stop (0.2 s) happens first, then finalise is sent, so about 200 ms is built into every value | Real Pipecat 1.17.0 pipeline from us-west-2; 1,000 turns | B |
| Picovoice benchmark (local, S-WS03-012) | Mean delay from the end of a spoken word to its emission | Forced-aligned word timings | 100 random LibriSpeech test-clean files; hardware not stated | C (vendor-run) |

**Scoring rule (wiring decision W5).** The latency criterion uses log2 (k = 2) relative to the best model within each evaluator group: 2× slower than that group's best scores 8, 4× slower scores 6, 8× slower scores 4. A model measured by one evaluator is scored against that evaluator's best, so absolute latency stays visible in the tables and charts instead of being baked into the score. The p95 groups carry half the weight of the p50 groups (W2).

**Cross-evaluator evidence.** 23 ranked models have two or more evaluators for latency. The spread of the central values is as large as 6.7× for one service:

*Source: Artificial Analysis (artificialanalysis.ai) for the AA column; internal use only.*

| Rank | Model | AA mean, ms [B, AA] | Coval p50 / p95, ms [B] | Pipecat p50 / p95, ms [B] | Max / min of the central values |
|---|---|---|---|---|---|
| 3 | Muse Voice Transcribe 1.0 | 163 | - / - | 360 / 1106 | 2.2x |
| 4 | Rumble-2 | 131 | 28.1 / 29.1 | - / - | 4.7x |
| 5 | Soniox STT real-time v5 | 54.0 | - / - | 282 / 346 | 5.2x |
| 6 | AssemblyAI-STT-3.7-Realtime-Agent | 101 | 51.7 / 81.2 | 289 / 412 | 5.6x |
| 7 | Zoom Scribe English (zoom-scribe-en) | 205 | 45.4 / 71.8 | 305 / 392 | 6.7x |
| 8 | Universal-3.6 Pro Realtime | 192 | 88.9 / 104 | 308 / 399 | 3.5x |
| 9 | Gemini Transcribe Live 1 | 330 | - / - | 425 / 506 | 1.3x |
| 11 | Scribe v3 Live | 81.2 | 71.1 / 79.7 | - / - | 1.1x |
| 13 | Zoom Scribe Pro v2.1 | 660 | 107 / 123 | - / - | 6.2x |
| 15 | Soniox STT real-time v6 | 79.9 | 270 / 285 | 287 / 350 | 3.6x |
| 18 | Scribe v2 Realtime | 141 | 66.5 / 80.4 | 275 / 292 | 4.1x |
| 19 | Resonant-1 | 278 | 146 / 150 | - / - | 1.9x |
| 20 | Speechmatics Linden 1 (Agent STT) | 157 | 216 / 222 | 345 / 386 | 2.2x |
| 21 | Pulse STT | 132 | 119 / 124 | 252 / 732 | 2.1x |
| 24 | Ink 2 | 136 | 122 / 146 | 264 / 285 | 2.2x |
| 25 | Amazon Transcribe | 488 | - / - | 736 / 1062 | 1.5x |
| 26 | Azure Speech standard speech-to-text | 625 | - / - | 945 / 1134 | 1.5x |
| 31 | Gemini 3.5 Transcribe (+ Live variant) | 395 | 276 / 322 | 461 / 533 | 1.7x |
| 33 | Voxtral Mini 4B Realtime 2602 | 671 | - / - | 616 / 783 | 1.1x |
| 34 | Gradium Speech-to-Text | 300 | 189 / 198 | 520 / 532 | 2.8x |
| 40 | GPT-Realtime-Whisper | 688 | 564 / 710 | 759 / 934 | 1.3x |
| 44 | Chirp 3: Transcription | 1276 | 659 / 893 | - / - | 1.9x |
| 48 | Gladia Solaria-1 | 1523 | 307 / 445 | - / - | 5.0x |

- **Why they differ.** Pipecat's built-in 0.2 s VAD stop explains most of its offset from AA and Coval (WS03 conflict C8). Coval is one clip from one region, so its p50 and p95 sit close together; Pipecat's tails are wider (Muse Voice Transcribe: p50 360 ms, p95 1,106 ms).
- **Unresolved.** Soniox v6 is 80 ms in AA, 270 ms at Coval's p50 and 287 ms at Pipecat's p50. The Coval value may include provider-side endpointing; this was not verified and all three values are kept.
- **A finalise signal flatters the numbers.** Coval sends a Finalize message at speech end for providers that accept one (Saidwire's record states that Coval ran it with endpointing off, so its ms-level finals depend on the client's own turn detection). AA forces an endpoint signal "where supported". A model that accepts a finalise message (AirCaps documents one) can show ms-level finals in this setup; whether Coval's adapter sends it for AirCaps is not recorded, so its 15 ms p50 on one clip should not be read as an autonomous endpointing delay. A meeting product with continuous speech that relies on server-side endpointing will see a pause threshold on top: Alibaba's server VAD defaults to 800 ms of silence, Lokutor's to about 0.7 s (0.3 s with semantic endpointing), and Speechmatics' `max_delay` defaults to 4 s.
- **Local latency is a different quantity.** Picovoice's word-emission delay (450–2,000 ms for the seven local models) measures when each word is emitted relative to when it was spoken; it should not be read against cloud time to final (benchmark notes: "not the same metric as AA time-to-final").

### 1.3 Transcript stability (partial-rewrite behaviour)

No benchmark publishes how often partial text is revised or how long it takes to settle. The only measured proxy is AA's first-partial WER (computed on the first partial emitted after end of speech) against the final WER, on the same audio. A large gap means the transcript is rewritten after it is first shown; a small gap means partials are already close to final.

*AA AgentTalk streaming rows, 37 ranked models with both values. Source: Artificial Analysis (artificialanalysis.ai); internal use only. [B, AA]*

Smallest gaps (stable partials):

| Rank | Model | Final WER, % | First-partial WER, % | Gap, pp | Benchmark ids |
|---|---|---|---|---|---|
| 37 | Modulate Velma-2 STT Streaming English v2 | 3.92 | 3.89 | -0.04 | B-WS03-1147, B-WS03-1151 |
| 25 | Amazon Transcribe | 4.03 | 4.01 | -0.02 | B-WS03-1219, B-WS03-1223 |
| 8 | Universal-3.6 Pro Realtime | 2.80 | 2.80 | +0.00 | B-WS03-823, B-WS03-827 |
| 16 | MAI-Transcribe-2-Streaming | 2.27 | 2.27 | +0.00 | B-WS03-553, B-WS03-557 |
| 7 | Zoom Scribe English (zoom-scribe-en) | 3.03 | 3.03 | +0.00 | B-WS03-877, B-WS03-881 |
| 39 | StepAudio 2.5 ASR | 4.20 | 4.20 | +0.01 | B-WS03-1309, B-WS03-1313 |
| 4 | Rumble-2 | 2.23 | 2.24 | +0.01 | B-WS03-625, B-WS03-629 |
| 18 | Scribe v2 Realtime | 2.84 | 2.85 | +0.01 | B-WS03-841, B-WS03-845 |
| 11 | Scribe v3 Live | 2.91 | 2.94 | +0.03 | B-WS03-607, B-WS03-611 |

Largest gaps (rewrite-prone partials):

| Rank | Model | Final WER, % | First-partial WER, % | Gap, pp | Benchmark ids |
|---|---|---|---|---|---|
| 35 | Qwen3-ASR-Flash-Realtime | 2.47 | 11.40 | +8.93 | B-WS03-859, B-WS03-863 |
| 13 | Zoom Scribe Pro v2.1 | 1.94 | 6.45 | +4.51 | B-WS03-535, B-WS03-539 |
| 47 | Voxtral Mini Transcribe Realtime 3 | 3.33 | 7.14 | +3.81 | B-WS03-751, B-WS03-755 |
| 33 | Voxtral Mini 4B Realtime 2602 | 4.30 | 7.24 | +2.94 | B-WS03-1057, B-WS03-1061 |
| 40 | GPT-Realtime-Whisper | 3.85 | 6.12 | +2.26 | B-WS03-1183, B-WS03-1187 |
| 46 | Rev Reverb ASR | 8.58 | 10.67 | +2.09 | B-WS03-1489, B-WS03-1493 |
| 41 | GPT-Live-Transcribe | 2.81 | 4.71 | +1.90 | B-WS03-913, B-WS03-917 |
| 34 | Gradium Speech-to-Text | 7.45 | 8.93 | +1.48 | B-WS03-1363, B-WS03-1367 |

Documented mechanisms behind these numbers (vendor documentation, Tier C):

| Vendor | What is documented | Implication |
|---|---|---|
| Amazon Transcribe | Partial results carry `IsPartial`; words may be revised until the segment ends. Stabilisation (low, medium, high) restricts changes to the last few words, returns text faster and may reduce accuracy | Pick the stability level, not just the model, when text drives a UI |
| Speechmatics | Partials are typically returned in under 500 ms, are usually 10–25% less accurate than finals, and their confidence field "has no meaning" | Do not threshold on partial confidence |
| Microsoft Azure Speech | Post-stream refinement replaces the final with a second-pass result | The final can differ from what was shown |
| MAI-Transcribe-2-Streaming | `delta` events are finalised text and `intermediate` events are a provisional suffix | A clean split between committed and provisional text |
| Modulate Velma-2 | Partials arrive about every 1.5 s and the last few words, casing and punctuation can change; speaker labels are fixed at finalisation and never revised | Labels are late but stable |
| Krisp Realtime STT for Humans | Diarization frames carry committed segments that never change and provisional segments that replace earlier ones | Two-state labels are explicit |
| ElevenLabs Scribe v3 Live | Diarization adds draft speaker ids to partials | Do not treat partial speaker ids as final |
| AssemblyAI | Speaker labels are final at turn end (SpeakerRevision messages removed 2026-11-13) | Labels are late but stable |
| Alebex | Each partial re-transcribes the whole utterance | Expect whole-utterance rewrites |

**Meeting implication.** Show partials as provisional text; run summarisation, action-item extraction and search indexing only on finals; and expect a speaker label to change on a partial until the vendor says it is committed.

### 1.4 Endpointing

Endpointing decides when an utterance is final. The ranked models use four designs:

| Design | Ranked examples (documented) | Meeting implication |
|---|---|---|
| Server-side VAD or turn model | Alibaba (server VAD, 800 ms silence by default), Lokutor (about 0.7 s, 0.3 s semantic), Gradium (semantic VAD), Alebex (separate vad messages), Muse (ENDPOINTING mode), AirCaps (end-of-turn presets), Krisp (end-of-turn events), Rumble-2 (Turns endpoint) | Tuned for one speaker waiting for a reply. Meetings have pauses, back-channels and overlap, so thresholds need testing |
| Client-driven commit or finalize | MAI-Transcribe-2-Streaming (client commit, no server turn detection), GPT-Live-Transcribe (turn detection null, client commits), Scribe v3 Live (manual commit by default), Saidwire (client Finalize), Alibaba manual mode | The application owns turn logic and must run its own VAD |
| Pause or speaker-change segments with a latency dial | Amazon Transcribe (segments split on a pause or speaker change), Speechmatics (`max_delay` 0.7–4 s, flexible or fixed mode) | Predictable; latency is a setting |
| None | Rime STT (no end-of-speech detection; one utterance per stream, 120 s) | Needs client chunking for meetings |

The catalogue notes that Krisp's agents model finals trail speech by about 2.4 s except at turn ends and is built for voice-agent turns, so it is unsuited to long meeting transcription. No evaluator measures endpointing error (cut-off or merged speakers) on multi-speaker audio; this is an evidence gap for the benchmark protocol in 07c.

### 1.5 Streaming diarization and speaker labels

The attribution criterion combines the documented streaming speaker-label capability (the `attribution-stream` table: 0 none, 2 speaker-change markers only, 4 stable labels with limits, 6 documented for 8 or more speakers or a stated `max_speakers`, official documentation only) with measured live diarization quality where an evaluator has it. The measured part comes only from AssemblyAI's own benchmark (S-WS05-028).

- **Counts (48 ranked cloud models):** 25 score 0, 1 scores 2 (Rev Reverb), 19 score 4, 3 score 6. Two of the top 10 (AirCaps AI Live-1, Gemini Transcribe Live 1) score 0.
- **Batch diarization does not carry over to live.** Gemini 3.5 Transcribe diarizes up to 8 speakers in file mode but documents live diarization as "Not Supported". Chirp 3's StreamingRecognize returns `INVALID_ARGUMENT` when diarization is set. ElevenLabs supports it only on `scribe_v3_live`; Voxtral 4B Realtime does not accept the `diarize` parameter; Sprag's labels are REST-only; Lokutor's are batch-only; OpenAI's Realtime transcription does not support them.
- **Labels are session-scoped.** Muse, Rumble-2, Krisp and Modulate document labels that are stable only within one session or connection, so a long meeting split across sessions needs label reconciliation (Muse sessions end at 60 min with no resume token). Soniox warns that live attribution is less accurate than async and may show temporary speaker switches.

Measured live diarization quality exists in one place: AssemblyAI's vendor-run benchmark of real-time systems (mean DER over CALLHOME, AMI, DiPCo and NOTSOFAR; collar and overlap treatment undisclosed; competitor-run, Tier C, S-WS05-028). Rows for services outside this programme's scope are omitted.

| Real-time system | Mean DER, % | Mean cpWER, % | NOTSOFAR DER, % | Note |
|---|---|---|---|---|
| Meta Muse Voice Transcribe | 14.51 | 24.23 | 7.34 | Turn-level timestamps; run 2026-09-03 to 09-15 |
| AssemblyAI Universal-3.6 Pro Realtime | 16.68 | 30.92 | 12.09 | Previous generation; STT-3.7-Realtime not benchmarked |
| Reson8 default realtime system | 16.72 | 34.32 | 18.98 | 4-speaker cap in that run; mapped to Resonant-1 with medium confidence |
| Azure Realtime STT | 20.43 | 40.95 | 19.19 | |
| Speechmatics Enhanced RT | 22.16 | 37.14 | 25.74 | |
| Speechmatics Standard RT | 25.71 | 48.85 | 31.47 | Not ranked on C1 (coverage 35%) |
| AWS Transcribe Streaming | 27.48 | 46.07 | 23.79 | |
| Soniox Realtime (presumably stt-rt-v5) | 31.77 | 42.78 | 33.76 | Deprecated; run 2026-09-21 to 09-23 |
| Smallest Pulse | 41.35 | 53.34 | 27.87 | |

The table is from WS05 §4.4.2 (06a has the detail). It is Tier C and competitor-run: AssemblyAI ranks second in its own table. No independent live DER or label-flip rate exists for any cloud model.

**Local streaming diarization.** None of the seven ranked local models emits speaker labels. Documented routes are add-ons: the Moonshine Voice library's opt-in `identify_speakers` (pyannote community-1 segmentation and embeddings with streaming VBx clustering; spans inside a re-clustering window of 120 s "can move, merge, split, or change speaker"), and NVIDIA's separate streaming diarizers paired with Nemotron ASR (eight-speaker Sortformer-type models). WS05 §4.3 records developer-reported streaming DER on AMI SDM of 12.95 at 0.32 s for Nemotron 3 Diarization (8 speakers; references labelled 'FA' in WS05, a convention that favours it; Tier B developer evidence) and about 21–22 at 1.04 s for Streaming Sortformer v2.1 (4 speakers); 06a has the detail and caveats. Any pairing with an ASR from this section is a **proposed architecture, untested by this programme** (see 06b). Open items: the Sortformer weight licence is contradictory across sources (WS08 COM-F07, unresolved), NVIDIA licence labelling for Nemotron records has drifted between pages (Nemotron NIM page footer names OpenMDW-1.1), and pyannote 4.x loads with default telemetry that must be disabled for no-egress use (not verified for the Moonshine Voice path).

## 2. Leaderboard C1 — Cloud real-time

**Eligibility.** A model enters the board when it is a dedicated ASR model, an audio LLM or an ASR-plus-diarization service, is deployed as a cloud API or cloud-hosted open-weight model, and has native streaming; retired models are excluded. It is ranked when its identity is `official-verified`, its coverage is at least 70% of the board's weight, and it has evidence for both required criteria (accuracy and latency). The unit is the underlying model, not the hosting route. Deprecated models may rank because they are callable today, and each is marked with its shutdown date (2.3). Missing evidence is "unknown", never zero: the score is renormalised over the criteria that have evidence, and coverage and confidence say how much that is. Weights R1: accuracy 25%, attribution 10%, latency 30%, robustness 10%, cost 10%, integration 15% (H0 differs: attribution 20%, cost 5%, integration 10%). **A rank here measures suitability for streaming under those weights. It is not a recommendation.**

### 2.1 Generated ranking

### Leaderboard C1 — Cloud real-time (streaming) transcription — generated ranking (`cloud-realtime`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: accuracy 25%, attribution 10%, latency 30%, robustness 10%, cost 10%, integration 15% · Spearman ρ(H0, R1) = 0.976

**Target:** Leaderboard C, cloud part (spec §13: top 10 real-time) — 48 models ranked — target met.

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | AirCaps AI Live-1 (`aircaps/aircaps-live-1`) | AirCaps AI | cloud-api | 7.59 | 100% | High (0.81) | 1–4 | 2 | latency 10.0 [B] B-WS03-3106;B-WS03-3107; accuracy 9.0 [A] B-WS03-2704; integration 7.0 [C] S-WS12ORPHB-001;S-WS12ORPHB-002;S-WS12O… | — | https://aircaps.ai/docs/llms.txt |
| 2 | Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) (`zoom/zoom-scribe-en-pro`) | Zoom | cloud-api | 7.45 | 90% | High (0.68) | 1–4 | 3 | latency 8.5 [B] B-WS03-3329;B-WS03-3330; accuracy 8.1 [B] B-WS03-3328; integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W… | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| 3 | Muse Voice Transcribe 1.0 (`meta/muse-voice-transcribe-1.0`) | Meta | cloud-api | 7.31 | 90% | High (0.68) | 1–5 | 6 | latency 7.0 [B, AA] B-WS03-650;B-WS03-3245;B-WS03-3246; accuracy 7.1 [B, AA] B-WS03-643;B-WS03-645;B-WS03-644;B-WS03…; integration 8.9 [C] S-WS01A-082;S-WS01A-084;S-WS01A-085;S-W… | — | https://dev.meta.ai/docs/speech-to-text |
| 4 | Rumble-2 (`reson8/rumble-2`) | Reson8 (Resonate Labs B.V., A… | cloud-api, local-server | 7.11 | 100% | High (0.78) | 3–6 | 4 | latency 7.4 [B, AA] B-WS03-632;B-WS03-3061;B-WS03-3062; accuracy 8.0 [B, AA] B-WS03-625;B-WS03-627;B-WS03-626;B-WS03…; integration 9.1 [C] S-WS11CLOUD4-013;S-WS11CLOUD4-015;S-WS1… | — | https://reson8.dev/ |
| 5 | Soniox STT real-time v5 (`soniox/stt-rt-v5`) | Soniox | cloud-api | 7.10 | 90% | High (0.68) | 2–10 | 10 | latency 9.2 [B, AA] B-WS03-1100;B-WS03-3301;B-WS03-3302; accuracy 4.9 [B, AA] B-WS03-1093;B-WS03-1095;B-WS03-1094;B-W…; integration 7.5 [C] S-WS01A-061;S-WS09-316;S-WS09-330;S-WS0… | deprecated: Deprecated - 'Will be removed Dec 15, 2026'. Af… | https://docs.soniox.com/stt/models |
| 6 | AssemblyAI-STT-3.7-Realtime-Agent (`assemblyai/assemblyai-stt-3-7-realtime-agent`) | AssemblyAI | cloud-api, local-server | 6.92 | 100% | High (0.78) | 5–9 | 7 | latency 7.5 [B, AA] B-WS03-740;B-WS03-3100;B-WS03-3101;B-WS…; accuracy 7.2 [B, AA] B-WS03-733;B-WS03-735;B-WS03-734;B-WS03…; integration 9.2 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS… | — | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 7 | Zoom Scribe English (zoom-scribe-en) (`zoom/zoom-scribe-en`) | Zoom | cloud-api | 6.76 | 100% | High (0.78) | 7–10 | 5 | latency 7.1 [B, AA] B-WS03-884;B-WS03-3046;B-WS03-3047;B-WS…; accuracy 6.5 [B, AA] B-WS03-877;B-WS03-879;B-WS03-878;B-WS03…; integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W… | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| 8 | Universal-3.6 Pro Realtime (`assemblyai/universal-3-6-pro`) | AssemblyAI | cloud-api | 6.73 | 100% | High (0.78) | 5–13 | 8 | latency 6.5 [B, AA] B-WS03-830;B-WS03-3055;B-WS03-3056;B-WS…; accuracy 6.5 [B, AA] B-WS03-823;B-WS03-825;B-WS03-824;B-WS03…; integration 9.2 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS… | — | https://www.assemblyai.com/docs/getting-started/models |
| 9 | Gemini Transcribe Live 1 (`google/gemini-transcribe-live-1`) | Google | cloud-api | 6.66 | 90% | High (0.68) | 5–14 | 1 | accuracy 8.6 [B, AA] B-WS03-571;B-WS03-573;B-WS03-572;B-WS03…; latency 6.4 [B, AA] B-WS03-578;B-WS03-3350;B-WS03-3351; integration 10.0 [C] S-WS01A-044;S-WS01A-103;S-WS01A-104;S-W… | — | https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |
| 10 | Zoom Scribe Multilingual (zoom-scribe-multilingual) (`zoom/zoom-scribe-multilingual`) | Zoom | cloud-api | 6.60 | 90% | High (0.68) | 7–14 | 11 | latency 8.6 [B] B-WS03-3336;B-WS03-3337; integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; accuracy 4.9 [B] B-WS03-3335 | — | https://developers.zoom.us/docs/ai-services/scribe.md |
| 11 | Scribe v3 Live (`elevenlabs/scribe_v3_live`) | ElevenLabs | cloud-api | 6.57 | 100% | High (0.78) | 6–13 | 13 | accuracy 8.1 [B, AA] B-WS03-607;B-WS03-609;B-WS03-608;B-WS03…; latency 6.3 [B, AA] B-WS03-614;B-WS03-3094;B-WS03-3095; integration 9.0 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W… | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 12 | Rime STT (Rime speech-to-text) (`rime/stt`) | Rime Labs | cloud-api | 6.36 | 90% | High (0.68) | 5–19 | 12 | latency 9.9 [B] B-WS03-3273;B-WS03-3274; integration 8.0 [C] S-WS12ORPHA-023;S-WS12ORPHA-024;S-WS12O…; accuracy 3.2 [B] B-WS03-3272 | — | https://docs.rime.ai/docs/speech-to-text.md |
| 13 | Zoom Scribe Pro v2.1 (English; product name 'Scribe API Pro High-Accuracy') (`zoom/zoom-scribe-en-pro-v2.1`) | Zoom | cloud-api | 6.15 | 100% | High (0.78) | 9–23 | 9 | accuracy 8.3 [B, AA] B-WS03-535;B-WS03-537;B-WS03-536;B-WS03…; integration 8.9 [C] S-WS01A-087;S-WS01A-088;S-WS01A-089;S-W…; robustness 10.0 [A] B-WS03-2805;B-WS03-2839;B-WS03-2873;B-W… | — | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |
| 14 | Nari Labs Qwen3-ASR Fast (hosted, qwen3-asr-fast) (`nari/qwen3-asr-fast`) | Nari Labs (serving); underlyi… | cloud-hosted-open-weight | 6.02 | 100% | High (0.81) | 12–22 | 14 | latency 7.1 [B] B-WS03-3049;B-WS03-3050; accuracy 7.5 [A] B-WS03-2709; integration 5.0 [C] S-WS11CLOUD7-001;S-WS11CLOUD7-002;S-WS1… | — | https://docs.narilabs.com/transcribe-audio |
| 15 | Soniox STT real-time v6 (`soniox/stt-rt-v6`) | Soniox | cloud-api | 6.02 | 100% | High (0.78) | 12–19 | 15 | latency 6.1 [B, AA] B-WS03-1118;B-WS03-3082;B-WS03-3083;B-W…; integration 10.0 [C] S-WS01A-061;S-WS01A-062;S-WS09-316;S-WS…; accuracy 4.8 [B, AA] B-WS03-1111;B-WS03-1113;B-WS03-1112;B-W… | — | https://docs.soniox.com/stt/models |
| 16 | MAI-Transcribe-2-Streaming (`microsoft/mai-transcribe-2-streaming`) | Microsoft (Microsoft AI) | cloud-api | 5.99 | 80% | Medium (0.62) | 9–25 | prov. | accuracy 9.2 [B, AA] B-WS03-553;B-WS03-555;B-WS03-554;B-WS03…; latency 6.2 [B, AA] B-WS03-560; integration 4.3 [C] S-WS01A-096;S-WS03-049;S-WS11CLOUD5B-02… | preview | https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule |
| 17 | Universal-Streaming English (`assemblyai/universal-streaming-english`) | AssemblyAI | cloud-api | 5.90 | 100% | High (0.78) | 11–24 | prov. | latency 10.0 [B, AA] B-WS03-1460; integration 7.5 [C] S-WS01A-033;S-WS01A-039;S-WS03-045;S-WS…; accuracy 2.8 [B, AA] B-WS03-1453;B-WS03-1455;B-WS03-1454;B-W… | deprecated: Deprecated 2026-11-17; tentative retirement 202… | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 18 | Scribe v2 Realtime (`elevenlabs/scribe_v2_realtime`) | ElevenLabs | cloud-api | 5.88 | 100% | High (0.78) | 14–22 | 17 | latency 7.2 [B, AA] B-WS03-848;B-WS03-2965;B-WS03-2966;B-WS…; accuracy 6.0 [B, AA] B-WS03-841;B-WS03-843;B-WS03-842;B-WS03…; integration 9.0 [C] S-WS01A-056;S-WS01A-057;S-WS01A-058;S-W… | — | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 19 | Resonant-1 (`reson8/resonant-1`) | Reson8 (Resonate Labs B.V., A… | cloud-api | 5.77 | 90% | High (0.72) | 13–25 | 16 | accuracy 6.7 [B, AA] B-WS03-715;B-WS03-717;B-WS03-716;B-WS03…; integration 8.2 [C] S-WS11CLOUD4-013;S-WS11CLOUD4-015;S-WS1…; latency 3.7 [B, AA] B-WS03-722;B-WS03-3037;B-WS03-3038 | deprecated: Models page: 'Resonant-1 is deprecated. It keep… | https://reson8.dev/ |
| 20 | Speechmatics Linden 1 (Agent STT) (`speechmatics/linden-1`) | Speechmatics (UK) | cloud-api | 5.75 | 100% | High (0.78) | 14–23 | 18 | latency 5.7 [B, AA] B-WS03-1046;B-WS03-2986;B-WS03-2987;B-W…; integration 10.0 [C] S-WS01B-002;S-WS01B-003;S-WS01B-005;S-W…; accuracy 5.0 [B, AA] B-WS03-1039;B-WS03-1041;B-WS03-1040;B-W… | unknown | https://docs.speechmatics.com/speech-to-text/models.md |
| 21 | Pulse STT (`smallest/pulse`) | Smallest AI (Smallest, Inc.;… | cloud-api | 5.65 | 100% | High (0.78) | 17–24 | 22 | latency 6.5 [B, AA] B-WS03-1208;B-WS03-3013;B-WS03-3014;B-W…; integration 9.2 [C] S-WS01B-099;S-WS01B-100;S-WS01B-102;S-W…; accuracy 4.4 [B, AA] B-WS03-1201;B-WS03-1203;B-WS03-1202;B-W… | — | https://docs.smallest.ai/model-cards/speech-to-text/pulse |
| 22 | Saidwire Wire-1 (saidwire-en, build 2026-10-30) (`saidwire/saidwire-en-2026-10-30`) | Saidwire LLC (Kansas City, Mi… | cloud-api | 5.59 | 100% | High (0.81) | 15–27 | 19 | latency 9.3 [B] B-WS03-3088;B-WS03-3089; integration 6.7 [C] S-WS12ORPHA-018;S-WS12ORPHA-019;S-WS12O…; accuracy 3.8 [A] B-WS03-2727 | — | https://saidwire.com/llms.txt |
| 23 | Ink Preview (`cartesia/ink-preview`) | Cartesia | cloud-api | 5.51 | 90% | High (0.68) | 17–27 | prov. | latency 6.8 [B, AA] B-WS03-668; accuracy 7.0 [B, AA] B-WS03-661;B-WS03-663;B-WS03-662;B-WS03…; integration 6.4 [C] S-WS01A-065;S-WS01A-067;S-WS13TABT18-00… | preview | https://docs.cartesia.ai/build-with-cartesia/stt-models |
| 24 | Ink 2 (`cartesia/ink-2`) | Cartesia | cloud-api | 5.37 | 100% | High (0.78) | 20–27 | 23 | latency 6.7 [B, AA] B-WS03-686;B-WS03-3019;B-WS03-3020;B-WS…; accuracy 6.5 [B, AA] B-WS03-679;B-WS03-681;B-WS03-680;B-WS03…; integration 8.2 [C] S-WS01A-065;S-WS01A-067;S-WS13TABT18-00… | — | https://docs.cartesia.ai/build-with-cartesia/stt-models |
| 25 | Amazon Transcribe (standard; batch, streaming, sync; Call Analytics variant) (`amazon/transcribe`) | Amazon Web Services | cloud-api | 5.37 | 100% | High (0.74) | 18–26 | 21 | latency 4.9 [B, AA] B-WS03-1226;B-WS03-3189;B-WS03-3190; integration 8.3 [C] S-WS01A-051;S-WS01A-053;S-WS01A-054;S-W…; accuracy 4.3 [B, AA] B-WS03-1219;B-WS03-1221;B-WS03-1220;B-W… | — | https://docs.aws.amazon.com/transcribe/latest/dg/what-is.html |
| 26 | Azure Speech standard speech-to-text ('Azure Transcribe' base models) (`microsoft/azure-transcribe`) | Microsoft | cloud-api, local-server | 5.15 | 100% | High (0.74) | 20–29 | 20 | integration 10.0 [C] S-WS01A-022;S-WS01A-023;S-WS01A-024;S-W…; latency 4.3 [B, AA] B-WS03-1244;B-WS03-3196;B-WS03-3197; accuracy 4.1 [B, AA] B-WS03-1237;B-WS03-1239;B-WS03-1238;B-W… | — | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 27 | Speechmatics Enhanced (`speechmatics/enhanced`) | Speechmatics (UK) | cloud-api, local-server | 4.86 | 100% | High (0.74) | 23–33 | prov. | integration 9.2 [C] S-WS01B-002;S-WS01B-003;S-WS01B-004;S-W…; latency 3.6 [B, AA] B-WS03-1442; attribution 7.9 [C] S-WS01B-006;S-WS05-082;S-WS01B-003;B-WS… | — | https://docs.speechmatics.com/speech-to-text/models.md |
| 28 | Sprag Rhythm (`sprag/rhythm`) | Sprag | cloud-api | 4.77 | 90% | High (0.68) | 23–35 | prov. | latency 7.7 [B, AA] B-WS03-1514; cost 8.2 [C] S-WS12ORPHA-004;S-WS13TABT35-002; integration 4.5 [C] S-WS12ORPHA-001;S-WS12ORPHA-002;S-WS12O… | — | https://sprag.ai/models/rhythm.md |
| 29 | Cloud Speech-to-Text latest_long (V2 table name: long) (`google/latest-long`) | Google | cloud-api | 4.73 | 90% | High (0.68) | 25–35 | 24 | latency 6.6 [B] B-WS03-3231;B-WS03-3232; integration 9.2 [C] S-WS01A-048;S-WS09-327;S-WS11CLOUD2B-01…; attribution 4.0 [C] S-WS11CLOUD2B-025;S-WS11CLOUD2B-021;S-W… | — | https://cloud.google.com/speech-to-text/docs/transcription-model |
| 30 | GPT-4o Transcribe (`openai/gpt-4o-transcribe`) | OpenAI | cloud-api | 4.65 | 90% | High (0.68) | 27–34 | 26 | latency 6.6 [B] B-WS03-3259;B-WS03-3260; integration 8.3 [C] S-WS01A-001;S-WS01A-004;S-WS01A-005;S-W…; robustness 5.4 [C] B-WS03-3870;B-WS03-4183;B-WS03-4296;B-W… | deprecated: OpenAI notice 2026-08-26; shutdown 2027-02-26;… | https://developers.openai.com/api/docs/deprecations |
| 31 | Gemini 3.5 Transcribe (+ Live variant) (`google/gemini-3.5-transcribe`) | Google | cloud-api | 4.65 | 100% | High (0.78) | 27–33 | 25 | integration 9.1 [C] S-WS01A-042;S-WS01A-045;S-WS01A-103;S-W…; latency 4.4 [B, AA] B-WS03-956;B-WS03-3040;B-WS03-3041;B-WS…; accuracy 5.2 [B, AA] B-WS03-949;B-WS03-951;B-WS03-950;B-WS03… | — | https://aistudio.google.com/docs/models |
| 32 | Krisp Realtime STT for Agents v1 (`krisp/krisp-realtime-stt-agents-v1`) | Krisp | cloud-api | 4.48 | 90% | High (0.76) | 28–35 | 27 | latency 6.1 [B] B-WS03-3070;B-WS03-3071; accuracy 4.5 [A] B-WS03-2725; integration 5.5 [C] S-WS11CLOUD6-023;S-WS11CLOUD6-025;S-WS1… | beta | https://developers-docs.krisp.ai/docs/realtime-stt |
| 33 | Voxtral Mini 4B Realtime 2602 (`mistralai/voxtral-mini-4b-realtime-2602`) | Mistral AI (France) | cloud-api, local-server, local-desktop, cloud-hosted-open-weight | 4.45 | 90% | High (0.68) | 29–33 | 28 | latency 4.9 [B, AA] B-WS03-1064;B-WS03-3252;B-WS03-3253; accuracy 4.4 [B, AA] B-WS03-1057;B-WS03-1059;B-WS03-1058;B-W…; integration 6.7 [C] S-WS01B-031;S-WS01B-043;S-WS01B-044;S-W… | — | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-26-02/llms.txt |
| 34 | Gradium Speech-to-Text (model_name "default") (`gradium/default`) | Gradium (Paris, France; Kyuta… | cloud-api | 4.15 | 100% | High (0.78) | 32–38 | 29 | latency 4.9 [B, AA] B-WS03-1370;B-WS03-2992;B-WS03-2993;B-W…; integration 9.2 [C] S-WS01B-087;S-WS01B-088;S-WS01B-089;S-W…; accuracy 2.7 [B, AA] B-WS03-1363;B-WS03-1365;B-WS03-1364;B-W… | — | https://docs.gradium.ai/guides/speech-to-text-overview |
| 35 | Qwen3-ASR-Flash-Realtime (`alibaba/qwen3-asr-flash-realtime`) | Alibaba Cloud (Qwen) - China | cloud-api | 4.03 | 90% | High (0.68) | 32–36 | prov. | accuracy 4.7 [B, AA] B-WS03-859;B-WS03-861;B-WS03-860;B-WS03…; integration 7.5 [C] S-WS01B-052;S-WS01B-158;S-WS01B-163;S-W…; latency 2.9 [B, AA] B-WS03-866 | deprecated: Alibaba 'Model decommissioning policy' (updated… | https://www.alibabacloud.com/help/en/model-studio/real-time-speech-recognition-user-guide |
| 36 | Yoob-ASR-Turbo v1 (`yoob/yoob-asr-turbo-v1`) | Yoob | cloud-api | 3.85 | 90% | High (0.68) | 34–39 | prov. | accuracy 5.2 [B, AA] B-WS03-1129;B-WS03-1131;B-WS03-1130;B-W…; latency 3.2 [B, AA] B-WS03-1136; integration 5.5 [C] S-WS12ORPHA-007;S-WS12ORPHA-008;S-WS13T… | — | https://app.yoob.com/public/docs/speech-to-text |
| 37 | Modulate Velma-2 STT Streaming English v2 (English Fast Transcription, streaming) (`modulate/velma-2-stt-streaming-english-v2`) | Modulate | cloud-api | 3.80 | 80% | Medium (0.62) | 32–40 | prov. | accuracy 4.9 [B, AA] B-WS03-1147;B-WS03-1149;B-WS03-1148;B-W…; integration 6.2 [C] S-WS11CLOUD6-013;S-WS11CLOUD6-014;S-WS1…; latency 1.6 [B, AA] B-WS03-1154 | deprecated: Deprecated: works unchanged until 2027-05-24, t… | https://docs.modulate.ai/get-started/stt |
| 38 | Lokutor Conv 2.0 (`lokutor/conv-2.0`) | Lokutor (Hashing Works S.L.L.… | cloud-api | 3.77 | 90% | High (0.68) | 33–42 | prov. | integration 8.3 [C] S-WS11CLOUD6-001;S-WS11CLOUD6-002;S-WS1…; cost 8.5 [C] S-WS11CLOUD6-006;S-WS11CLOUD6-012;S-WS1…; accuracy 2.9 [B, AA] B-WS03-1417;B-WS03-1419;B-WS03-1418;B-W… | — | https://docs.lokutor.com/sdk/stt |
| 39 | StepAudio 2.5 ASR (`stepfun/stepaudio-2.5-asr`) | StepFun (Shanghai, China) | cloud-api | 3.63 | 90% | High (0.68) | 37–44 | prov. | latency 3.9 [B, AA] B-WS03-1316; accuracy 3.8 [B, AA] B-WS03-1309;B-WS03-1311;B-WS03-1310;B-W…; integration 5.0 [C] S-WS01B-112;S-WS01B-113;S-WS01B-114;S-W… | unknown | https://platform.stepfun.ai/docs/en/guides/models/audio |
| 40 | GPT-Realtime-Whisper (`openai/gpt-realtime-whisper`) | OpenAI | cloud-api | 3.62 | 100% | High (0.78) | 36–42 | 30 | integration 9.1 [C] S-WS01A-004;S-WS01A-005;S-WS01A-007;S-W…; accuracy 4.2 [B, AA] B-WS03-1183;B-WS03-1185;B-WS03-1184;B-W…; latency 2.9 [B, AA] B-WS03-1190;B-WS03-2971;B-WS03-2972;B-W… | — | https://developers.openai.com/api/docs/changelog |
| 41 | GPT-Live-Transcribe (`openai/gpt-live-transcribe`) | OpenAI | cloud-api | 3.40 | 90% | High (0.68) | 37–44 | prov. | integration 9.1 [C] S-WS01A-003;S-WS01A-004;S-WS01A-005;S-W…; accuracy 5.3 [B, AA] B-WS03-913;B-WS03-915;B-WS03-914;B-WS03…; latency 0.9 [B, AA] B-WS03-920 | — | https://developers.openai.com/api/docs/models/gpt-live-transcribe |
| 42 | Alebex STT (streaming speech-to-text) (`alebex/alebex-stt-realtime`) | ALEBEX AI Corp. (Vancouver, B… | cloud-api | 3.40 | 90% | High (0.68) | 37–47 | prov. | accuracy 5.7 [B, AA] B-WS03-931;B-WS03-933;B-WS03-932;B-WS03…; cost 7.5 [C] S-WS11CLOUD5B-036;S-WS11CLOUD5B-035; integration 3.8 [C] S-WS11CLOUD5B-034;S-WS11CLOUD5B-035;S-W… | — | https://www.alebex.ai/models-speech-to-text |
| 43 | Krisp Realtime STT for Humans v1 (`krisp/krisp-realtime-stt-humans-v1`) | Krisp | cloud-api | 3.14 | 90% | High (0.76) | 41–47 | 32 | integration 5.5 [C] S-WS11CLOUD6-023;S-WS11CLOUD6-024;S-WS1…; accuracy 2.9 [A] B-WS03-2731; latency 2.3 [B] B-WS03-3076;B-WS03-3077 | beta | https://developers-docs.krisp.ai/docs/realtime-stt |
| 44 | Chirp 3: Transcription (Cloud Speech-to-Text V2) (`google/chirp_3`) | Google | cloud-api | 3.12 | 100% | High (0.78) | 42–46 | 31 | integration 9.1 [C] S-WS01A-048;S-WS01A-102;S-WS05-047;S-WS…; accuracy 5.1 [B, AA] B-WS03-1165;B-WS03-1167;B-WS03-1166;B-W…; robustness 3.4 [A] B-WS03-2825;B-WS03-2859;B-WS03-2885;B-W… | — | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 45 | Chirp 2 (Cloud Speech-to-Text V2) (`google/chirp_2`) | Google | cloud-api | 3.09 | 100% | High (0.81) | 41–47 | 33 | integration 10.0 [C] S-WS01A-048;S-WS01A-101;S-WS01A-102;S-W…; accuracy 4.7 [A] B-WS03-2723; robustness 2.6 [A] B-WS03-2823;B-WS03-2856;B-WS03-2889;B-W… | — | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 46 | Rev Reverb ASR (Rev.ai 'machine' transcriber) (`rev/reverb`) | Rev | cloud-api | 2.98 | 80% | Medium (0.62) | 42–48 | prov. | integration 8.3 [C] S-WS01A-070;S-WS01A-073;S-WS09-318;S-WS…; accuracy 2.2 [B, AA] B-WS03-1489;B-WS03-1491;B-WS03-1490;B-W…; latency 1.3 [B, AA] B-WS03-1496 | — | https://docs.rev.ai/api/asynchronous/ |
| 47 | Voxtral Mini Transcribe Realtime 3 (`mistralai/voxtral-mini-transcribe-realtime-3-0`) | Mistral AI (France) | cloud-api | 2.95 | 90% | High (0.68) | 40–48 | prov. | accuracy 6.1 [B, AA] B-WS03-751;B-WS03-753;B-WS03-752;B-WS03…; attribution 4.0 [C] S-WS13TABT13-001;S-WS01B-180;S-WS01B-040; integration 2.5 [C] S-WS01B-029;S-WS01B-034;S-WS01B-041;S-W… | preview | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-3-0/llms.txt |
| 48 | Gladia Solaria-1 (`gladia/solaria-1`) | Gladia (France) | cloud-api | 2.80 | 100% | High (0.78) | 45–48 | 34 | integration 9.1 [C] S-WS01B-016;S-WS01B-017;S-WS01B-018;S-W…; accuracy 2.9 [B, AA] B-WS03-1399;B-WS03-1401;B-WS03-1400;B-W…; cost 3.6 [C] S-WS01B-022;S-WS01B-001 | — | https://docs.gladia.io/chapters/introduction/models.md |

**Provisional — not ranked** (40): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| NVIDIA Nemotron 3.5 ASR Streaming 0.6B (multilingual) (`nvidia/nemotron-3.5-asr-streaming-0.6b`) | 8.13 | 35% | no evidence for required criterion latency |
| NVIDIA Parakeet CTC 1.1B ASR NIM (en-US, Riva ASR set 6.0) (`nvidia/parakeet-ctc-1.1b-asr`) | 7.60 | 25% | no evidence for required criterion accuracy, latency |
| PolyAI Dialog Owl 1.0 (`polyai/dialog-owl-1.0`) | 7.46 | 35% | verification_status leaderboard-only (identity not confirmed on an official page) |
| Speechmatics Standard (`speechmatics/standard`) | 6.99 | 35% | no evidence for required criterion accuracy, latency |
| Trelis Streaming Transcription 1 (`trelis/streaming-transcription-1`) | 6.71 | 35% | no evidence for required criterion accuracy, latency |
| Seed ASR 2.0 / Doubao ASR 2.0 (streaming and file) (`bytedance/seed-asr-2.0`) | 6.52 | 35% | no evidence for required criterion accuracy, latency |
| Speechmatics Melia 1 (`speechmatics/melia-1`) | 6.18 | 35% | no evidence for required criterion accuracy, latency |
| AssemblyAI-STT-3.7-Realtime (`assemblyai/assemblyai-stt-3-7-realtime`) | 6.17 | 35% | no evidence for required criterion accuracy, latency |
| Speechmatics Oak 1 (medical multilingual) (`speechmatics/oak-1`) | 6.07 | 35% | no evidence for required criterion accuracy, latency |
| Qwen-Audio 3.1 ASR Flash (sync / filetrans / streaming / message) (`alibaba/qwen-audio-3.1-asr-flash`) | 6.00 | 25% | no evidence for required criterion accuracy, latency |
| Gnani Prisma v2.5 (`gnani/prisma-v2.5`) | 5.93 | 35% | no evidence for required criterion accuracy, latency |
| Gnani Prisma v3.0 (`gnani/prisma-v3.0`) | 5.93 | 35% | no evidence for required criterion accuracy, latency |
| Doubao ASR 1.0 (Volcengine big-model ASR 1.0; 'Doubao-ASR' in Qwen3-ASR report) (`bytedance/doubao-asr`) | 5.61 | 35% | no evidence for required criterion accuracy, latency |
| Paraformer v2 (file and realtime) (`alibaba/paraformer-v2`) | 5.60 | 35% | no evidence for required criterion accuracy, latency |
| Voicegain Kappa (`voicegain/kappa`) | 5.55 | 35% | no evidence for required criterion accuracy, latency |
| Ink Whisper (`cartesia/ink-whisper`) | 5.51 | 35% | no evidence for required criterion accuracy, latency |
| GPT-4o mini Transcribe (`openai/gpt-4o-mini-transcribe`) | 5.50 | 25% | no evidence for required criterion accuracy, latency |
| Munsit (Arabic STT) (`cntxt/munsit`) | 5.45 | 25% | no evidence for required criterion accuracy, latency |
| Munsit EN-AR (Arabic-English code-switching STT) (`cntxt/munsit-en-ar`) | 5.45 | 25% | no evidence for required criterion accuracy, latency |
| Fun-ASR-Realtime (snapshot 2026-02-28) (`alibaba/fun-asr-realtime-2026-02-28`) | 5.42 | 35% | no evidence for required criterion accuracy, latency |
| GPT-Transcribe (`openai/gpt-transcribe`) | 5.40 | 35% | no evidence for required criterion accuracy, latency |
| Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | 5.38 | 60% | no evidence for required criterion latency |
| Vulavula Transcribe (`lelapa/vulavula-transcribe`) | 5.33 | 25% | no evidence for required criterion accuracy, latency |
| IBM Watson Speech to Text - Large Speech Models (LSM) (`ibm/watson-stt-lsm`) | 5.26 | 35% | no evidence for required criterion accuracy, latency |
| Qwen-Audio 3.0 ASR Flash (sync / filetrans / streaming) (`alibaba/qwen-audio-3.0-asr-flash`) | 5.21 | 35% | no evidence for required criterion accuracy, latency |
| IBM Watson Speech to Text (service default model, no model parameter) (`ibm/watson-speech-to-text`) | 5.19 | 35% | no evidence for required criterion accuracy, latency |
| AmiVoice API (AmiVoice Cloud Platform) (`advanced-media/amivoice-api`) | 5.10 | 35% | no evidence for required criterion accuracy, latency |
| Fun-ASR (file, flash and realtime API) (`alibaba/fun-asr`) | 4.89 | 35% | no evidence for required criterion accuracy, latency |
| Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | 4.80 | 25% | no evidence for required criterion accuracy, latency |
| Cloud Speech-to-Text V1, model field unset (service auto-selected model; legacy 'default' family) (`google/speech-to-text`) | 4.71 | 45% | no evidence for required criterion accuracy, latency |
| LFM3-Audio-2B (`liquidai/lfm3-audio-2b`) | 4.50 | 25% | no evidence for required criterion accuracy, latency |
| Reverie Speech-to-Text (File, Batch, Streaming) (`reverie/stt`) | 4.14 | 35% | no evidence for required criterion accuracy, latency |
| Guava Daytona STT (`guava/daytona-stt`) | 3.85 | 35% | verification_status leaderboard-only (identity not confirmed on an official page) |
| NVIDIA Nemotron Speech Streaming EN 0.6B (Nemotron 3 ASR, English) (`nvidia/nemotron-speech-streaming-en-0.6b`) | 3.57 | 65% | coverage 65% < 70% |
| Tencent Cloud ASR large-model multilingual engine (16k_multi_lang) (`tencent/16k_multi_lang`) | 3.51 | 35% | no evidence for required criterion accuracy, latency |
| Tencent Cloud ASR large-model engine (16k_zh_large) (`tencent/16k_zh_large`) | 3.51 | 35% | no evidence for required criterion accuracy, latency |
| NAVER CLOVA Speech (`naver/clova-speech`) | 3.47 | 35% | no evidence for required criterion accuracy, latency |
| RTZR Sommers STT (`rtzr/sommers`) | 3.35 | 35% | no evidence for required criterion accuracy, latency |
| RTZR Whisper (Korean fine-tuned, multilingual) (`rtzr/whisper`) | 3.35 | 35% | no evidence for required criterion accuracy, latency |
| iFLYTEK Real-time ASR (global platform) (`iflytek/rtasr`) | 2.71 | 35% | no evidence for required criterion accuracy, latency |

**Evidence coverage by criterion (ranked models with a score):** accuracy 48/48, attribution 48/48, latency 48/48, robustness 28/48, cost 41/48, integration 48/48.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `assemblyai/assemblyai-stt-3-7-realtime-agent` 6→9 (cost-heavy); `assemblyai/universal-3-6-pro` 8→4 (H0); `assemblyai/universal-3-6-pro` 8→11 (cost-heavy); `google/gemini-transcribe-live-1` 9→12 (H0); `google/gemini-transcribe-live-1` 9→6 (accuracy-heavy); `zoom/zoom-scribe-multilingual` 10→13 (accuracy-heavy); `zoom/zoom-scribe-multilingual` 10→7 (latency-heavy); `elevenlabs/scribe_v3_live` 11→8 (accuracy-heavy); `elevenlabs/scribe_v3_live` 11→8 (cost-heavy); `rime/stt` 12→18 (H0); `rime/stt` 12→16 (accuracy-heavy); `rime/stt` 12→8 (latency-heavy); `rime/stt` 12→7 (cost-heavy); `zoom/zoom-scribe-en-pro-v2.1` 13→20 (latency-heavy); `nari/qwen3-asr-fast` 14→19 (H0); `soniox/stt-rt-v6` 15→18 (accuracy-heavy); `microsoft/mai-transcribe-2-streaming` 16→20 (H0); `microsoft/mai-transcribe-2-streaming` 16→11 (accuracy-heavy); `microsoft/mai-transcribe-2-streaming` 16→unranked (cost-heavy); `assemblyai/universal-streaming-english` 17→14 (H0); `assemblyai/universal-streaming-english` 17→22 (accuracy-heavy); `assemblyai/universal-streaming-english` 17→13 (latency-heavy); `elevenlabs/scribe_v2_realtime` 18→23 (H0); `reson8/resonant-1` 19→13 (H0); `reson8/resonant-1` 19→15 (accuracy-heavy) … (+41 more). Wide Dirichlet rank ranges (p95−p5 ≥ 5): `soniox/stt-rt-v5` (2–10), `assemblyai/universal-3-6-pro` (5–13), `google/gemini-transcribe-live-1` (5–14), `zoom/zoom-scribe-multilingual` (7–14), `elevenlabs/scribe_v3_live` (6–13), `rime/stt` (5–19), `zoom/zoom-scribe-en-pro-v2.1` (9–23), `nari/qwen3-asr-fast` (12–22), `soniox/stt-rt-v6` (12–19), `microsoft/mai-transcribe-2-streaming` (9–25), `assemblyai/universal-streaming-english` (11–24), `elevenlabs/scribe_v2_realtime` (14–22), `reson8/resonant-1` (13–25), `speechmatics/linden-1` (14–23), `smallest/pulse` (17–24), `saidwire/saidwire-en-2026-10-30` (15–27), `cartesia/ink-preview` (17–27), `cartesia/ink-2` (20–27), `amazon/transcribe` (18–26), `microsoft/azure-transcribe` (20–29).
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): rank changes of ≥3 places or loss of rank: `meta/muse-voice-transcribe-1.0` 3→6; `soniox/stt-rt-v5` 5→10; `google/gemini-transcribe-live-1` 9→1; `zoom/zoom-scribe-en-pro-v2.1` 13→9; `microsoft/mai-transcribe-2-streaming` 16→provisional; `assemblyai/universal-streaming-english` 17→provisional; `reson8/resonant-1` 19→16; `saidwire/saidwire-en-2026-10-30` 22→19; `cartesia/ink-preview` 23→provisional; `amazon/transcribe` 25→21; `microsoft/azure-transcribe` 26→20; `speechmatics/enhanced` 27→provisional; `sprag/rhythm` 28→provisional; `google/latest-long` 29→24; `openai/gpt-4o-transcribe` 30→26; `google/gemini-3.5-transcribe` 31→25; `krisp/krisp-realtime-stt-agents-v1` 32→27; `mistralai/voxtral-mini-4b-realtime-2602` 33→28; `gradium/default` 34→29; `alibaba/qwen3-asr-flash-realtime` 35→provisional; `yoob/yoob-asr-turbo-v1` 36→provisional; `modulate/velma-2-stt-streaming-english-v2` 37→provisional; `lokutor/conv-2.0` 38→provisional; `stepfun/stepaudio-2.5-asr` 39→provisional; `openai/gpt-realtime-whisper` 40→30; `openai/gpt-live-transcribe` 41→provisional; `alebex/alebex-stt-realtime` 42→provisional; `krisp/krisp-realtime-stt-humans-v1` 43→32; `google/chirp_3` 44→31; `google/chirp_2` 45→33 … (+3 more).

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

### 2.2 Per-model rationale, weakness and primary URL

Tier tags: [A] Coval open runner accuracy or WildASR; [B] Coval latency probe, Pipecat or Artificial Analysis; [C] vendor documentation or vendor-run benchmark; **AA** marks a figure from Artificial Analysis (internal use only). "Accuracy score" and "latency score" are the 0–10 sub-scores in `results.json`. Ranks and URLs are those of the generated table above.

*Contains Artificial Analysis rows. Source: Artificial Analysis (artificialanalysis.ai); internal use only.*

| Rank | Model | Why it ranks here (evidence, tier) | Main weakness | Primary URL |
|---|---|---|---|---|
| 1 | AirCaps AI Live-1 (`aircaps/aircaps-live-1`) | Fastest final in the Coval probe (p50 15 ms, p95 15.9 ms; one clip, n=47) [B] and 2nd of 34 on Coval's voice-agent WER set (1.0%) [A]; GA; $0.20/h | No speaker labels (a diarization request is refused); background voices suppressed by default; customer audio used for training by default; 1 concurrent session, 1 h cap; evidence from one evaluator only | https://aircaps.ai/docs/llms.txt |
| 2 | Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) (`zoom/zoom-scribe-en-pro`) | Pipecat semantic WER 0.43% (best in group 0.35%) and TTFS p50 391 / p95 586 ms [B]; live 'Speaker N' labels; 120-min sessions | English only; premium access, never auto-selected; accuracy rests on one group (Gemini-generated references, W10); Live partial results are a preview feature | https://developers.zoom.us/docs/ai-services/scribe.md |
| 3 | Muse Voice Transcribe 1.0 (`meta/muse-voice-transcribe-1.0`) | AA streaming time-to-final 163 ms, AgentTalk WER 2.74% [B, AA]; documented DIARIZATION mode; best vendor-run live DER (14.51) [C] | Turn-level timestamps only; sessions end at 60 min with no resume, labels session-scoped; Pipecat p95 1,106 ms; GA inferred, model page not re-read (HTTP 503) | https://dev.meta.ai/docs/speech-to-text |
| 4 | Rumble-2 (`reson8/rumble-2`) | AA streaming AgentTalk 2.23%, time-to-final 131 ms [B, AA]; Coval probe p50 28 ms [B]; live diarization up to 8 speakers; no hard session limit | Live labels only the dominant speaker per message; launched 2026-11-10 with no version pinning; price conflict unresolved (AA $1.34/h vs vendor EUR 0.16/0.24 per h); Coval's 'realtime-global' row is mapped to Rumble-2 by display label only | https://reson8.dev/ |
| 5 | Soniox STT real-time v5 (`soniox/stt-rt-v5`) | AA time-to-final 54 ms [B, AA]; Pipecat p50 282 ms [B]; live diarization up to 15 speakers; 300-min streams | Deprecated: removal 2026-12-15, then the id routes to stt-rt-v6; vendor-run live DER 31.77 (weak) [C]; AgentTalk WER 4.04% (accuracy score 4.9) | https://docs.soniox.com/stt/models |
| 6 | AssemblyAI-STT-3.7-Realtime-Agent (`assemblyai/assemblyai-stt-3-7-realtime-agent`) | AA AgentTalk 2.26% [B, AA]; Coval p50 52 ms [B]; WildASR far-field 1.6%, noise-gap 1.6% [A]; 3-h sessions | Released 2026-11-17, mostly vendor-run accuracy; live diarization is beta (max 10 speakers, overlap to one speaker, turns under ~1 s PENDING); $0.45/h | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 7 | Zoom Scribe English (zoom-scribe-en) (`zoom/zoom-scribe-en`) | Coval probe p50 45 ms [B]; WildASR 1.5-2.0% in all five conditions [A]; AA partial and final WER identical [B, AA]; live diarization | English only; no word timestamps in Live; AA time-to-final 205 ms; Pipecat p50 305 ms; price not verified (Zoom Build credits) | https://developers.zoom.us/docs/ai-services/scribe.md |
| 8 | Universal-3.6 Pro Realtime (`assemblyai/universal-3-6-pro`) | AA AgentTalk 2.80% with no partial-to-final gap [B, AA]; WildASR 1.4-2.0% [A]; Pipecat TTFS p50 308 ms | Previous generation, superseded by STT-3.7-Realtime at a lower price; Coval p50 89 ms; live diarization is beta; vendor-run evidence for diarization | https://www.assemblyai.com/docs/getting-started/models |
| 9 | Gemini Transcribe Live 1 (`google/gemini-transcribe-live-1`) | Best AA streaming WER on AgentTalk (1.68%) and VoxPopuli (1.54%) [B, AA]; integration score 10.0; rank 1 without AA | No streaming diarization (400 INVALID_ARGUMENT), no word timestamps, 10-min sessions; AA time-to-final 330 ms; Pipecat references are Gemini-generated (W10 same-family caveat); released 2026-12-10 | https://aistudio.google.com/docs/models/gemini-transcribe-live-1 |
| 10 | Zoom Scribe Multilingual (zoom-scribe-multilingual) (`zoom/zoom-scribe-multilingual`) | Pipecat TTFS p50 375 / p95 553 ms [B]; live diarization; 120-min sessions | Accuracy from one group (semantic WER 0.71% vs best 0.35%, accuracy score 4.9); 10 languages only; price not verified | https://developers.zoom.us/docs/ai-services/scribe.md |
| 11 | Scribe v3 Live (`elevenlabs/scribe_v3_live`) | AA time-to-final 81 ms, VoxPopuli 1.55% [B, AA]; Coval p50 71 ms [B]; the only ElevenLabs live model with diarization (draft labels on partials) | Weakest Coval robustness among the top 12 (clipping 6.6%, far-field 3.8%) [A]; maximum speakers not stated; labels begin as drafts | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 12 | Rime STT (Rime speech-to-text) (`rime/stt`) | Pipecat TTFS p50 257 / p95 294 ms (tight tail) [B]; GA; integration score 8.0 | Accuracy score 3.2 from one group (semantic WER 1.1%); no word timestamps, speaker labels or end-of-speech detection; one utterance per stream, 120 s cap; unversioned recognizer; SDKs alpha | https://docs.rime.ai/docs/speech-to-text.md |
| 13 | Zoom Scribe Pro v2.1 (`zoom/zoom-scribe-en-pro-v2.1`) | AA AgentTalk final WER 1.94% [B, AA]; best in all five Coval WildASR conditions (1.2-1.5%) [A]; Coval p50 107 ms [B] | AA time-to-final 660 ms; first partial 6.45% vs final 1.94% (large rewrite); the callable id may be the same as rank 2; no pinned versioned id | https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md |
| 14 | Nari Labs Qwen3-ASR Fast (`nari/qwen3-asr-fast`) | Coval pooled WER 1.2% [A]; probe p50 38 / p95 50 ms [B]; hosted open-weight model | No diarization; 36-s utterance cap (auto-finalised); streaming only, 16 kHz PCM16; underlying Qwen3-ASR size and revision undisclosed; integration score 5.0 | https://docs.narilabs.com/transcribe-audio |
| 15 | Soniox STT real-time v6 (`soniox/stt-rt-v6`) | AA time-to-final 80 ms [B, AA]; Pipecat p50 287 ms [B]; live diarization up to 15 speakers; 5-h sessions; GA | Coval p50 270 ms against AA 80 ms (unresolved); AgentTalk WER 3.71%; WildASR clipping 6.9% [A]; Soniox says live diarization may show temporary speaker switches | https://docs.soniox.com/stt/models |
| 16 | MAI-Transcribe-2-Streaming (`microsoft/mai-transcribe-2-streaming`) | Best AA Earnings22 streaming WER and near-zero partial-to-final gap [B, AA]; time-to-final 128 ms; delta and intermediate events | Public preview; Foundry schedule lists retirement 2026-12-04 (already past; status unclear); no diarization or timestamps; no official price; client must commit | https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule |
| 17 | Universal-Streaming English (`assemblyai/universal-streaming-english`) | Lowest AA time-to-final in the ranked set (34 ms) [B, AA]; small partial-to-final gap (0.18 pp) | Deprecated 2026-11-17, tentative retirement 2027-02-01; AgentTalk WER 6.91%; WildASR clipping 16.0% [A]; English only; not for new builds | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 18 | Scribe v2 Realtime (`elevenlabs/scribe_v2_realtime`) | Pipecat TTFS p50 275 / p95 292 ms [B]; AA time-to-final 141 ms; partial and final WER equal [B, AA] | Superseded by Scribe v3 Live; no diarization (diarize returns invalid_request); WildASR clipping 9.5% [A] | https://elevenlabs.io/docs/capabilities/speech-to-text |
| 19 | Resonant-1 (`reson8/resonant-1`) | AA VoxPopuli streaming 1.69% [B, AA]; live diarization up to 8 speakers (AssemblyAI's run saw a 4-speaker cap) | Deprecated, no removal date (use Rumble-2); AA time-to-final 278 ms, Coval p50 146 ms; no published price | https://reson8.dev/ |
| 20 | Speechmatics Linden 1 (Agent STT) (`speechmatics/linden-1`) | Live diarization documented with per-segment S1.. labels and a settable max_speakers (attribution 6/6); Pipecat p50 345 ms; 48-h sessions | AA AgentTalk 3.47%; Coval p50 216 ms; real-time only and voice-agent oriented; lifecycle unknown; introductory price | https://docs.speechmatics.com/speech-to-text/models.md |
| 21 | Pulse STT (`smallest/pulse`) | Pipecat TTFS p50 252 ms (best in group) [B]; live per-word speaker label with confidence on finals | Pipecat p95 732 ms; WildASR clipping 8.7% [A]; live diarization Enterprise-only and weakest vendor-run live DER (41.35) [C] | https://docs.smallest.ai/model-cards/speech-to-text/pulse |
| 22 | Saidwire Wire-1 (saidwire-en, build 2026-10-30) (`saidwire/saidwire-en-2026-10-30`) | Coval probe p50 18.5 / p95 22 ms [B]; 4-h streams; build pinned to 2026-10-30 | Coval pooled WER 2.4% (accuracy 3.8); no speaker labels; English only, mono; Coval sends Finalize itself, so ms-level finals depend on client turn detection; new vendor | https://saidwire.com/llms.txt |
| 23 | Ink Preview (`cartesia/ink-preview`) | AA time-to-final 105 ms, AgentTalk 2.85% [B, AA] | Preview; vendor says use Ink 2 for production; no diarization or speaker field | https://docs.cartesia.ai/build-with-cartesia/stt-models |
| 24 | Ink 2 (`cartesia/ink-2`) | Pipecat TTFS p50 264 / p95 285 ms [B]; AA AgentTalk 2.84% [B, AA] | 5 languages; no diarization; Coval p50 122 ms; cost score 2.4; WildASR clipping 7.6% [A] | https://docs.cartesia.ai/build-with-cartesia/stt-models |
| 25 | Amazon Transcribe (`amazon/transcribe`) | Live diarization up to 30 speakers (attribution 6/6); partial-result stabilisation setting; 8-h streams; GA | AA time-to-final 488 ms, Pipecat p50 736 ms; AgentTalk 4.03%; vendor-run live DER 27.48 [C]; 25 default concurrent streams; BYOK needs IAM credentials | https://docs.aws.amazon.com/transcribe/latest/dg/what-is.html |
| 26 | Azure Speech standard speech-to-text (`microsoft/azure-transcribe`) | Integration 10/10; real-time diarization (Guest-n labels, 240-min sessions); vendor-run live DER 20.43 [C] | AA time-to-final 625 ms, Pipecat p50 945 ms; real-time $1.00/h plus add-ons (about $1.30/h with diarization); diarization mono-only | https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe |
| 27 | Speechmatics Enhanced (`speechmatics/enhanced`) | Live diarization with settable max_speakers and speaker identification (attribution 6/6); 48-h sessions; tunable max_delay | AgentTalk 6.01%, VoxPopuli 9.20% (accuracy 3.0) [B, AA]; AA time-to-final 317 ms; highest list price of the Speechmatics tiers; vendor-run live DER 22.16 [C] | https://docs.speechmatics.com/speech-to-text/models.md |
| 28 | Sprag Rhythm (`sprag/rhythm`) | AA time-to-final 77 ms [B, AA]; low price (cost score 8.2) | AA streaming WER 15.58% AgentTalk and 17.77% Earnings22; speaker labels REST-only, none in realtime | https://sprag.ai/models/rhythm.md |
| 29 | Cloud Speech-to-Text latest_long (`google/latest-long`) | GA; integration 9.2; V1 documents diarization 'and Streaming' (en-US) | Accuracy 1.4 from one group (semantic WER 2.52%); Pipecat p50 798 ms; ~5-min streams need an endless-streaming pattern; older architecture, not maintained in V2 | https://cloud.google.com/speech-to-text/docs/transcription-model |
| 30 | GPT-4o Transcribe (`openai/gpt-4o-transcribe`) | Pipecat TTFS p50 782 / p95 1,058 ms [B]; integration 8.3 | Deprecated: shutdown 2027-02-26; semantic WER 2.05% (accuracy 1.7); no diarization or timestamps | https://developers.openai.com/api/docs/deprecations |
| 31 | Gemini 3.5 Transcribe (+ Live variant) (`google/gemini-3.5-transcribe`) | AA VoxPopuli streaming 1.76% [B, AA]; GA; integration 9.1 | Superseded by Gemini Transcribe Live 1; Coval p50 276 ms, AA time-to-final 395 ms; live diarization 'Not Supported' (file mode allows 8 speakers); 10-min live sessions | https://aistudio.google.com/docs/models |
| 32 | Krisp Realtime STT for Agents v1 (`krisp/krisp-realtime-stt-agents-v1`) | Coval pooled WER 2.0% [A]; probe p50 48 / p95 94 ms [B]; fast partials, finals and end-of-turn events | Beta; no diarization; finals trail speech by about 2.4 s except at turn ends; built for voice-agent turns; WildASR clipping 11.4% [A] | https://developers-docs.krisp.ai/docs/realtime-stt |
| 33 | Voxtral Mini 4B Realtime 2602 (`mistralai/voxtral-mini-4b-realtime-2602`) | Open weights (Apache-2.0) plus API route; Pipecat p50 616 ms [B] | Evidence measured on the deprecated Mistral API route (retires 2027-04-30; weights unaffected); no diarization; AA time-to-final 671 ms; bf16 needs about 14 GB GPU RAM (vendor) | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-26-02/llms.txt |
| 34 | Gradium Speech-to-Text (`gradium/default`) | Pipecat p50 520 ms [B]; semantic VAD and end-of-turn signals; integration 9.2 | No diarization; 50-min sessions (120 min on plan L); 15 languages; AgentTalk 7.45%; WildASR clipping 12.4% [A] | https://docs.gradium.ai/guides/speech-to-text-overview |
| 35 | Qwen3-ASR-Flash-Realtime (`alibaba/qwen3-asr-flash-realtime`) | AA AgentTalk final WER 2.47% [B, AA]; server VAD (800 ms default) or manual commit | Scheduled offline 2027-03-01; first-partial WER 11.40% vs final 2.47% (partials unreliable); time-to-final 403 ms; no timestamps or diarization | https://www.alibabacloud.com/help/en/model-studio/real-time-speech-recognition-user-guide |
| 36 | Yoob-ASR-Turbo v1 (`yoob/yoob-asr-turbo-v1`) | AA VoxPopuli 2.70%, Earnings22 5.92% [B, AA]; first partial about 292 ms after end of speech | No diarization on this model (separate endpoint); time-to-final 361 ms; 60-min sessions | https://app.yoob.com/public/docs/speech-to-text |
| 37 | Modulate Velma-2 STT Streaming English v2 (`modulate/velma-2-stt-streaming-english-v2`) | Opt-in diarization: labels fixed at finalisation, never revised; endpointing mode intended for meeting captions; 10 speaker slots per connection | Deprecated: 410 Gone after 2027-05-24; time-to-final 621 ms; partials only about every 1.5 s; English only | https://docs.modulate.ai/get-started/stt |
| 38 | Lokutor Conv 2.0 (`lokutor/conv-2.0`) | Low price (cost score 8.5); integration 8.3; end-of-turn probability on finals | AgentTalk WER 8.12%; time-to-final 564 ms; 9 languages; diarization is batch-only | https://docs.lokutor.com/sdk/stt |
| 39 | StepAudio 2.5 ASR (`stepfun/stepaudio-2.5-asr`) | AgentTalk 4.20%; native WebSocket route [B, AA] | Chinese and English only; no diarization; limits and data policies undocumented; lifecycle unknown | https://platform.stepfun.ai/docs/en/guides/models/audio |
| 40 | GPT-Realtime-Whisper (`openai/gpt-realtime-whisper`) | Integration 9.1; AA AgentTalk 3.85% [B, AA] | Coval probe p50 564 ms (latency score 0) and Pipecat p50 759 ms; superseded by gpt-live-transcribe; no live speaker labels | https://developers.openai.com/api/docs/changelog |
| 41 | GPT-Live-Transcribe (`openai/gpt-live-transcribe`) | AA AgentTalk 2.81% [B, AA]; integration 9.1; current OpenAI live model | AA time-to-final 812 ms; no speaker labels, timestamps or confidence; no server VAD (client commits turns) | https://developers.openai.com/api/docs/models/gpt-live-transcribe |
| 42 | Alebex STT (streaming speech-to-text) (`alebex/alebex-stt-realtime`) | AA AgentTalk 3.56%, VoxPopuli 2.15% [B, AA]; partial messages carry turn_state; low price (cost 7.5) | AA time-to-final 742 ms; no timestamps or diarization; small new vendor; residency claims conflict; strict 16 kHz PCM16 mono | https://www.alebex.ai/models-speech-to-text |
| 43 | Krisp Realtime STT for Humans v1 (`krisp/krisp-realtime-stt-humans-v1`) | Documents streaming diarization: committed segments never change, provisional segments replace earlier ones; session-scoped integer ids | Beta; Coval pooled WER 3.1% [A], p50 203 ms; first provisional label 2-4 s after speech, committed label reported 26-33 s after segment end (catalogue note); US-only region | https://developers-docs.krisp.ai/docs/realtime-stt |
| 44 | Chirp 3: Transcription (`google/chirp_3`) | GA; integration 9.1; AA VoxPopuli 2.13% [B, AA] | Latency score 0: AA time-to-final 1,276 ms, Coval p50 659 ms; diarization is not allowed in StreamingRecognize | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 45 | Chirp 2 (Cloud Speech-to-Text V2) (`google/chirp_2`) | GA; integration 10; Coval pooled WER 1.9% [A] | Latency score 0: Coval p50 685 / p95 1,335 ms; no diarization; superseded by Chirp 3 | https://docs.cloud.google.com/speech-to-text/v2/docs/transcription-model |
| 46 | Rev Reverb ASR (`rev/reverb`) | Streaming speaker-switch markers only (attribution 2); English-only model | AA AgentTalk 8.58%; time-to-final 697 ms; retention and training terms unverified | https://docs.rev.ai/api/asynchronous/ |
| 47 | Voxtral Mini Transcribe Realtime 3 (`mistralai/voxtral-mini-transcribe-realtime-3-0`) | AA VoxPopuli 1.74% [B, AA]; live diarization with speaker_n labels on text segments | Public preview with no ZDR (preview data may be used for training); time-to-final 1,119 ms at the 960 ms setting; segments have null timestamps; diarize is incompatible with turn detection | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-3-0/llms.txt |
| 48 | Gladia Solaria-1 (`gladia/solaria-1`) | Integration 9.1; 3-h live sessions | AA time-to-final 1,523 ms (latency score 0.6); AgentTalk WER 8.17%; no documented live speaker parameter although live diarization is priced; training on by default on self-serve | https://docs.gladia.io/chapters/introduction/models.md |

**Reading notes.**

- **Single-group accuracy.** Eleven ranked models have accuracy from one comparison group only. Coval's voice-agent set alone supports AirCaps AI Live-1 (1), Nari Qwen3-ASR Fast (14), Saidwire (22), Krisp for Agents (32), Krisp for Humans (43) and Chirp 2 (45). Pipecat's semantic WER alone supports Zoom Scribe API Pro High-Accuracy (2), Zoom Scribe Multilingual (10), Rime STT (12), Cloud Speech-to-Text latest_long (29) and GPT-4o Transcribe (30).
- **Same-family caveat (W10).** Pipecat's references were generated by Gemini and its semantic judge is a different model family; Gemini Transcribe Live 1 may have a same-family advantage on that group. Treat Pipecat-driven accuracy scores with that in mind.
- **Identity.** Zoom has four ranked entries (2, 7, 10, 13). Ranks 2 and 13 may be one callable API id: Zoom documents only `zoom-scribe-en-pro`, while AA's id `zoom-scribe-en-pro-v2.1` and Zoom's own "Scribe Pro v2.1" label suggest that the alias now serves v2.1. The inferred reading is not confirmed by Zoom, and the two entries are scored from different evidence (Pipecat only for rank 2; AA and Coval for rank 13). Coval's "realtime-global" row is mapped to Rumble-2 by display label only.
- **Evidence access.** Meta's Muse model page (its benchmark charts are images and were not transcribed) and mistral.ai/news returned HTTP 503 from the research network on 2026-12-14; facts that depend on them are marked "not re-verified" in the catalogue and keep their recorded evidence tier.

### 2.3 Shortfall, provisional list, sensitivity and the no-AA comparison

**Shortfall.** None: 48 models are ranked against the target of 10. Evidence by criterion across the 48 ranked models (counted from `results.json`): accuracy, attribution, latency and integration 48 each; cost 41; robustness 28.

**Lifecycle of ranked models that are not plainly GA.** Deprecated models are never recommended for new integration; preview and beta models can change or disappear.

| Rank | Model | Status | Date or consequence | Source |
|---|---|---|---|---|
| 5 | Soniox STT real-time v5 | deprecated | Removal 2026-12-15; the id then routes to stt-rt-v6 (rank 15), so a later measurement under this id is a v6 measurement | https://docs.soniox.com/stt/models |
| 16 | MAI-Transcribe-2-Streaming | public preview | Foundry retirement schedule (updated 2026-11-24) lists retirement 2026-12-04, already past on the research date; Microsoft policy says preview dates are sometimes extended; unresolved | https://learn.microsoft.com/en-us/azure/foundry/openai/concepts/model-retirement-schedule |
| 17 | Universal-Streaming English | deprecated | Deprecated 2026-11-17; tentative retirement 2027-02-01; successor assemblyai-stt-3-7-realtime | https://www.assemblyai.com/docs/getting-started/model-versions-and-deprecations |
| 19 | Resonant-1 | deprecated | No removal date published; new integrations should use Rumble-2 (rank 4) | https://reson8.dev/ |
| 20 | Speechmatics Linden 1 | unknown | Lifecycle not stated; introductory pricing excluded from the cost score (W21) | https://docs.speechmatics.com/speech-to-text/models.md |
| 23 | Ink Preview | preview | Can change without notice; vendor says use Ink 2 (rank 24) for production | https://docs.cartesia.ai/build-with-cartesia/stt-models |
| 30 | GPT-4o Transcribe | deprecated | OpenAI notice 2026-08-26; shutdown 2027-02-26; replacements gpt-live-transcribe or gpt-transcribe | https://developers.openai.com/api/docs/deprecations |
| 32 | Krisp Realtime STT for Agents v1 | beta | Models, messages and limits may change before general availability | https://developers-docs.krisp.ai/docs/realtime-stt |
| 33 | Voxtral Mini 4B Realtime 2602 | GA weights; API route deprecated | The Mistral API route used for the benchmark rows is deprecated since 2026-10-31 and retires 2027-04-30; the open weights are unaffected | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-26-02/llms.txt |
| 35 | Qwen3-ASR-Flash-Realtime | deprecated | Listed as a planned offline model for 2027-03-01 (UTC+8); Alibaba policy stops new purchases of GA models 30 days after the offline initiation (about 2026-12-30, derived from the policy, not stated as a date); exclude from new integrations | https://www.alibabacloud.com/help/en/model-studio/real-time-speech-recognition-user-guide |
| 37 | Modulate Velma-2 STT Streaming English v2 | deprecated | Works unchanged until 2027-05-24, then returns 410 Gone; replacement is the Multilingual Transcription streaming endpoint, whose text and segmentation can differ | https://docs.modulate.ai/get-started/stt |
| 39 | StepAudio 2.5 ASR | unknown | Lifecycle not stated on the pages read | https://platform.stepfun.ai/docs/en/guides/models/audio |
| 43 | Krisp Realtime STT for Humans v1 | beta | As rank 32 | https://developers-docs.krisp.ai/docs/realtime-stt |
| 47 | Voxtral Mini Transcribe Realtime 3 | public preview | No zero-data-retention option; preview data may be used for training; commercial use scored restricted | https://docs.mistral.ai/llms/models/voxtral-mini-transcribe-realtime-3-0/llms.txt |


**Provisional models (40, not ranked).** 35 lack evidence for both required criteria, 2 lack latency evidence only (NVIDIA Nemotron 3.5 ASR Streaming 0.6B on its hosted route and Qwen3-ASR-1.7B), 2 have leaderboard-only identity (PolyAI Dialog Owl 1.0, Guava Daytona STT), and 1 falls below 70% coverage (NVIDIA Nemotron Speech Streaming EN 0.6B, 65%). Several provisional scores are high on thin evidence (NVIDIA Nemotron 3.5 ASR Streaming 0.6B scores 8.13 at 35% coverage and the Parakeet CTC 1.1B NIM 7.60 at 25%) and must not be read as rankings. The full list with scores is in the generated block.

**Sensitivity.** The Spearman correlation between the H0 and R1 weightings is 0.976, so the weights do not drive the order. Movements of three places or more under stress weightings concentrate in models with one strong and one weak criterion:

- Universal-3.6 Pro Realtime moves 8 to 4 under H0 (attribution at 20%) and 8 to 11 under cost-heavy weights.
- Gemini Transcribe Live 1 moves 9 to 12 under H0, because it documents no live speaker labels, and 9 to 6 under accuracy-heavy weights.
- Rime STT moves 12 to 18 under H0 and 12 to 7 under cost-heavy weights.
- Zoom Scribe Pro v2.1 moves 13 to 20 under latency-heavy weights (AA time to final 660 ms).
- MAI-Transcribe-2-Streaming moves 16 to 20 under H0 and becomes unranked under cost-heavy weights, because it has no official price.
- Twelve of the 48 models have rank ranges (p95 minus p5) of 10 places or more; the widest are MAI-Transcribe-2-Streaming (9–25), Rime STT (5–19), Zoom Scribe Pro v2.1 (9–23), Universal-Streaming English (11–24), Resonant-1 (13–25), Saidwire (15–27) and Sprag Rhythm (23–35). Treat ranks below about 10 as bands, not positions.

![Cloud real-time rank stability](charts/r-cloud-realtime.svg)

*The chart plots the best-ranked 40 of the 48. It includes AA-derived criteria. Source: Artificial Analysis (artificialanalysis.ai); internal use only.*

**No-AA comparison (the variant that can feed presets).** With AA rows removed, 34 models are ranked and 14 lose their rank because the evidence they relied on for the required criteria was AA-only (Universal-Streaming English lacks latency only): MAI-Transcribe-2-Streaming (16), Universal-Streaming English (17), Ink Preview (23), Speechmatics Enhanced (27), Sprag Rhythm (28), Qwen3-ASR-Flash-Realtime (35), Yoob ASR Turbo (36), Velma-2 Streaming English (37), Lokutor Conv 2.0 (38), StepAudio 2.5 ASR (39), GPT-Live-Transcribe (41), Alebex STT (42), Rev Reverb (46) and Voxtral Mini Transcribe Realtime 3 (47). Nine of the full top 10 stay in the no-AA top 10; Zoom Scribe Multilingual (10 to 11) leaves and Zoom Scribe Pro v2.1 (13 to 9) enters.

| No-AA rank | Model | Score | Confidence | Rank range p5-p95 | Rank with AA |
|---|---|---|---|---|---|
| 1 | Gemini Transcribe Live 1 | 7.72 | High (0.68) | 1-6 | 9 |
| 2 | AirCaps AI Live-1 | 7.59 | High (0.81) | 1-7 | 1 |
| 3 | Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) | 7.45 | High (0.68) | 2-5 | 2 |
| 4 | Rumble-2 | 7.40 | High (0.81) | 2-5 | 4 |
| 5 | Zoom Scribe English (zoom-scribe-en) | 7.22 | High (0.78) | 5-7 | 7 |
| 6 | Muse Voice Transcribe 1.0 | 7.00 | High (0.68) | 1-9 | 3 |
| 7 | AssemblyAI-STT-3.7-Realtime-Agent | 6.98 | High (0.78) | 6-10 | 6 |
| 8 | Universal-3.6 Pro Realtime | 6.92 | High (0.78) | 5-11 | 8 |
| 9 | Zoom Scribe Pro v2.1 | 6.91 | High (0.81) | 3-12 | 13 |
| 10 | Soniox STT real-time v5 | 6.80 | High (0.68) | 3-12 | 5 |
| 11 | Zoom Scribe Multilingual (zoom-scribe-multilingual) | 6.60 | High (0.68) | 9-13 | 10 |
| 12 | Rime STT (Rime speech-to-text) | 6.36 | High (0.68) | 8-17 | 12 |

- **Gemini Transcribe Live 1 rises from 9 to 1.** Its weakest evidence was AA's time to final (330 ms mean, latency score 3.45); without it, its remaining evidence is Pipecat latency and Pipecat semantic WER, which carries the same-family caveat. Its rank range without AA is 1–6.
- **Muse Voice Transcribe falls from 3 to 6** (range 1–9). **Soniox v5 falls from 5 to 10** and is deprecated, so a preset built from the no-AA list should skip it.
- **The top of the board is stable in membership, not in order.** AirCaps AI Live-1, Zoom Scribe API Pro High-Accuracy and Rumble-2 stay in the top 4 either way.

### 2.4 Which ranked models have a property a meeting product needs

This table filters the ranked models by one property at a time. It does not recommend a model; model selection and presets are in 10c, and AA-only evidence must not feed a preset.

| Property | Ranked models with documented or measured evidence | Basis and caution |
|---|---|---|
| Live speaker labels with a stated `max_speakers` or speaker count (attribution 6) | Speechmatics Linden 1 (20; lifecycle unknown), Amazon Transcribe (25; up to 30 speakers, no per-stream setting) and Speechmatics Enhanced (27; no default limit) | Documentation, Tier C. Vendor-run live DER: Speechmatics Enhanced RT 22.16, AWS 27.48 |
| Live speaker labels with documented limits (attribution 4), excluding deprecated, preview and beta entries | Zoom Scribe (2, 7, 10, 13), Muse (3), Rumble-2 (4), Scribe v3 Live (11), Soniox v6 (15), Pulse (21; Enterprise-only per catalogue), Azure (26) | Labels are session-scoped, per segment or may flip before stabilising (1.3, 1.5). Vendor-run live DER is lowest for Muse (14.51) |
| Live speaker labels, but the model or feature is not GA | AssemblyAI-STT-3.7-Realtime-Agent (6) and Universal-3.6 Pro (8) document streaming diarization as beta; Universal-Streaming English (17), Resonant-1 (19) and Soniox v5 (5) are deprecated; Voxtral Realtime 3 (47) is a preview; Krisp for Humans (43) is beta | Lifecycle table in 2.3 |
| Partial text close to the final (AA AgentTalk gap of at most 0.04 pp) | Universal-3.6 Pro (8), Zoom Scribe English (7), Rumble-2 (4), Scribe v3 Live (11), Scribe v2 Realtime (18), Amazon (25), MAI (16, preview), Velma-2 (37, deprecated), StepAudio 2.5 (39, lifecycle unknown) | AA proxy only; internal use (1.3) |
| Worst of five Coval WildASR conditions at most 2.5% | Zoom Scribe Pro v2.1 (13), AssemblyAI-STT-3.7-Realtime-Agent (6), Zoom Scribe English (7), Universal-3.6 Pro (8), AirCaps (1) | Tier A, but simulated perturbations on read speech, not a meeting room |
| Final at Coval's p50 within 30 ms | AirCaps (1; 15 ms), Saidwire (22; 18.5 ms), Rumble-2 (4; 28.1 ms) | One clip, one region, finalise signal (1.2) |
| Connection limit of 3 h or more, or none stated | Speechmatics Linden 1 and Enhanced (48 h), Pulse (24 h per transcription), Amazon (8 h), Soniox v5 and v6 (5 h), Saidwire (4 h), Azure with diarization (4 h), AssemblyAI (3 h), Gladia (3 h); Rumble-2 and Resonant-1 state no hard limit | Zoom (2 h), MAI (1 h), AirCaps (1 h), Muse (1 h) and Gemini Transcribe Live 1 (10 min) need reconnection logic for long meetings; Rime (120 s per stream) and Nari Qwen3-ASR Fast (36 s per utterance) are utterance-oriented |
| Data-use terms recorded as a weakness | AirCaps (customer audio used for training by default; free accounts cannot opt out), Velma-2 and Gladia (training on by default on self-serve), Nari (de-identified content may be used for training), Voxtral Realtime 3 (preview: no opt-out, no ZDR); Zoom documents no retention or training terms | Catalogue weaknesses, Tier C. Licensing and privacy detail is in 09b |

### 2.5 Robustness evidence: Coval WildASR conditions

The C1 robustness criterion (10% weight) rests on Coval's WildASR runs, Tier A, which re-score the same voice-agent clips after five controlled degradations: clipping, far-field, noise-gap, phone codec and accent. 24 of the 48 ranked models have WildASR results and 28 have a robustness score. The 20 without any robustness score are "unknown", not zero. The other four scored models (Amazon Transcribe, Azure Speech, Speechmatics Enhanced and GPT-4o Transcribe) get their robustness from comparison groups named `assemblyai-batch-*` (noisy speech, CORAAL, accents), so by group name their scores rest on AssemblyAI's vendor-run Tier C benchmark of batch endpoints, not on streaming runs, and are not comparable with the table below; this wiring is reported in the results problems. Values below are WER in percent, lower is better; all rows come from one evaluator (Coval), so they can be read across.

| Rank | Model | Clipping | Far-field | Noise-gap | Phone codec | Accent |
|---|---|---|---|---|---|---|
| 1 | AirCaps AI Live-1 | 2.5 | 2.2 | 1.7 | 1.6 | 1.8 |
| 4 | Rumble-2 | 3.2 | 2.3 | 1.7 | 1.8 | 2.1 |
| 6 | AssemblyAI-STT-3.7-Realtime-Agent | 1.8 | 1.6 | 1.6 | 1.3 | 2.0 |
| 7 | Zoom Scribe English (zoom-scribe-en) | 2.0 | 1.7 | 1.8 | 1.9 | 1.5 |
| 8 | Universal-3.6 Pro Realtime | 1.9 | 2.0 | 1.8 | 1.4 | 1.9 |
| 11 | Scribe v3 Live | 6.6 | 3.8 | 4.7 | 2.6 | 3.0 |
| 13 | Zoom Scribe Pro v2.1 | 1.4 | 1.2 | 1.5 | 1.3 | 1.2 |
| 14 | Nari Labs Qwen3-ASR Fast | 3.8 | 2.6 | 2.2 | 1.9 | 2.7 |
| 15 | Soniox STT real-time v6 | 6.9 | 3.8 | 3.3 | 2.8 | 5.5 |
| 17 | Universal-Streaming English | 16.0 | 9.6 | 7.3 | 6.3 | 6.2 |
| 18 | Scribe v2 Realtime | 9.5 | 4.5 | 4.7 | 3.2 | 4.0 |
| 19 | Resonant-1 | 4.9 | 3.2 | 2.6 | 2.4 | 2.3 |
| 20 | Speechmatics Linden 1 (Agent STT) | 5.6 | 4.6 | 5.1 | 3.3 | 4.4 |
| 21 | Pulse STT | 8.7 | 6.6 | 5.6 | 4.7 | 4.9 |
| 22 | Saidwire Wire-1 (saidwire-en, build 2026-10-30) | 6.3 | 4.0 | 4.3 | 3.0 | 3.2 |
| 24 | Ink 2 | 7.6 | 5.1 | 3.7 | 3.3 | 4.3 |
| 31 | Gemini 3.5 Transcribe (+ Live variant) | 9.0 | 5.1 | 2.8 | 2.8 | 3.7 |
| 32 | Krisp Realtime STT for Agents v1 | 11.4 | 6.8 | 3.6 | 3.9 | 4.2 |
| 34 | Gradium Speech-to-Text | 12.4 | 9.6 | 7.0 | 5.4 | 5.4 |
| 40 | GPT-Realtime-Whisper | 14.4 | 8.1 | 4.3 | 4.2 | 5.4 |
| 43 | Krisp Realtime STT for Humans v1 | 15.6 | 9.1 | 5.2 | 4.7 | 6.3 |
| 44 | Chirp 3: Transcription | 9.5 | 5.2 | 2.9 | 2.6 | 3.9 |
| 45 | Chirp 2 (Cloud Speech-to-Text V2) | 8.7 | 5.1 | 4.2 | 4.0 | 5.6 |
| 48 | Gladia Solaria-1 | 12.7 | 9.2 | 7.3 | 7.0 | 4.5 |

Reading notes: clipping gives the highest WER for 21 of the 24 models (accent, far-field and noise-gap are each the worst condition for one). The spread between a model's best and worst condition runs from 1.25 times (Zoom Scribe Pro v2.1) to 3.65 times (Chirp 3). The perturbations are synthetic edits of read speech, so the table says how a model degrades under a named defect, not how it behaves in a room with several talkers.

## 3. Leaderboard C2 — Local real-time

**Eligibility** is the same as for C1, with a footprint criterion in place of cost. Weights R1: accuracy 25%, attribution 5%, latency 30%, robustness 10%, footprint 15%, integration 15%. A model enters the board when it is deployable on a phone, desktop, server or browser, ships a local artifact (OS speech engines are exempt) and has native or simulated streaming; the ranking rules are the same as for C1. The evidence base for this part is far thinner than for C1.

### 3.1 Generated ranking

### Leaderboard C2 — Local real-time (on-device streaming) transcription — generated ranking (`local-realtime`)

*Generated by `scripts/render_leaderboards.py` from `data/scoring/results.json` and `results-noaa.json` — do not edit numbers by hand.*

Weights R1: accuracy 25%, attribution 5%, latency 30%, robustness 10%, footprint 15%, integration 15%

**Target:** Leaderboard C, local part (spec §13: top 10 real-time) — 7 models ranked; **shortfall of 3**: only 7 distinct verified models have enough evidence (coverage ≥ 70% and every required criterion).

| Rank | Model | Developer | Deployment | Score | Coverage | Confidence | Rank range p5–p95 | No-AA rank | Decisive evidence (criterion score [tier] evidence) | Flags | Primary source |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | NVIDIA Nemotron 3.5 ASR Streaming 0.6B (multilingual) (`nvidia/nemotron-3.5-asr-streaming-0.6b`) | NVIDIA | cloud-hosted-open-weight, local-desktop, local-server | 8.27 | 90% | Medium (0.54) | 1–2 | 1 | latency 10.0 [C] B-WS03-1967; accuracy 9.8 [C] B-WS03-1919;B-WS03-1920;B-WS03-1921;B-W…; integration 10.0 [C] S-WS01C-023;S-WS02-021;S-WS02-096;S-WS0… | — | https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b |
| 2 | Moonshine Streaming Medium (`moonshine-ai/moonshine-streaming-medium`) | Moonshine AI (Useful Sensors) | local-mobile, local-desktop, browser | 7.52 | 90% | Medium (0.54) | 2–4 | 2 | latency 9.0 [C] B-WS03-1974; accuracy 7.1 [C] B-WS03-1954;B-WS03-1955;B-WS03-1956;B-W…; integration 10.0 [C] S-WS13TABT22-011;S-WS13TABT22-019;S-WS1… | — | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| 3 | Moonshine Streaming Small (`moonshine-ai/moonshine-streaming-small`) | Moonshine AI (Useful Sensors) | local-mobile, local-desktop, browser | 7.46 | 90% | Medium (0.54) | 2–3 | 3 | latency 8.9 [C] B-WS03-1973; integration 10.0 [C] S-WS13TABT22-010;S-WS13TABT22-011;S-WS1…; accuracy 5.7 [C] B-WS03-1949;B-WS03-1950;B-WS03-1951;B-W… | — | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| 4 | Moonshine Streaming Tiny (`moonshine-ai/moonshine-streaming-tiny`) | Moonshine AI (Useful Sensors) | local-mobile, local-desktop, browser | 7.26 | 90% | Medium (0.54) | 1–4 | 4 | latency 8.4 [C] B-WS03-1972; footprint 10.0 [C] S-WS02-046;S-WS02-047;S-WS02-109;S-WS02…; integration 10.0 [C] S-WS13TABT22-009;S-WS13TABT22-011;S-WS1… | — | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| 5 | Whisper tiny (`openai/whisper-tiny`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 6.62 | 90% | Medium (0.54) | 5–5 | 5 | latency 7.1 [C] B-WS03-1968; footprint 10.0 [C] S-WS11OPEN1-001;S-WS11OPEN1-002;S-WS11O…; integration 10.0 [C] S-WS02-010;S-WS02-095;S-WS08-002;S-WS09… | — | https://huggingface.co/openai/whisper-tiny |
| 6 | Whisper base (`openai/whisper-base`) | OpenAI | cloud-hosted-open-weight, local-mobile, local-desktop, local-server, browser | 6.21 | 100% | Medium (0.62) | 6–7 | 6 | latency 7.1 [C] B-WS03-1969; footprint 10.0 [C] S-WS11OPEN1-003;S-WS11OPEN1-004;S-WS11O…; integration 10.0 [C] S-WS01A-114;S-WS09-017;S-WS09-018;S-WS0… | — | https://huggingface.co/openai/whisper-base |
| 7 | Vosk en-us 0.22 (large) (`alphacephei/vosk-model-en-us`) | Alpha Cephei | local-desktop, local-server | 5.66 | 90% | Medium (0.54) | 6–7 | 7 | latency 5.7 [C] B-WS03-1971; accuracy 6.6 [C] B-WS03-1939;B-WS03-1940;B-WS03-1941;B-W…; integration 7.5 [C] S-WS02-064;S-WS08-037;S-WS09-050;S-WS11… | — | https://alphacephei.com/vosk/models |

**Provisional — not ranked** (42): shown for completeness; coverage < 70%, identity leaderboard-only, or a required criterion without evidence.

| Model | Score | Coverage | Reason |
|---|---|---|---|
| Whisper base.en (`openai/whisper-base.en`) | 8.57 | 35% | no evidence for required criterion accuracy, latency |
| Moonshine Base (v1, English) (`moonshine-ai/moonshine-base`) | 8.51 | 60% | no evidence for required criterion latency |
| Parakeet Realtime EOU 120M v1 (`nvidia/parakeet_realtime_eou_120m-v1`) | 8.29 | 35% | no evidence for required criterion accuracy, latency |
| VoxNexus-ASR-en-24M-v1 (`voxnexusai/voxnexus-asr-en-24m-v1`) | 8.18 | 35% | no evidence for required criterion accuracy, latency |
| VoxNexus-ASR-zh-28M-v1 (`voxnexusai/voxnexus-asr-zh-28m-v1`) | 8.18 | 35% | no evidence for required criterion accuracy, latency |
| Whisper small.en (`openai/whisper-small.en`) | 8.14 | 35% | no evidence for required criterion accuracy, latency |
| Whisper small (`openai/whisper-small`) | 8.06 | 60% | no evidence for required criterion latency |
| TheWhisper Large V3 Turbo (`thestageai/thewhisper-large-v3-turbo`) | 7.90 | 45% | no evidence for required criterion latency |
| Moonshine Tiny (v1, English) (`moonshine-ai/moonshine-tiny`) | 7.79 | 60% | no evidence for required criterion latency |
| Moondream Parakeet Redux (1.58-bit ternary Parakeet TDT 0.6B v3) (`moondream/parakeet-redux`) | 7.79 | 35% | no evidence for required criterion accuracy, latency |
| GigaAM-v4 (`ai-sage/gigaam-v4`) | 7.71 | 35% | no evidence for required criterion accuracy, latency |
| k2-fsa Streaming Zipformer Chinese-English mixed (pfluo) (`pfluo/k2fsa-zipformer-chinese-english-mixed`) | 7.71 | 35% | no evidence for required criterion accuracy, latency |
| Kroko ASR community models (`banafo/kroko-asr`) | 7.62 | 35% | no evidence for required criterion accuracy, latency |
| Whisper medium (`openai/whisper-medium`) | 7.43 | 70% | no evidence for required criterion latency |
| Whisper large (v1) (`openai/whisper-large`) | 6.89 | 45% | no evidence for required criterion accuracy, latency |
| Cohere Transcribe 2 Nano (`coherelabs/cohere-transcribe-2.0-nano`) | 6.86 | 35% | no evidence for required criterion accuracy, latency |
| SenseVoice Small (`funaudiollm/sensevoicesmall`) | 6.86 | 35% | no evidence for required criterion accuracy, latency |
| Whisper medium.en (`openai/whisper-medium.en`) | 6.43 | 35% | no evidence for required criterion accuracy, latency |
| Qwen3-ASR-0.6B (`qwen/qwen3-asr-0.6b`) | 6.36 | 60% | no evidence for required criterion latency |
| Parakeet TDT 0.6B v3 (`nvidia/parakeet-tdt-0.6b-v3`) | 6.28 | 70% | no evidence for required criterion latency |
| GigaAM Multilingual v2 (`ai-sage/gigaam-multilingual-v2`) | 6.00 | 35% | no evidence for required criterion accuracy, latency |
| Distil-Whisper distil-large-v3.5 (`distil-whisper/distil-large-v3.5`) | 5.93 | 70% | no evidence for required criterion latency |
| Whisper large-v3 (`openai/whisper-large-v3`) | 5.91 | 70% | no evidence for required criterion latency |
| Apple SpeechAnalyzer + SpeechTranscriber (`apple/speechtranscriber`) | 5.83 | 20% | no evidence for required criterion accuracy, latency |
| Apple DictationTranscriber / on-device SFSpeechRecognizer (`apple/dictationtranscriber`) | 5.36 | 20% | no evidence for required criterion accuracy, latency |
| Multitalker Parakeet Streaming 0.6B v1 (`nvidia/multitalker-parakeet-streaming-0.6b-v1`) | 5.32 | 35% | no evidence for required criterion accuracy, latency |
| Qwen3-ASR-1.7B (`qwen/qwen3-asr-1.7b`) | 5.26 | 70% | no evidence for required criterion latency |
| Whisper large-v3-turbo (`openai/whisper-large-v3-turbo`) | 5.20 | 60% | no evidence for required criterion latency |
| NVIDIA Nemotron Speech Streaming EN 0.6B (Nemotron 3 ASR, English) (`nvidia/nemotron-speech-streaming-en-0.6b`) | 5.15 | 60% | no evidence for required criterion latency |
| Parakeet Unified EN 0.6B (`nvidia/parakeet-unified-en-0.6b`) | 5.14 | 35% | no evidence for required criterion accuracy, latency |
| NVIDIA Parakeet CTC 1.1B ASR NIM (en-US, Riva ASR set 6.0) (`nvidia/parakeet-ctc-1.1b-asr`) | 5.09 | 20% | no evidence for required criterion accuracy, latency |
| Kyutai STT 1B (en/fr) (`kyutai/stt-1b-en_fr`) | 4.79 | 35% | no evidence for required criterion accuracy, latency |
| Cohere Transcribe 2 (`coherelabs/cohere-transcribe-2.0`) | 4.71 | 35% | no evidence for required criterion accuracy, latency |
| Trelis Streaming Transcription 1 (`trelis/streaming-transcription-1`) | 4.71 | 35% | no evidence for required criterion accuracy, latency |
| Kyutai STT 2.6B (en) (`kyutai/stt-2.6b-en`) | 4.36 | 35% | no evidence for required criterion accuracy, latency |
| Voxtral Mini 4B Realtime 2602 (`mistralai/voxtral-mini-4b-realtime-2602`) | 4.34 | 60% | no evidence for required criterion latency |
| LFM3-Audio-2B (`liquidai/lfm3-audio-2b`) | 4.32 | 35% | no evidence for required criterion accuracy, latency |
| VibeVoice-ASR-Streaming-7B (`microsoft/vibevoice-asr-streaming-7b`) | 3.86 | 35% | no evidence for required criterion accuracy, latency |
| Android SpeechRecognizer (on-device) (`google/android-speechrecognizer`) | 3.21 | 20% | no evidence for required criterion accuracy, latency |
| ML Kit GenAI Speech Recognition (`google/mlkit-genai-speech-recognition`) | 2.81 | 20% | no evidence for required criterion accuracy, latency |
| … 2 more provisional models in `data/scoring/results.md` | | | |

**Evidence coverage by criterion (ranked models with a score):** accuracy 7/7, attribution 7/7, latency 7/7, robustness 1/7, footprint 7/7, integration 7/7.

**Sensitivity.** Rank moves of ≥3 places under the H0 or stress weight sets: `moonshine-ai/moonshine-streaming-medium` 2→5 (footprint-heavy); `moonshine-ai/moonshine-streaming-tiny` 4→1 (footprint-heavy). No model has a Dirichlet rank range wider than 4 places.
**No-AA variant** (Artificial Analysis rows removed; required by AA's data terms): no ranked model moves ≥3 places or loses its rank.

> Evidence marked AA: Artificial Analysis (artificialanalysis.ai). Internal decision material under AA's data terms — not for redistribution as a table and not for use in product presets without AA's written consent (see `data/scoring/wiring-decisions.md`).

### 3.2 Per-model rationale, weakness and primary URL

*Tier [C] on every row: the benchmark is Picovoice's own (vendor-run, README tables, repo state 2026-12-07, run date and latency hardware not stated). It includes Picovoice's own engines, which are not ranked here. The Moonshine Small and Tiny rows share the Moonshine Streaming family page as their primary URL.*

| Rank | Model | Why it ranks here (evidence, tier) | Main weakness | Primary URL |
|---|---|---|---|---|
| 1 | NVIDIA Nemotron 3.5 ASR Streaming 0.6B (`nvidia/nemotron-3.5-asr-streaming-0.6b`) | Best Picovoice streaming WER on all four sets (LS-clean 3.4, LS-other 7.8, TED-LIUM 4.9, CV-en 15.0%) and lowest word-emission delay (450 ms) [C, vendor-run]; cache-aware chunks of 80-1,120 ms; integration 12/12 | 2.55 GB safetensors (q8_0 GGUF 742 MB); no speaker labels, so it needs a separate diarizer; model download and default-on telemetry noted in the catalogue; licence labelling conflicts (OpenMDW-1.1) unresolved | https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b |
| 2 | Moonshine Streaming Medium (`moonshine-ai/moonshine-streaming-medium`) | WER 5.9 / 11.4 / 6.5 / 18.7% and 640 ms emission delay [C, vendor-run]; MIT; phone, desktop and browser (WASM) runtimes | English only; 1.07 GB fp32; decoder latency grows with transcript length; live diarization only through the Moonshine Voice add-on, whose labels can move inside a 120 s window | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| 3 | Moonshine Streaming Small (`moonshine-ai/moonshine-streaming-small`) | WER 7.0 / 15.0 / 6.9 / 24.8% and 650 ms [C, vendor-run]; 562 MB; MIT | English only; accuracy score 5.7; same add-on diarization limits as the family | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| 4 | Moonshine Streaming Tiny (`moonshine-ai/moonshine-streaming-tiny`) | Smallest footprint (178 MB, footprint score 10); 780 ms delay [C, vendor-run]; MIT | WER 11.8 / 28.7 / 12.5 / 42.4% (accuracy 3.3); English only | https://huggingface.co/moonshine-ai/moonshine-streaming-medium |
| 5 | Whisper tiny (`openai/whisper-tiny`) | 77.7 MB, 0.27 GB RAM; widest runtime support (whisper.cpp, WhisperKit, transformers.js, sherpa-onnx) [C] | Simulated streaming over 30-s windows (1,240 ms delay); WER 12.7 / 23.3 / 16.0 / 37.5%; no speaker labels | https://huggingface.co/openai/whisper-tiny |
| 6 | Whisper base (`openai/whisper-base`) | 148 MB, 0.39 GB RAM; same runtimes as tiny [C] | 1,240 ms delay; WER 11.9 / 19.9 / 14.2 / 33.2%; its only robustness evidence is poor (score 1.43); no speaker labels | https://huggingface.co/openai/whisper-base |
| 7 | Vosk en-us 0.22 (large) (`alphacephei/vosk-model-en-us`) | Native streaming Kaldi model; WER 5.4 / 12.7 / 6.6 / 21.4%, better than Whisper tiny and base [C, vendor-run]; Apache-2.0 | 2,000 ms emission delay; 1.9 GB disk, 7.2 GB RAM (heaviest of the seven); no speaker labels; English only | https://alphacephei.com/vosk/models |

The values behind these rows:

| Rank | Model | LibriSpeech clean WER % | LibriSpeech other WER % | TED-LIUM WER % | Common Voice en WER % | Word-emission delay, ms | Disk, MB (catalogue) | RAM, GB (catalogue) |
|---|---|---|---|---|---|---|---|---|
| 1 | NVIDIA Nemotron 3.5 ASR Streaming 0.6B | 3.4 | 7.8 | 4.9 | 15.0 | 450 | 2552 | - |
| 2 | Moonshine Streaming Medium | 5.9 | 11.4 | 6.5 | 18.7 | 640 | 1065 | - |
| 3 | Moonshine Streaming Small | 7.0 | 15.0 | 6.9 | 24.8 | 650 | 562 | - |
| 4 | Moonshine Streaming Tiny | 11.8 | 28.7 | 12.5 | 42.4 | 780 | 178 | - |
| 5 | Whisper tiny | 12.7 | 23.3 | 16.0 | 37.5 | 1240 | 77.7 | 0.273 |
| 6 | Whisper base | 11.9 | 19.9 | 14.2 | 33.2 | 1240 | 148.0 | 0.388 |
| 7 | Vosk en-us 0.22 (large) | 5.4 | 12.7 | 6.6 | 21.4 | 2000 | 1913 | 7.2 |

*Source: Picovoice speech-to-text-benchmark [C, S-WS03-012] for the WER and delay columns; catalogue `local` fields for disk and RAM (RAM is not recorded for the first four). The ranked models' cited evidence contains no AA rows.*

### 3.3 Shortfall, provisional list, sensitivity and the no-AA comparison

- **Shortfall of 3.** Only 7 distinct verified models have both required criteria. Whisper tiny and base reach the board through Picovoice's "Whisper.cpp Streaming" engines. Whisper is an offline encoder-decoder model, so this is simulated streaming, and both rows record the same 1,240 ms word-emission delay.
- **Provisional (42).** 29 lack both accuracy and latency evidence; 13 lack latency only. The thirteen closest to qualifying are Moonshine Base v1, Whisper small, TheWhisper Large V3 Turbo, Moonshine Tiny v1, Whisper medium, Qwen3-ASR-0.6B, Parakeet TDT 0.6B v3, Distil-Whisper distil-large-v3.5, Whisper large-v3, Qwen3-ASR-1.7B, Whisper large-v3-turbo, NVIDIA Nemotron Speech Streaming EN 0.6B (English) and Voxtral Mini 4B Realtime 2602. Each has an accuracy figure but no on-device latency measurement. Their provisional scores (some above rank 1's) must not be read as rankings. Apple SpeechAnalyzer, Apple DictationTranscriber, Android SpeechRecognizer and ML Kit GenAI speech recognition are provisional at 20% coverage: no accuracy or latency evidence was found.
- **Why the shortfall exists.** The scoring has one local streaming latency group: Picovoice's word-emission delay, recorded for these seven engines. Provisional models with accuracy figures have throughput (RTFx) or core-hour numbers from other sources, which are not latency. Closing the gap needs on-device latency and first-partial measurements on stated hardware under the protocol in 07c.
- **Sensitivity.** Footprint-heavy weights move Moonshine Streaming Medium from 2 to 5 and Moonshine Streaming Tiny from 4 to 1; no ranked model has a rank range wider than 4 places. The results file reports no H0–R1 correlation for this board.
- **Attribution.** All seven have `native_diarization` no. Nemotron 3.5 and the three Moonshine Streaming models score 4 because the vendor documents a companion diarizer (NVIDIA's separate eight-speaker diarizer; Moonshine Voice's opt-in `identify_speakers` using pyannote community-1). That is a documented route, not a tested one. Whisper tiny, Whisper base and Vosk score 0. The criterion weighs 5% on this board.
- **No-AA comparison.** No ranked model moves 3 places or loses its rank. The ranked models' cited accuracy and latency evidence is Picovoice's (Tier C), so the AA exclusion changes nothing here.

![Local real-time rank stability](charts/r-local-realtime.svg)

*Source: Picovoice benchmark [C]; no AA rows.*

**Evidence limits specific to C2.**

- All seven scores share one evaluator, so there is no cross-check; the benchmark includes the evaluator's own engines.
- WER is measured on read-speech sets (LibriSpeech, TED-LIUM, Common Voice English); none is a meeting.
- Only Whisper base has a robustness row (B-WS06-013, Speech Robust Bench audio-processing NWERD 88.8, Tier B, 2024; robustness score 1.43). Robustness has no evidence for the other six, so it is unknown for them, not poor.
- Footprint comes from disk-size bands (and RAM where the catalogue records it); battery, thermal and phone-class latency are unmeasured (08 covers device compatibility).

## 4. Documented streaming features of the ranked models

The tables combine the catalogue's route and long-form fields with the `attribution-stream` table. **n/r means the feature is not recorded in the catalogue; it does not mean the feature is absent.** "Yes (AA)" under partial results means partial hypotheses were observed in AA's streaming harness (first-partial WER rows exist); it is an observation of behaviour, not a documentation citation. Endpointing and session limits come from vendor documentation (Tier C) recorded by the research workstreams; the catalogue has no structured endpointing field, so coverage of that column is incomplete. The attribution-stream score (0–6) is the rubric value from `data/scoring/tables/attribution-stream.d/`.

### 4.1 Cloud (48 ranked models)

*Partial-result observations marked AA: Source: Artificial Analysis (artificialanalysis.ai); internal use only.*

| Rank | Model | Protocol (first native-streaming route) | Partial results | Endpointing / finalisation | Max session | Streaming speaker labels [attribution-stream 0-6] | Lifecycle |
|---|---|---|---|---|---|---|---|
| 1 | AirCaps AI Live-1 | WebSocket, SDK (AirCaps AI) | n/r (Coval measures finals only) | model end-of-turn presets (max_turn_silence_ms) or client finalize | 1 h; real-time pace enforced; 45 s idle | [0] none (diarization request refused) | GA |
| 2 | Zoom Scribe API Pro High-Accuracy (zoom-scribe-en-pro) | REST, WebSocket (Zoom) | Live partial results ('Captions') = preview feature | segmentation_mode (auto VAD / none) documented for Fast and Batch; Live n/r | 120 min; 30 s idle | [4] 'Speaker N' per segment; fewer than 20 advised, no maximum | GA |
| 3 | Muse Voice Transcribe 1.0 | WebSocket, REST (Meta Model API) | yes (partial transcripts; AA) | modes PUSH_TO_TALK (default), ENDPOINTING, DIARIZATION | 60 min; no resume | [4] speaker events (A, B) once per turn; session-scoped; no maximum stated | GA |
| 4 | Rumble-2 | WebSocket (Reson8) | yes (AA) | separate Turns endpoint with a model end-of-turn decision | no hard limit (12 h not guaranteed) | [4] speaker_id 0-7, dominant speaker per message; up to 8 | GA |
| 5 | Soniox STT real-time v5 | WebSocket, SDK (Soniox) | yes (AA) | n/r | 300 min of audio per stream | [4] per-token label; up to 15; may flip before stabilising | deprecated |
| 6 | AssemblyAI-STT-3.7-Realtime-Agent | WebSocket, SDK (AssemblyAI) | yes (AA) | Turn messages; low-latency end-of-turn decisions (Agent model only) | 3 h hosted (30 min on SageMaker) | [4] inline labels, final at turn end; up to 10; beta | GA |
| 7 | Zoom Scribe English (zoom-scribe-en) | REST, WebSocket (Zoom) | Live partial results ('Captions') = preview feature; partials also observed (AA) | n/r for Live | 120 min; 30 s idle | [4] 'Speaker N' per segment; fewer than 20 advised, no maximum | GA |
| 8 | Universal-3.6 Pro Realtime | WebSocket (AssemblyAI) | yes (AA) | Turn messages (details n/r) | n/r | [4] per-word label; up to 10; beta; final at turn end | GA |
| 9 | Gemini Transcribe Live 1 | WebSocket, SDK (Google Gemini API) | yes (AA) | n/r | 10 min per session | [0] none (not supported in live sessions) | GA |
| 10 | Zoom Scribe Multilingual (zoom-scribe-multilingual) | REST, WebSocket (Zoom) | Live partial results ('Captions') = preview feature | n/r for Live | 120 min; 30 s idle | [4] 'Speaker N' per segment; fewer than 20 advised | GA |
| 11 | Scribe v3 Live | WebSocket, SDK (ElevenLabs) | yes (AA); draft speaker ids on partials | commit strategy manual by default | n/r | [4] speaker_id on partials (draft) and finals; maximum not stated | GA |
| 12 | Rime STT (Rime speech-to-text) | WebSocket, gRPC, SDK (Rime) | n/r | none: no end-of-speech detection; one utterance per stream | 120 s per stream | [0] none | GA |
| 13 | Zoom Scribe Pro v2.1 | REST, WebSocket (Zoom) | Live partial results ('Captions') = preview feature; large AA rewrite gap | n/r for Live | 120 min; 30 s idle | [4] 'Speaker N' per segment; fewer than 20 advised | GA |
| 14 | Nari Labs Qwen3-ASR Fast | WebSocket (Nari Labs) | n/r | auto-finalise at 36 s (commit_reason max_duration); connection stays open | 36 s per utterance | [0] none | GA |
| 15 | Soniox STT real-time v6 | WebSocket, SDK (Soniox) | yes (AA) | n/r | 5 h per WebSocket | [4] per-token label; up to 15; may flip | GA |
| 16 | MAI-Transcribe-2-Streaming | WebSocket, SDK (Microsoft Foundry / Azure Speech) | delta (finalised text) plus intermediate (provisional suffix) events | none server-side: client sends commit | 1 h per session | [0] none | preview |
| 17 | Universal-Streaming English | WebSocket, SDK (AssemblyAI) | yes (AA) | n/r | 3 h per session | [4] up to 10 (archived docs; deprecated model) | deprecated |
| 18 | Scribe v2 Realtime | WebSocket, SDK (ElevenLabs) | yes (AA) | n/r | n/r | [0] none (diarize returns invalid_request) | GA |
| 19 | Resonant-1 | WebSocket (Reson8) | yes (AA) | Turns endpoint needs retuned turn-end thresholds on migration | no hard limit | [4] speaker_id 0-7 per session; up to 8 | deprecated |
| 20 | Speechmatics Linden 1 (Agent STT) | REST, WebSocket, SDK (Speechmatics) | yes (AA) | a speaker change closes the segment; turn messages on /v2/agent | 48 h realtime session | [6] S1.. per segment in order first heard; max_speakers settable | unknown |
| 21 | Pulse STT | REST, WebSocket, SDK (Smallest AI) | yes (AA); interim events carry no speaker | n/r (end-of-turn only in Pulse 2.0, Enterprise) | 24 h per transcription | [4] per-word integer + confidence on finals; Enterprise-only per catalogue | GA |
| 22 | Saidwire Wire-1 (saidwire-en, build 2026-10-30) | WebSocket, REST, SDK (Saidwire) | n/r | client Finalize (Coval ran with endpointing=false) | 4 h per stream | [0] none (diarize accepted and ignored) | GA |
| 23 | Ink Preview | WebSocket, SDK (Cartesia) | yes (AA) | turn events (voice-agent end-of-turn markers) | n/r | [0] none | preview |
| 24 | Ink 2 | WebSocket, SDK (Cartesia) | yes (AA) | turn events (voice-agent end-of-turn markers) | n/r | [0] none | GA |
| 25 | Amazon Transcribe | REST, HTTP/2, WebSocket, SDK (AWS) | yes (IsPartial); stabilisation low / medium / high | segments split on a pause or a speaker change | 8 h | [6] spk_0..spk_29; up to 30 | GA |
| 26 | Azure Speech standard speech-to-text | REST, WebSocket, SDK (Microsoft Azure AI Speech) | yes (AA); intermediate results can carry speaker ids (opt-in) | n/r | 240 min with diarization | [4] Guest-n ids; per participant | GA |
| 27 | Speechmatics Enhanced | REST, WebSocket, SDK (Speechmatics) | yes (enable_partials; typically under 500 ms; 10-25% less accurate than finals) | max_delay 0.7-4 s (default 4 s), flexible or fixed mode | 48 h realtime session | [6] per-word S1..; max_speakers settable, no default limit; speaker enrolment | GA |
| 28 | Sprag Rhythm | REST, WebSocket (Sprag) | yes (AA) | n/r | n/r | [0] none in realtime (REST only) | GA |
| 29 | Cloud Speech-to-Text latest_long | REST, gRPC, SDK (Google Cloud Speech-to-Text V2) | n/r | n/r | about 5 min per stream (endless-streaming pattern) | [4] V1 only, en-US, min/max 2 / 6 by default | GA |
| 30 | GPT-4o Transcribe | REST, SDK (OpenAI) | n/r | n/r | n/r | [0] none | deprecated |
| 31 | Gemini 3.5 Transcribe (+ Live variant) | REST, WebSocket, SDK (Google Gemini API) | yes (AA) | n/r | 10 min live session | [0] none live (file mode up to 8) | GA |
| 32 | Krisp Realtime STT for Agents v1 | WebSocket (Krisp) | fast partials, finals, end-of-turn events | end-of-turn events; {finalize} forces a turn end | not stated | [0] none | beta |
| 33 | Voxtral Mini 4B Realtime 2602 | REST, WebSocket, SDK (Mistral AI) | yes (AA) | n/r | n/r | [0] none (diarize not compatible with Realtime) | GA |
| 34 | Gradium Speech-to-Text | REST, WebSocket, SDK (Gradium API) | yes (AA) | semantic VAD and end-of-turn signals | 50 min (120 min on plan L) | [0] none | GA |
| 35 | Qwen3-ASR-Flash-Realtime | WebSocket, SDK (Alibaba Cloud Model Studio) | yes (AA); large rewrite gap | server_vad (800 ms default silence) or manual commit | unlimited per guide; manual mode about 60 s | [0] none | deprecated |
| 36 | Yoob-ASR-Turbo v1 | REST, WebSocket, SDK (Yoob) | yes (AA) | n/r | 60 min of audio per session | [0] none | GA |
| 37 | Modulate Velma-2 STT Streaming English v2 | WebSocket (Modulate) | partials about every 1.5 s; last words can be revised | endpointing=true gives one final per pause-delimited segment | not stated | [4] zero-based index on finals only; fixed at finalisation; up to 10 slots | deprecated |
| 38 | Lokutor Conv 2.0 | REST, WebSocket, SDK (Lokutor) | isFinal flag (AA partial rows) | about 0.7 s silence, 0.3 s with semantic endpointing; end_of_turn probability | utterance up to 30 s | [0] none live (diarization batch-only) | GA |
| 39 | StepAudio 2.5 ASR | WebSocket (StepFun Open Platform) | final flag on result events (AA) | n/r | n/r | [0] none | unknown |
| 40 | GPT-Realtime-Whisper | WebSocket, WebRTC (OpenAI) | yes (AA) | n/r | n/r | [0] none (not supported in Realtime transcription) | GA |
| 41 | GPT-Live-Transcribe | WebSocket, WebRTC, SDK (OpenAI) | yes (AA) | no server VAD: turn detection null, client commits | not documented | [0] none | GA |
| 42 | Alebex STT (streaming speech-to-text) | WebSocket (Alebex) | each partial re-transcribes the whole utterance; turn_state field | start/end per turn or reset; separate vad messages | no cap stated; 10 s idle | [0] none | GA |
| 43 | Krisp Realtime STT for Humans v1 | WebSocket (Krisp) | provisional vs committed diarization segments | n/r | not stated | [4] session-scoped integers; maximum not stated | beta |
| 44 | Chirp 3: Transcription | REST, gRPC, SDK (Google Cloud Speech-to-Text V2) | yes (AA) | n/r | n/r | [0] none (StreamingRecognize rejects diarization_config) | GA |
| 45 | Chirp 2 (Cloud Speech-to-Text V2) | REST, gRPC, SDK (Google Cloud Speech-to-Text V2) | n/r | n/r | n/r | [0] none | GA |
| 46 | Rev Reverb ASR | REST, WebSocket, SDK (Rev.ai) | yes (AA) | enable_speaker_switch increments speaker_id on a change | n/r | [2] turn-change markers only | GA |
| 47 | Voxtral Mini Transcribe Realtime 3 | REST, WebSocket, SDK (Mistral AI) | yes (AA); large rewrite gap | diarize not compatible with turn_detection | n/r | [4] speaker_n on segments; preview | preview |
| 48 | Gladia Solaria-1 | REST, WebSocket, SDK (Gladia) | yes (AA) | n/r | 3 h per live session | [0] none documented live (priced add-on, no API parameter) | GA |

### 4.2 Local (7 ranked models)

| Rank | Model | Runtimes | Streaming mechanism | Partial results | Session | Speaker labels [attribution-stream 0-6] | Lifecycle |
|---|---|---|---|---|---|---|---|
| 1 | NVIDIA Nemotron 3.5 ASR Streaming 0.6B | NeMo; NeMo-Speech.cpp (GGUF; CPU, CUDA, Metal, Vulkan) | cache-aware streaming, chunks 80 / 160 / 320 / 560 / 1,120 ms | n/r | continuous | [4] none native; paired with NVIDIA's separate 8-speaker diarizer in NVIDIA docs | GA |
| 2 | Moonshine Streaming Medium | Moonshine Voice (Python, JS/WASM, iOS, Android, desktop, Raspberry Pi); transformers | sliding-window encoder, 80 ms lookahead | n/r | decoder latency grows with transcript length | [4] none native; add-on identify_speakers (pyannote community-1 + streaming VBx) | GA |
| 3 | Moonshine Streaming Small | as Medium | as Medium | n/r | as Medium | [4] as Medium | GA |
| 4 | Moonshine Streaming Tiny | as Medium | as Medium | n/r | as Medium | [4] as Medium | GA |
| 5 | Whisper tiny | whisper.cpp, WhisperKit, faster-whisper, transformers.js, sherpa-onnx and others | simulated: 30-s windows re-decoded | n/r | unlimited file length by sliding window | [0] none | GA |
| 6 | Whisper base | as Whisper tiny | simulated: 30-s windows re-decoded | n/r | as tiny | [0] none | GA |
| 7 | Vosk en-us 0.22 (large) | Vosk API (Kaldi; Python, Java, Node.js, C#, C++, Rust, Go), vosk-server (WebSocket, gRPC) | native chunk-by-chunk streaming | n/r | any length | [0] none (separate x-vector speaker model, not diarization) | GA |

## 5. Charts

| Chart | What it shows | Key rows |
|---|---|---|
| [r-cloud-realtime](charts/r-cloud-realtime.svg) | C1 rank stability, best 40 of 48 (AA included, internal use) | Table in 2.3 |
| [r-local-realtime](charts/r-local-realtime.svg) | C2 rank stability, 7 models | Table in 3.2 |
| [c3 AA streaming WER vs latency](charts/c3-aa-streaming-wer-vs-latency.svg) | AA streaming WER against mean time to final, 41 points, 6 Pareto-optimal (internal use) | below |
| [c4 Coval WER vs latency](charts/c4-coval-wer-vs-latency.svg) | Coval pooled WER against p50 final latency, 27 points, 4 Pareto-optimal | below |
| [p-cloud-realtime-score-vs-price-noaa](charts/p-cloud-realtime-score-vs-price-noaa.svg) | Board score against effective list price, no-AA variant, 30 points, 4 Pareto-optimal (shareable) | below |
| [p-cloud-realtime-score-vs-price](charts/p-cloud-realtime-score-vs-price.svg) | The same with AA rows, 41 points, 5 Pareto-optimal (internal) | below |

![Cloud real-time: score vs price, no-AA variant](charts/p-cloud-realtime-score-vs-price-noaa.svg)

Pareto-optimal points, no-AA variant (price is the effective list price of the cheapest pay-as-you-go streaming tier, with a diarization surcharge where documented):

| Model | Effective list price, USD per audio hour | Board score (as plotted) | Rank with AA |
|---|---|---|---|
| Soniox STT real-time v5 | 0.12 | 6.80 | 5 |
| Muse Voice Transcribe 1.0 | 0.18 | 7.00 | 3 |
| AirCaps AI Live-1 | 0.2 | 7.59 | 1 |
| Gemini Transcribe Live 1 | 0.38 | 7.72 | 9 |

Pareto-optimal points with AA rows (internal; *Source: Artificial Analysis (artificialanalysis.ai); internal use only*):

| Model | Effective list price, USD per audio hour | Board score (as plotted) | Rank with AA |
|---|---|---|---|
| Lokutor Conv 2.0 | 0.084 | 3.77 | 38 |
| Sprag Rhythm | 0.09375 | 4.77 | 28 |
| Soniox STT real-time v5 | 0.12 | 7.10 | 5 |
| Muse Voice Transcribe 1.0 | 0.18 | 7.31 | 3 |
| AirCaps AI Live-1 | 0.2 | 7.59 | 1 |

The full-board frontier includes Lokutor Conv 2.0 and Sprag Rhythm because they are the cheapest, not because they score well. Soniox v5 sits on both frontiers and is deprecated.

![Streaming accuracy vs latency, Coval](charts/c4-coval-wer-vs-latency.svg)

Coval Pareto-optimal points (pooled WER on the voice-agent set against p50 time to final, Tier A accuracy and Tier B latency; one evaluator, so these are comparable with each other):

| Point | Latency, ms | WER, % |
|---|---|---|
| zoom-scribe-en-pro-v2.1 | 107.3 | 1.168 |
| assemblyai-stt-3-7-realtime-agent | 51.7 | 1.448 |
| zoom-scribe-en | 45.4 | 1.494 |
| aircaps-live-1 | 15.0 | 1.548 |

AA Pareto-optimal points (final WER against mean time to final; *Source: Artificial Analysis (artificialanalysis.ai); internal use only*):

| Point | Latency, ms | WER, % |
|---|---|---|
| Zoom Scribe V2.1 Pro Live | 660.1 | 2.44 |
| MAI-Transcribe-2-Streaming | 127.6 | 2.514 |
| ElevenLabs Scribe v3 Live | 81.2 | 2.862 |
| Soniox v4 Real-Time | 62.0 | 4.491 |
| Soniox v5 Real-Time | 54.0 | 4.497 |
| Universal Streaming English | 34.1 | 8.178 |

The AA chart plots "Soniox v4 Real-Time" and "Soniox v5 Real-Time" as separate points, although the v4 id has resolved to v5 since 2026-06-30 (catalogue merge note), so the two points measure one model twice. Reported to the coordinator.

## Limitations and open questions

- **No evaluator measures the meeting case.** Streaming WER, latency and stability are measured on single-speaker voice-agent turns (Coval, Pipecat, AA AgentTalk), read speech (Picovoice, WildASR) and earnings calls (AA Earnings22). There is no streaming benchmark on multi-speaker, far-field meeting audio, and no endpointing-error or end-to-end latency measurement. 07c proposes the protocol.
- **Latency is anchored differently by each evaluator and mostly assumes a finalise signal** (1.2). Coval's latency rests on one clip from one region with 47 probes in 24 hours. Soniox v6 (80 vs 270 vs 287 ms) is unresolved.
- **AA dependence.** The full C1 ranking uses AA rows and is internal; 14 models drop out and several others move without AA. The 34-model no-AA ranking is the only one that may feed presets. AA's website Terms of Use (S-WS03-041, §3.3, no scraping) conflict with how the rows were collected: a counsel item carried in 12.
- **Rank 1 is thin.** AirCaps AI Live-1 has evidence from Coval only, no speaker labels, and default training on customer audio. Treat C1's top four as a cluster.
- **Vendor-run evidence.** Live diarization quality is competitor-run (AssemblyAI) and all of C2 is vendor-run (Picovoice), both Tier C. AssemblyAI-STT-3.7-Realtime-Agent documents the same streaming diarization as Universal-3.6 Pro Realtime, but the vendor-run DER row measures the latter.
- **Identity and lifecycle.** Zoom ranks 2 and 13 may be one callable id. The MAI-Transcribe-2-Streaming preview retirement date (2026-12-04) has passed and its status is unclear. Soniox v5 is removed on 2026-12-15. Qwen3-ASR-Flash-Realtime goes offline 2027-03-01. Voxtral Mini 4B Realtime 2602 was measured on a deprecated API route (retires 2027-04-30; weights unaffected). The Reson8 price conflict (AA $1.34/h against the vendor's EUR 0.16 and 0.24 per hour) is unresolved; Rumble-2's cost score (rank 4) uses the vendor's EUR price page.
- **Pages not re-verified** because the site returned HTTP 503 from the research network: Meta's Muse model page benchmark charts and mistral.ai/news. Their facts keep the recorded evidence tier.
- **Open licence and privacy items that touch this section:** the Sortformer weight licence conflict (WS08 COM-F07), NVIDIA licence labelling drift for Nemotron records, pyannote 4.x default telemetry for any pyannote-based live diarization path, and Mistral Voxtral Realtime 3's Public Preview terms (no ZDR; preview data may be used for training). Resolution belongs to 09b and counsel.
- **Combinations are proposed.** Any streaming ASR plus separate diarizer pairing is a proposed architecture, not tested here (06b).

## Sources used

**Evaluators and leaderboards.** S-WS03-009 (Artificial Analysis streaming; registry alias S-WS01C-079; internal use only), S-WS03-026 (Coval Benchmarks, open runner), S-WS03-027 (Pipecat stt-benchmark), S-WS03-012 (Picovoice speech-to-text-benchmark), S-WS03-022 (WildASR, arXiv 2603.25727), S-WS05-028 (AssemblyAI benchmarks, vendor-run live diarization), S-WS03-040 and S-WS03-041 (Artificial Analysis data and website terms).

**Lifecycle and vendor documentation.** S-WS03-045 (AssemblyAI model versions and deprecations), S-WS03-042 (Gemini API deprecations), S-WS01A-021 (MAI-Transcribe), S-WS07-195 (Microsoft Learn, recognize speech), S-WS03-071 (Moonshine Streaming model metadata), S-WS12ORPHB-001 to -006 and -008 (AirCaps AI documentation and pipecat-aircaps), S-WS01A-087 to -089 (Zoom Scribe API, live mode and speech configuration), S-WS01A-082 (Meta Muse speech-to-text), S-WS01B-003, -005 and -006 (Speechmatics models, realtime limits and realtime diarization), and the per-model documentation URLs in the tables above, recorded in `data/source-registry.csv` and in each model's `source_ids`.

**Read directly for this section on 2026-12-14 (not yet in the registry):**

- Amazon Transcribe, streaming and partial results, partial-result stabilisation: https://docs.aws.amazon.com/transcribe/latest/dg/streaming-partial-results.html
- Speechmatics, realtime output (`max_delay`, partials, accuracy trade-offs): https://docs.speechmatics.com/speech-to-text/realtime/output
- Microsoft Learn, recognize speech (post-stream refinement): https://learn.microsoft.com/en-us/azure/ai-services/speech-service/how-to-recognize-speech

**Workstream and scoring files.** `workstreams/WS03-leaderboards-performance.md` (§3.3, §3.4, §3.8, §4 C7–C9), `workstreams/WS05-speaker-diarization.md` (§4.3, §4.4), `data/scoring/wiring-decisions.md` (W2, W3, W5, W10, W21), `data/scoring/derived/cloud-realtime--*.csv`, `local-realtime--*.csv`, `data/scoring/tables/attribution-stream.d/`, `data/reconcile/identity-and-conflicts-summary.md` §5, `charts/CHARTS.md`.
