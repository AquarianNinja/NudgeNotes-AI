# WS06 — Real-World Meeting Audio, Preprocessing and Platform Capture Intelligence

**Workstream:** WS06 (spec Agent 06) · **Date:** 2026-12-12 (sources accessed 2026-12-12/13) · **Status:** AUDITED (WS10 corrections applied 2026-12-13; see the final section)

> Everything here is **published evidence**. This workstream did not run a benchmark, test a device, install a
> tool or perform an audit. Numbers keep the evaluator, dataset and conditions of the original source; see
> `data/partials/WS06-benchmarks.csv` (166 rows) and `data/partials/WS06-sources.csv` (245 sources).
> Part 4 is a high-level summary of primary legal sources and **is not legal advice**.

Companion files:
- `data/partials/WS06-benchmarks.csv`: rows B-WS06-001 to 106 cover robustness and enhancement evidence; rows B-WS06-300 to 359 cover tools (VAD, aligners, enhancement, separation, voice isolation). Rows 106 and 351–359 were added in the WS10 audit.
- `data/partials/WS06-sources.csv`:
  - S-WS06-001 to 052: papers and ASR guidance.
  - S-WS06-200 to 271: platform and legal sources.
  - S-WS06-300 to 370: tool sources.
  - S-WS06-371 to 420: sources added in the WS10 audit (tool, platform and legal re-checks).
- `data/partials/WS06-models.json`: 34 records for preprocessing, VAD, separation and alignment tools.

---

## 1. Scope and method

**Questions:** spec §06 Agent 06, plus §07, §14, §15 and §18. The work had four parts:
1. Robustness of ASR under real meeting conditions.
2. Preprocessing: when it helps, when it hurts, and which tools to use, with licences.
3. Platform capture rules from official documentation as of December 2026.
4. Lawful capture workflows based on consent.

**Method:**
- **Discovery tools.** WebSearch was unavailable in this environment: every call returned a Bedrock error, `web_search_20250305` unsupported. DuckDuckGo returned a captcha. Discovery therefore used:
  - the arXiv export API (`export.arxiv.org/api/query`), with about 20 keyword queries;
  - direct WebFetch of known official URLs at developer.apple.com, support.apple.com, developer.android.com, source.android.com, support.google.com, learn.microsoft.com, support.microsoft.com, MDN, W3C, Chrome, WebKit, Zoom, Twilio, Cornell LII, RCFP, the Washington State Legislature, EUR-Lex and ICO;
  - repositories and model cards on GitHub, Hugging Face and PyPI.
- **Papers.** Full text was read through arXiv HTML or ar5iv when available. Where only the abstract was read, the source note says so.
- **Division of work.** Two forked sub-agents of this workstream did tool verification (Part 2 tools) and platform/legal documents (Parts 3–4). Their outputs were merged into the files above. Everything they fetched was also by WebFetch.
- **Evidence tiers** follow `_AGENT-BRIEF.md` §2. Vendor and model-card numbers are Tier C even when the method looks rigorous. arXiv papers are Tier B. Open ASR Leaderboard runs are Tier A in principle, but the per-dataset CSVs are gated (HTTP 401), so leaderboard numbers here come from the paper (Tier B).
- **Out of scope:** running models or measuring audio. §3.6 gives a reproducible protocol for doing that later.

## 2. Discovery log

| Area | Candidates considered | Used | Rejected / not used (why) |
|---|---|---|---|
| Meeting benchmarks / challenges | CHiME-6, CHiME-7/8 DASR, CHiME-9 (MCoRec, ECHI), NOTSOFAR-1, AMI IHM/SDM, LibriCSS, Libri-adhoc40, HRRE, VOiCES, DiPCo, Mixer 6 | CHiME-7/8 review, NOTSOFAR summary and dataset papers, USTC/BUT/NTT system papers, LibriCSS, CHiME-9 papers, Whisper Table 2 (AMI/CHiME-6/CallHome/SWB) | VOiCES (not fetched, so no numbers); Libri-adhoc40 and HRRE (abstracts only, no replay-versus-original WER); ThyVoice SI-cpWER paper (S-WS06 not created: vendor system, abstract only); Dixtral (abstract figure-to-dataset mapping unclear) |
| Robustness suites | Speech Robust Bench (SRB), ESB, Open ASR Leaderboard (short-form, long-form, private data) | SRB Table 1; Open ASR paper Table 5; leaderboard Space source and blogs | ESB paper not fetched; leaderboard per-dataset CSVs gated (401), so no correlation could be computed from primary data |
| Enhancement helps or hurts | ~19 arXiv papers on artifacts, observation adding and switching; medical "de-noising hurts"; SAM-Audio separation; polar projection; DNS and AEC challenge papers; Google mask-scalar AEC/Cleanformer | 14 papers recorded (S-WS06-002, 015–022, 034–036) | Audio-visual SE and watermark-attack papers (off-topic); VoIP perceptual-quality paper (no ASR results) |
| Codecs / telephony | 8 arXiv codec hits; ~13 telephony hits | Drude (Opus, multi-channel); Parakeet v2 µ-law card; Google Cloud best practices; SRB audio-processing category | Neural-codec papers with no WER against uncompressed audio; quantum-optics false positives |
| Packet loss | 4 arXiv hits | Dissen et al. (Whisper base/large-v2, FLEURS, PLC Challenge blind set) | Adversarial or AMD papers (not ASR degradation from loss) |
| Hallucination / silence | 18 arXiv hits | Careless Whisper, Barański, Calm-Whisper, Zolkepli room tone, SAE steering, projection, CAST, LLM-decoder bias, AssemblyAI (C), NVIDIA Canary/Parakeet (C) | Codec "phonetic hallucination" papers; astronomy denoising |
| Jargon / mixed language | ~6 hits | PROFASR-Bench, German medical benchmark, CAFE | AfriSpeech-MultiBench (abstract has no numbers); medical fine-tunes reporting only LibriSpeech |
| Tools (Part 2) | 40+ tools: VAD, NS, AEC, WPE, separation, alignment | 34 records in `WS06-models.json` | NVIDIA Maxine page (HTTP 503); Krisp benchmark page (not rendered by WebFetch; read with curl in the WS10 audit); SpeexDSP licence (403 on gitlab; GitHub mirror COPYING read in WS10); Microsoft DNS baselines (not attempted) |
| Platforms (Part 3) | ~65 Apple/Google/Microsoft/W3C/MDN/Chrome/WebKit/Zoom/Teams/Google Meet/Twilio pages | 64 official-docs sources (S-WS06-200 to 265) | Zoom Meeting SDK raw-data page and RTMS consent page (404); Windows Voice Clarity (404); Vonage (not fetched) |
| Consent (Part 4) | US federal, RCFP 50-state guide, Washington RCW, CA PC §632, 47 CFR 64.501, GDPR, ePrivacy, ICO, India DPDP | §2511, RCFP, RCW 9.73.030, GDPR, ePrivacy, ICO; added in WS10: 47 CFR 64.501 (govinfo) and the PIB DPDP Rules backgrounder | CA §632 (403, and a Cloudflare challenge again in WS10): Not Independently Verified. eCFR/LII 47 CFR 64.501 failed, but govinfo text was read in WS10. MeitY DPDP returned 403; the government (PIB) summary was read in WS10 |

---

## 3. Findings

### 3.1 Part 1 — Robustness under real meeting conditions

#### 3.1.1 Condition-by-condition evidence

| Condition | Strongest evidence (benchmark ids) | Magnitude | Tier | Product implication |
|---|---|---|---|---|
| **Far-field / conference-room acoustics** | Whisper large-v2: AMI IHM 16.9 → AMI SDM1 36.4 WER on the same meetings (B-WS06-032/034). Whisper's CHiME-6 figures use the worn binaural mics, so they are not far-field evidence (B-WS06-030). CHiME-7/8 (arrays, with diarization): best CHiME-6 tcpWER is still "above 30%" (S-WS06-003). NOTSOFAR-1 eval best tcpWER: single-channel 22.2, multi-channel 10.8; baselines 41.4 and 28.3 (B-WS06-052 to 055) | One distant mic roughly **doubles** WER compared with a close-talk mic on the same meetings | B | Far-field is the dominant error source. Prefer close mics, per-participant streams or arrays. Never rank meeting models on close-talk data |
| **Phone-speaker playback (loudspeaker → room → mic)** | LibriCSS: the same utterances score 4.9% WER anechoic and **11.8%** when replayed through a loudspeaker in a meeting room (no overlap, 2020 hybrid ASR) (B-WS06-071/072). Google Rerecorded v2 "Reverb" (speech played and re-recorded in a room on a 5-mic array, ambient noise only): 6.4 WER without front-end vs 7.2 on simulated reverb, for a frozen 2022 RNN-T trained on ~400k h (B-WS06-106) | Replay plus room alone gave **≈2.4×** WER in LibriCSS (2020 hybrid ASR) but little or no loss for Google's large RNN-T | B | No study found measures *modern* ASR on a **phone loudspeaker** recorded by a second device. This is a top gap, and §3.6 adds a dedicated test set. Expect the narrowband telephone channel, loudspeaker distortion and room effects to stack |
| **Telephone band / µ-law (G.711-like)** | Parakeet-TDT-0.6B-v2: average 6.05 → 6.32 (+4.5% rel; the card prints −4.10%); AMI 11.16 → 11.98 under 16 kHz → 8 kHz µ-law → 16 kHz, greedy decoding, no LM (B-WS06-092). Whisper large-v2: CallHome 17.6, Switchboard 13.8 (B-WS06-036/038). SRB "audio processing" (resampling, low-/high-pass): whisper-base NWERD 88.8 vs large-v2 12.7 (B-WS06-013/014) | Small penalty for large modern models; **large penalty for small models** | C (Parakeet), B (SRB, Whisper) | On-device small models are the most fragile to band-limited phone audio. Check this before offering "tiny" or "base" models for phone capture |
| **Codec compression (Opus, AMR, MP3)** | Google Cloud official guidance: lossy codecs (mp3, m4a, mu-law, a-law) "may reduce accuracy"; if lossy, use AMR_WB, then OGG_OPUS (S-WS06-051). Drude: Opus-based multi-channel coding with 37.5% bitrate reduction or 5.1% relative WER reduction at fixed bitrate (S-WS06-025) | No independent study found giving WER vs bitrate (MP3 32–128 kbps, Opus 12–32 kbps, AMR-NB/WB) for Whisper/Parakeet/Canary or cloud APIs | C / B | Store and upload **lossless or high-bitrate** audio (FLAC/PCM; if lossy, Opus ≥ 32 kbps is a *proposed* floor, unmeasured). Avoid transcoding chains. Measure in §3.6 |
| **Environmental / traffic noise** | Parakeet-TDT-0.6B-v2 + MUSAN: average 6.05 → 11.88 at 0 dB; **AMI 11.16 → 25.43** (B-WS06-088 to 091). SRB environmental-noise NWERD is low for large models: Parakeet-RNNT 4.2, Canary 4.4, Whisper large-v2 3.1 (B-WS06-002/006/010). Whisper beats all 14 LibriSpeech-trained models below 10 dB SNR pub noise (S-WS06-005) | At 0 dB, AMI loses **+14.3 pp** (+128% rel) vs +2.7 pp for LibriSpeech-clean (+160% rel from a 1.69 base). Meeting audio loses far more absolute accuracy at the same SNR | B / C | Large modern models tolerate stationary noise well. Do not add a denoiser to "fix" noise for them (§3.2.2) |
| **Background conversations / babble** | NOTSOFAR-1: "Transient noise and laughter have the most significant impact" on single- and multi-channel systems (S-WS06-004). Google re-recorded babble: 61.3 → 31.9/28.5 with a **multichannel** front-end (S-WS06-034). Krisp (vendor, Tier C): Voice Isolation 2.5 cut pooled WER 23.2 → 6.2 over 265 of its own recordings and 11 STT configurations, and 31.8 → 6.3 where colleagues share the room. Its reference transcript is empty while a co-located second voice speaks, so the gain counts removing that voice (B-WS06-348/358/359) | Large but setting-dependent | B / C | In meetings, "background" voices are often participants. Voice-isolation features that remove them delete legitimate speech (§3.2.2) |
| **Reverberation / echo** | SRB spatial (echo, simulated and real RIR) NWERD: Whisper large-v2 **4.5**, Parakeet-RNNT-1.1B 11.8, Canary-1B **15.3** ("particularly sensitive to echo, real RIR"; B-WS06-003/007/011). Device echo: frozen RNN-T at SER 0 dB scores 58.0 WER with no AEC and **12.0** with neural AEC (B-WS06-098/099) | Architecture-dependent sensitivity; echo from own playback is catastrophic without AEC | B | Use OS AEC **only** when the same device plays far-end audio. Benchmark reverberant rooms per model rather than assuming |
| **Low-quality / mismatched microphones** | CHiME-8: Mixer 6 has a ~10 dB channel-quality gap between devices; CHiME-6 DER varies >10% between mics; "Systems optimized for CHiME-6 often performed worse on Mixer 6 and vice versa" (S-WS06-003) | Qualitative plus channel spread | B | No model-level consumer-mic study was found (gap). Detect clipping and very low SNR at capture time and warn the user |
| **Different speaker volumes / distances** | LibriCSS covers 33–409 cm loudspeaker distance (aggregate only). SRB includes gain perturbations but publishes no per-model numbers. Google guidance: "Do not use automatic gain control (AGC)" (S-WS06-051). VAD miss rates: WebRTC VAD misses 64% of speech on FLEURS-VAD-102 (vendor run; B-WS06-319) | Unquantified for ASR | C / B | Quiet or distant speakers are lost mainly by **VAD gating and over-suppression**, not only by ASR. Use neural VAD with conservative thresholds and keep the raw audio |
| **Overlapping speakers** | LibriCSS, no separation: 0% → 10/20/30/40% overlap gives 11.8 → 18.8/27.2/35.6/**43.3**; 7-ch MVDR at 40% gives 21.7 (B-WS06-075/077). CHiME-9 MCoRec (>90% overlap, up to 4 parallel conversations): best dev ~32–34% WER (B-WS06-101/102). MCoRec analysis: overlap "alone does not explain" gaps (S-WS06-039) | WER roughly **3.7×** from 0% to 40% overlap (single stream) | B | Overlap needs multi-channel or separation plus target-speaker ASR. Single-stream products will show high error in heated discussions. Report cpWER/tcpWER, not WER |
| **Interruptions / rapid turns** | CHiME-7/8: tcpWER vs JER Pearson **0.93** (Spearman 0.89) for the top system per team, macro-averaged over CHiME-6, DiPCo and Mixer 6 (B-WS06-058). NOTSOFAR: "lower DER does not necessarily translate to lower tcpWER" (S-WS06-004). CHiME review: speaker-counting errors "propagate catastrophically" (S-WS06-003) | Diarization quality is tightly coupled to speaker-attributed WER | B | Evaluate ASR and diarization *together* (cpWER/tcpWER). No study found that isolates backchannel deletions (gap) |
| **Poor connectivity (streaming packet loss)** | Whisper large-v2, FLEURS-fr, frame zeroing: 7.2 (0%) → 8.5 (10%) → 10.3 (20%) → 16.0 (30%) → 48.3 (50%). Whisper base: 24.7 → 48.6 at 20%. Interspeech-2022 PLC blind set: large-v2 15.4 with zero-fill vs **16.2 with tPLCnet concealment** (B-WS06-041 to 051) | Large model: +18% rel at 10% loss, +43% rel at 20%, severe beyond 30%. Small model doubles WER at 20%. **Neural PLC hurt the strong model** | B | Make the **local recording authoritative**. Treat streaming as a live preview and re-transcribe from the lossless local copy. Do not insert PLC before a strong ASR |
| **Technical jargon** | PROFASR-Bench (Whisper and Qwen-Omni families): "lightweight textual context produces little to no change in average WER, even with oracle prompts" (S-WS06-037). German medical benchmark (29 models): best WER <3%, but terminology errors much higher for others (S-WS06-046) | Prompting is not a reliable fix for open models | B | Vendor key-term features (WS01/WS04) need independent verification. Track entity/term recall separately from WER |
| **Mixed language / accents** | SRB: Canary-1B Spanish clean WER 3.2, but accented-Spanish NWERD **699.9** (WERD 205%) (B-WS06-016). CAFE code-switching (Algerian/French/English): even the best reported Whisper-based pipeline (data processing plus advanced decoding) reaches only WER 53.8% (B-WS06-105). WS07 holds the full multilingual and code-switch evidence | Clean-language WER can hide catastrophic accent or code-switch failure | B | Rank multilingual models on accented and code-switched sets only |
| **Long silences (hallucination)** | whisper-large-v3: words emitted on **61.9%** of 42 pure room-tone clips (B-WS06-060); 86.88% non-speech hallucination rate on another set (B-WS06-061). Careless Whisper: ~1% of API transcripts had hallucinated phrases, **38%** of them harmful, more for speakers with long pauses (B-WS06-062). Silence injection amplifies Whisper accent bias up to 4.64× (S-WS06-023). Mitigations: VAD gating (WhisperX); CAST's full cascade (hierarchical VAD plus language ID, lyrics routing and hallucination repair around frozen Whisper large-v3) cut normalized WER 6.99 → 5.36 against WhisperX on 100 in-house TV assets (B-WS06-103); Calm-Whisper (>80% reduction); bag-of-hallucinations filter | Very high on non-speech for Whisper-family decoders | B (C for vendor claims: AssemblyAI's research Universal-1 gave blank output on ~90% of non-speech clips, where Whisper large-v3 and Canary-1B almost always emitted text (B-WS06-070); NVIDIA adds non-speech to Canary/Parakeet training) | Meetings contain long silences (waiting, muted segments, breaks). **Always gate autoregressive and audio-LLM models with VAD**, and flag text emitted in non-speech regions |
| **Multi-hour recordings** | Whisper 30 s windows: long-form average 11.0 (greedy) → 10.0 with heuristics; failure modes include "repeat loops" and "complete hallucination" (B-WS06-039/040). WhisperX VAD cut-and-merge: Kincaid46 repeated 5-grams 131 → 75 (B-WS06-330). Open ASR paper subset tables: Canary-Qwen-2.5B 5.63 short-form (4th) → **11.2** long-form (ties Whisper large-v3 7.44 → 11.2); Parakeet-CTC-1.1B 7.40 → 12.9; ElevenLabs Scribe v2 (now the previous generation; Scribe v3 is current) 5.83 short-form (7th) → 7.32 long-form (1st); Cohere Labs Transcribe is 1st short-form (5.42) and the best open model long-form (9.73). The short-form and long-form averages use different datasets (B-WS06-081 to 087). Parakeet-TDT-0.6B-v3: 24 min single pass (full attention, A100 80 GB) or up to 3 h with local attention (S-WS06-042). CHiME-6 sessions are 2+ h. Qwen vendor test: WhisperX alignment drift of 2708 ms on 300 s concatenations, a 5-language average driven by non-English audio (English 227 ms, level with NFA; C, B-WS06-334/354) | Short-form rank is only a **weak** guide to long-form rank | B / C | Chunk with VAD, reconcile boundaries with word timestamps, run diarization at session level, and align per segment (§3.2.5) |

#### 3.1.2 Do clean-speech benchmarks predict meeting performance?

**Verdict: no.** Clean benchmarks are a necessary sanity check, not a predictor. Confidence is medium-high on the direction. No study found reports a correlation coefficient between LibriSpeech WER and meeting WER across many current models.

| Evidence | What it shows | Tier |
|---|---|---|
| Whisper paper Table 2 (S-WS06-005) | wav2vec 2.0 Large (`facebook/wav2vec2-large-960h`, no LM; mapping checked against Table 8) and Whisper large-v2 have **identical LibriSpeech test-clean WER (2.7)** with greedy decoding, yet Whisper makes 55.2% fewer errors on average elsewhere: CHiME-6 (worn binaural mics) 65.8 → 25.5, AMI SDM1 67.6 → 36.4, CallHome 34.8 → 17.6. Equal clean scores hid a 2× gap on meetings and telephone speech | B |
| Speech Robust Bench (S-WS06-001) | Whisper large-v2 has a *worse* clean WER (8.0) than Parakeet-RNNT-1.1B (5.9) and Canary-1B (6.0), but the *best* average robustness (NWERD 13.0 vs 15.0/17.5) and the best spatial robustness (4.5 vs 11.8/15.3): a rank inversion. Across the population, utility and robustness are positively correlated, more weakly for adversarial robustness, and model size correlates with robustness. No coefficients are published | B |
| Open ASR Leaderboard paper (S-WS06-030) | Mixed evidence. Canary-Qwen-2.5B (4th on short-form, 5.63) ties Whisper large-v3 on long-form (11.2), and ElevenLabs Scribe v2 (7th, 5.83) is 1st long-form (7.32). But the short-form leader, Cohere Labs Transcribe (5.42), is the best open long-form model (9.73), behind four closed systems. Ranks are within the paper's subset tables, and the short-form (8 segmented sets) and long-form (4 full-recording sets) averages use different datasets | B |
| CHiME-7/8 review (S-WS06-003) | Systems tuned for one far-field scenario often underperform on another. The authors question close-talk single-speaker benchmarks. Meeting-summary quality vs tcpWER is only PCC −0.51, so LLM summaries partly mask ASR errors | B |
| Open ASR Leaderboard private-data track (S-WS06-031/032/033) | In 2026 Hugging Face added private Appen, DataoceanAI, Voice Arena and Liva AI conversational sets explicitly "to address risks of overfitting to public datasets". Rank-change numbers are in the UI only and could not be extracted | A (platform) / B (blogs) |
| SRB accent result (B-WS06-016) | Canary-1B: clean Spanish 3.2 WER vs accented NWERD 699.9 | B |

**Recommendation to the coordinator:** compute Spearman rank correlations between the LibriSpeech-clean, AMI, Earnings-22 and long-form columns from the Open ASR Leaderboard data held by WS03. Label the result as a derived analysis. WS06 could not fetch the gated CSVs.

### 3.2 Part 2 — Preprocessing

#### 3.2.1 Tool inventory (details, versions and sources in `WS06-models.json`; tool sources S-WS06-300 to 370)

| Category | Tool (model_id) | Version (as of 2026-12) | Licence code / weights (as stated) | Commercial | Notes |
|---|---|---|---|---|---|
| VAD | `snakers4/silero-vad` | 6.3 (2026-11-23) | MIT / MIT | yes | README badge alt-text still says CC BY-NC (stale; LICENSE says MIT). <1 ms per 30 ms chunk on one CPU thread |
| VAD | `ten-framework/ten-vad` | 1.0 (wheel 1.0.6.10) | Apache-2.0 **with additional conditions** | **restricted** | No deployment competing with Agora; own benefit and direct end users only |
| VAD | `webrtc/webrtc-vad` (py-webrtcvad 2.0.10) | 2.0.10 (2017-01-07; wrapper unmaintained) | MIT + BSD-3-Clause | yes | Last in every vendor comparison (64% miss rate on FLEURS-VAD-102) |
| VAD | `nvidia/frame_vad_multilingual_marblenet_v2.0` | 2.0 (HF 2025-05) | Apache-2.0 / NVIDIA Open Model License | yes | 91.5K params; vendor ROC-AUC AMI 96.25. OML: ship the licence and attribution notice; rights end on guardrail bypass or IP litigation |
| VAD | `fireredteam/fireredvad` | 0.0.2 (weights 2026-02-12; standalone repo 2026-03-03) | Apache-2.0 | yes | Vendor FLEURS-VAD-102: F1 97.57, false alarms 2.69% |
| VAD | `funasr/fsmn-vad` | — | MIT (FunASR code) / Apache-2.0 (HF weights) | yes | 44% false-alarm rate in FireRed's test. Other FunASR checkpoints may carry the FunASR Model License v1.1 |
| VAD | `picovoice/cobra` | 3.0 (2025-12-15) | SDK Apache-2.0; engine proprietary (AccessKey) | restricted | On-device; engine terms Not Independently Verified |
| VAD / segmentation | `pyannote/segmentation-3.0` | 3.0, **deprecated** (vendor "Legacy", pyannote.audio 3.4.x) | MIT (gated) | yes | Powerset, 10 s chunks. The overlap-detection pipeline exists only in pyannote.audio ≤3.4.x (removed in 4.0.0) |
| Noise suppression | `xiph/rnnoise` | 0.2 (2024-04-15) | BSD-3-Clause | yes | 48 kHz; tiny |
| Noise suppression | `rikorose/deepfilternet` | 0.5.6 (2023-08-31, no release since) | MIT OR Apache-2.0 | yes | Maintenance risk |
| Noise suppression | `xiaobin-rong/gtcrn` | ICASSP 2024 | MIT | yes | 48.2K params; DNSMOS SIG falls 3.20 → 3.00 vs noisy (speech distortion) |
| Noise suppression | `alibabasglab/mossformer2_se_48k` (ClearerVoice-Studio) | — | Apache-2.0 | yes | No metrics on card |
| Noise suppression | `resemble-ai/resemble-enhance` | 0.0.1 (2023-12; unmaintained) | MIT | yes | Generative enhancer; hallucination risk not documented; research-grade |
| Noise suppression | `facebookresearch/denoiser` | 0.1.5 (2022-06-28), archived 2023-10-31 | **CC-BY-NC-4.0** | **no** | Deprecated (archived; still installable) |
| Music separation | `facebookresearch/demucs` | 4.1.0 (2026-07-11, from the maintained fork adefossez/demucs; original repo archived 2025-01-01) | MIT | yes | Music separator, not a speech denoiser. Low-maintenance |
| NS (proprietary) | `nvidia/afx-sdk` (Maxine Audio Effects) | User Guide 2026-09-22 | Proprietary (EULA not read; developer page 503) | unknown | Denoise, dereverb, Speaker Focus; NVIDIA GPU. The NGC SDK download is gated as "premium content"; terms Not Independently Verified |
| NS (proprietary) | `krisp/voice-sdk` (VIVA SDK and RTC SDK) | Voice Isolation 2.5 | Proprietary | restricted | Vendor benchmark (Tier C): pooled WER 23.2 → 6.2 on 265 of its own recordings, with a co-located second voice scored against an empty reference (B-WS06-358). The developers page still says −46% / −70% |
| AEC | `webrtc/aec3` | main | BSD-3-Clause | yes | Now includes a neural residual echo estimator directory |
| AEC / DSP | `xiph/speexdsp` | — | BSD-3-Clause (Xiph variant; COPYING on the GitHub mirror) | yes | Legal to confirm |
| Dereverberation | `fgnt/nara_wpe` | 0.0.11 (2024-09-10) | MIT | yes | Offline / block-online / frame-online WPE |
| Separation | `pyannote/speech-separation-ami-1.0` | 1.0, **deprecated** (vendor "Legacy"; pinned to pyannote.audio 3.3.2) | MIT (gated) | yes | PixIT joint diarization and separation, trained on AMI SDM |
| Separation | `speechbrain/sepformer-whamr`, `-wham16k-enhancement` | 2021 / 2022 | Apache-2.0 | yes | Trained on synthetic WSJ0-mix data |
| Separation | `desh2608/gss` (GPU GSS) | — | MIT | yes | CHiME workhorse; needs multi-channel audio plus RTTM |
| Separation | `asteroid-team/asteroid` | 0.7.0 (2023-10-12; no release since) | MIT | yes | Toolkit |
| ASR + alignment + diarization pipeline | `m-bain/whisperx` | 3.8.6 (2026-05-25) | BSD-2-Clause / default aligners mixed: fr, de, es, it, vi CC-BY-NC-4.0; en MIT; several declare no licence (§3.2.5) | restricted | No diarization model of its own: integrates pyannote community-1 (CC-BY-4.0, gated). Same model_id as the WS05 record (to be merged) |
| Alignment | `mahmoudashraf97/ctc-forced-aligner` | 1.0.2 | BSD-2-Clause / **default model CC-BY-NC-4.0** | restricted | README advises another model for commercial use. The default weights are the torchaudio MMS_FA checkpoint (count once) |
| Alignment | `torchaudio/mms_fa` | torchaudio ≥ 2.10 (current 2.11.1) | BSD-2-Clause / **CC-BY-NC-4.0** | restricted | `forced_align` retained in 2.10 (maintainer, 2026-01-21); usable commercially with a permissively licensed CTC model |
| Alignment | `nvidia/nemo-forced-aligner` | NeMo Speech v3.0.0 (2026-08-07; repo now NVIDIA-NeMo/Speech) | Apache-2.0 / per checkpoint | yes | CTC (or hybrid in CTC mode); handles 1+ hour audio |
| Alignment | `qwen/qwen3-forcedaligner-0.6b` | initial (2026-01) | Apache-2.0 / Apache-2.0 | yes | 11 languages, ≤5 min per call; HF lists 0.9B params. A third-party test found 990.1 ms boundary error at 300 s (§4 C13) |
| Alignment | `montrealcorpustools/montreal-forced-aligner` | 3.4.5 (2026-11-25) | MIT / CC-BY-4.0 (mfa-models) | yes (attribution) | Kaldi-based; 36.5 ms boundary error on Switchboard (English landline speech) vs 16.0 ms for a LoRA-Whisper boundary model (B-WS06-104) |
| Alignment | `jianfch/stable-ts` | 2.19.1 (2025-08-16), archived 2026-05-30 | MIT | yes | Deprecated (archived; still installable) |
| Alignment | `linto-ai/whisper-timestamped` | 1.15.9 (2025-09-09) | **AGPL-3.0** (PyPI metadata says GPLv3) | restricted | Copyleft |
| Alignment | `lowerquality/gentle` (canonical repo strob/gentle) | — | MIT | unknown | Minimal maintenance (last commit 2025-02-16) |

**OS-level processing** (platform documentation, S-WS06-207 to 211, 231, 235, 237, 246, 250, 251 to 253):
- **Apple:** Voice-Processing I/O / `setVoiceProcessingEnabled` (AEC + AGC); `setPrefersEchoCancelledInput` (iOS 18.2+, certain 2024+ iPhones); user-selected mic modes (Voice Isolation, Wide Spectrum), which apps can only read.
- **Android:** `VOICE_COMMUNICATION` (AEC/AGC), `VOICE_RECOGNITION`, `UNPROCESSED`; `AcousticEchoCanceler` and `NoiseSuppressor`, both device-dependent.
- **Windows:** processing modes (Communications vs RAW); Deep Noise Suppression effect type added in 24H2.
- **Browsers:** getUserMedia `echoCancellation` / `noiseSuppression` / `autoGainControl`, with defaults left to the UA (not specified in the spec or on MDN).

#### 3.2.2 When enhancement improves ASR and when it hurts

| Situation | Effect on ASR | Evidence | Tier |
|---|---|---|---|
| **Single-channel generic denoising in front of a strong, noise-trained ASR** (Whisper large-v3, Parakeet, Gemini 2.0 Flash, now deprecated) | **Hurts** | MetricGAN+ raised semWER in **40/40** configurations: mean +7.83 pp, up to +46.6 pp. Whisper large-v3 8.82 → 25.83 at 10 dB; even clean audio worsened by 1.3–3.2 pp (B-WS06-017 to 026; an EkaCare-authored study on in-house mock consultations with synthetic noise, kept at Tier B with a vendor caveat). SAM-Audio separation raised Whisper WER in every configuration while PSNR improved (B-WS06-067/068). Google Cloud: noise reduction "typically reduces recognition accuracy… All noise reduction processing should be disabled" (S-WS06-051) | B, C |
| Full-strength suppression vs partial | **Full strength erases the gain** | Whisper on VoiceBank+DEMAND: 6.44 noisy → 5.57 with weak correction → 6.46 with full correction (B-WS06-063 to 065). Google Cleanformer α = 1.0 is worse than α 0.5–0.75 (B-WS06-097). Artifacts, not residual noise, are the main cause (S-WS06-017/019/022) | B |
| Concealment / repair of packet loss before a strong ASR | **Hurts the strong model, helps the weak one** | tPLCnet: large-v2 15.4 → 16.2; base 24.0 → 20.4 (B-WS06-049 to 051) | B |
| **Weak, small or clean-trained ASR** (wav2vec2 LibriSpeech, Whisper base) | **Helps** | wav2vec2 17.13 → 10.20 with strong enhancement (B-WS06-066) | B |
| **Personalized / target-speaker suppression and "voice isolation"** in multi-party audio | **Removes legitimate speakers** | By design these tools suppress every voice except the enrolled or primary one: that is the task of the DNS-2022 personalized track, and Krisp's own benchmark scores a co-located second voice against an empty reference (B-WS06-358; S-WS06-381). DNS-2022 also reports target-speech distortion: "no team actually improves SIG and WAcc is 2% worse than noisy" (the track is not named; B-WS06-100). iOS Voice Isolation is user-selected and cannot be overridden by apps (S-WS06-211/217) | B, C |
| **Reference-based AEC** (the device plays far-end audio while recording) | **Helps strongly** | RNN-T at SER 0 dB: 58.0 → 12.0 WER (B-WS06-098/099). WebRTC AEC3 and OS voice processing exist for this case | B |
| **Multi-channel spatial processing** (MVDR, GSS, beamforming) | **Helps** | LibriCSS 7-ch MVDR: 11.8 → 8.4 (0% overlap), 43.3 → 21.7 (40%). NOTSOFAR multi-channel 10.8 vs single-channel 22.2. Google multichannel front-end 60.7 → 19.1 (17.5 with mask scalar) on re-recorded speech mixed with pink noise at 0 dB SNR. GSS "still the dominant technique" (B-WS06-076/077, 055, 096; S-WS06-004) | B |
| **Single-channel separation** | **Hurts non-overlapped speech, helps heavy overlap** | LibriCSS 1-ch mask at 0S: 12.7 vs 11.8; 1-ch CSS at 0S: 17.6 vs 15.4; at 40% overlap 35.6/36.1 vs 43.3/40.5 (B-WS06-076, 080) | B |
| Remix, observation adding or switching (enhanced + original) | **Recovers most of the benefit** | Speaker reinforcement: ~23%/25% relative gains on CHiME-4 simulated/real (S-WS06-020). SNR/SIR-based switching (S-WS06-021) | B |
| Dereverberation (WPE) | **Unknown for modern models** | Used inside CHiME-8 baselines (MIMO-WPE + GSS, S-WS06-369). No study found on Whisper-class models | — |
| AGC | **Avoid on the ASR path** | Google: "Do not use automatic gain control (AGC)" (S-WS06-051). No independent measurement found | C |
| Vendor claims for proprietary voice isolation (Krisp, NVIDIA) | **Not Independently Verified** | Krisp's benchmark data is now public (Hugging Face, CC-BY-NC-4.0), but the run is vendor-only on its own recordings. It counts removing a co-located second voice as a gain, so it does not transfer to multi-party meetings (B-WS06-348/358/359; §4 C2). NVIDIA publishes no ASR numbers | C |

**Rule derived from the evidence.** This is a proposed architecture, not a measured winner:
1. Feed strong ASR **unprocessed** (or minimally processed) audio.
2. Use AEC only when the same device is also playing the far-end audio.
3. Use spatial processing only with true multi-channel input.
4. Apply separation only to detected overlap regions. On pyannote.audio 4.x, take overlap regions from the diarization output (e.g. speaker-diarization-community-1, WS05), because 4.0.0 removed the stand-alone overlap-detection pipeline.
5. Never use personalized or voice-isolation suppression for multi-party capture.
6. If enhancement is offered (for human playback or small on-device models), make it mild and remix it with the original. Keep the raw audio so the user can re-transcribe without it.

#### 3.2.3 Voice activity detection

- **What VAD helps:**
  - Long-form chunking and suppression of hallucinated text in silence (WhisperX; CAST, where a hierarchical VAD re-check improves deletions by 11% on public datasets; WhisperPipe, with 34% fewer false activations; S-WS06-014, 045, 324).
  - Cost: cloud APIs bill on audio duration.
- **What VAD risks:**
  - Dropping quiet or distant speech. WebRTC VAD misses 64% of speech in FireRed's multilingual test.
  - False alarms. Silero 9.41% vs FireRed 2.69% in the same vendor test.
  - Version regressions. whisper-timestamped maintainers report false alarms with newer Silero versions (S-WS06-341).
- **Evidence quality:** every VAD comparison found is vendor-run and each vendor ranks itself first (B-WS06-300 to 319; contradiction C7 in §4). No independent VAD benchmark was found.
- **Recommended policy (proposed):**
  - Use a neural VAD (Silero 6.x MIT, MarbleNet v2.0, FireRedVAD Apache-2.0, or pyannote segmentation-3.0, which pyannote now lists as legacy and runs on pyannote.audio 3.4.x only) with a low threshold and 200–500 ms padding.
  - Use VAD only to choose *where to decode*. Never delete the audio.
  - Rescan rejected regions at session end, as CAST does.
  - Avoid TEN VAD in a commercial product unless legal accepts its extra conditions.

#### 3.2.4 Channel preservation

- **Per-participant or per-channel streams make speaker attribution and overlap handling much easier:**
  - Twilio `RecordingChannels=dual` records each party of a two-party call on a separate channel. A conference recording gets only two channels: the first participant who joined with recording enabled, and everyone else mixed (S-WS06-265).
  - Zoom RTMS provides "separated audio for individual and merged tracks" (S-WS06-259/260).
  - Teams compliance recording, which is supported only for certified-partner compliance deployments (S-WS06-261, 385).
  - On macOS, Core Audio process taps (14.2+) or ScreenCaptureKit capture the meeting app separately from the mic (S-WS06-224/227).
  - On Windows, process loopback (build 20348+) does the same (S-WS06-248).
- **Platform guidance:** Google Cloud says "send each channel separately to get the best recognition results" (S-WS06-051).
- **Size of the gain:** multi-channel beat single-channel by ~51% relative in NOTSOFAR (S-WS06-004).
- **Recommendation:**
  - Store local-mic and remote/system audio as **separate tracks** with a shared clock.
  - Never downmix before ASR or diarization.
  - Label the remote track "remote participants" (it may still contain several speakers).

#### 3.2.5 Forced alignment and long-form segmentation

- **Licences.** For a commercial product, avoid the default MMS-based aligners: torchaudio `MMS_FA` and the ctc-forced-aligner default model are CC-BY-NC-4.0. Also avoid whisper-timestamped (AGPL) unless copyleft is acceptable. Permissive options:
  - NeMo Forced Aligner (Apache-2.0 code; checkpoint licences vary per model);
  - Qwen3-ForcedAligner (Apache-2.0 code and weights; 11 languages; ≤5 min per call, but see the long-form contradiction below);
  - WhisperX code (BSD-2), but only with an explicitly licensed `--align_model` for each language. Its default aligners are CC BY-NC 4.0 for French, German, Spanish and Italian (torchaudio VoxPopuli) and Vietnamese. Danish has a custom licence; Hindi, Croatian, Hebrew and Galician declare none; Ukrainian was not checked. English (wav2vec2 base 960h) is MIT (S-WS06-399 to 402);
  - MFA (MIT code; CC BY 4.0 pretrained models, attribution required; S-WS06-387).
- **Accuracy evidence:**
  - WhisperX word-segmentation precision/recall on AMI is 84.1/60.3, against 78.9/52.1 for raw Whisper (B-WS06-326/327; Tier B).
  - Vendor (Tier C) results on drift: Qwen3-ForcedAligner 52.9 ms vs NFA 246.7 ms vs WhisperX **2708 ms** AAS on 300 s concatenations (B-WS06-334). The averages cover different language sets (Qwen 11, NFA 7, WhisperX 5). In English the figures are Qwen 58.6, NFA 226.7 and WhisperX 227.2 ms, so WhisperX's 2708 ms comes from non-English audio (it 5719, es 4550 ms) (B-WS06-352 to 354). On raw English audio: Qwen 37.5, WhisperX 92.1, NFA 107.5 ms (B-WS06-355 to 357).
  - **Contradiction (§4 C13):** a third-party test (Zolkepli 2026, Tier B; the author builds a rival aligner) scored Qwen3-ForcedAligner at 37.9 ms at 60 s but **990.1 ms at 300 s**, with 13.03% of boundaries beyond 500 ms (B-WS06-351). Its long recordings are human-labelled test items joined with short digital silences, not natural meetings.
- **Proposed approach:**
  - Align **per VAD segment** (≤30 s for Whisper-family; ≤60 s for Qwen3-FA until §3.6 P8 tests longer windows), not over the whole file.
  - Use overlapping windows (for example 2–5 s) and reconcile boundaries by matching word timestamps and text (longest-common-subsequence) in the overlap.
  - Run diarization on the full session, then assign words to speakers by time overlap.
  - Mark untested combinations as proposed (spec §14).
- **Single-pass limits:** Parakeet-TDT-0.6B-v3 documents 24 min with full attention or 3 h with local attention (Tier C), so chunking can be coarser for TDT/CTC models. Whisper-family and audio-LLM models need VAD chunks.

### 3.3 Part 3 — Platform capture rules (official docs as of December 2026)

Apple guides are now for iOS 27 and macOS 27, and Android 17 (API 37) is documented. Each claim cites the S-WS06-2xx source holding the quote.

#### 3.3.1 iOS / iPadOS

| Topic | Rule (official) | Source |
|---|---|---|
| Mic permission | `NSMicrophoneUsageDescription` required (the app exits without it). `AVAudioApplication.requestRecordPermission` (iOS 17+). Without permission the app "captures only silence (zeroed out audio samples)" | S-WS06-200, 202 |
| Background recording | `.record` / `.playAndRecord`: "To continue recording audio when your app transitions to the background… add the audio value to the UIBackgroundModes key" | S-WS06-205, 206 |
| Interruptions | Phone calls, alarms and non-mixable sessions interrupt recording. `setPrefersNoInterruptionsFromSystemAlerts` (iOS 14.5+) means a banner-style incoming call interrupts only if the user accepts it | S-WS06-212, 219 |
| Modes | `.measurement` minimises system processing (best for ASR fidelity). `.voiceChat` without voice processing gets no AEC/AGC. `setVoiceProcessingEnabled` gives Apple AEC/AGC. `setPrefersEchoCancelledInput` (iOS 18.2+, certain 2024+ iPhones) | S-WS06-207 to 210 |
| Mic modes | Voice Isolation, Wide Spectrum and Standard are **user-selected**; `preferredMicrophoneMode` is read-only to apps | S-WS06-211, 217 |
| iOS 26–27 additions | `.bluetoothHighQualityRecording` (iOS 26, **not in the EU**); `.farFieldInput` (iOS 26.2, Bluetooth); `AVInputPickerInteraction` (iOS 26); **ScreenCaptureKit on iOS/iPadOS 27** with `capturesAudio` and a `screen-capture` background mode. Whether iOS 27 ScreenCaptureKit audio includes other apps' or call audio is **not documented**, so do not assume it | S-WS06-218, 221, 223 to 226 |
| Cellular call audio | CallKit is for an app's own VoIP calls; `CXCallObserver` exposes call state only. **No public API to capture cellular call audio** was found (absence verified from CallKit/AVFAudio documentation, not an explicit Apple statement) | S-WS06-213, 214 |
| Native call recording | Phone app: "Both call participants hear an audio notice that the call is being recorded". Saved to Notes; transcription and summaries in select regions/languages. **Not available in the EU** and in about 18 other countries (listed in source) | S-WS06-216 |
| Local Capture | Control Center records audio/video of video calls to Files; Voice Isolation/Wide Spectrum not applied (introducing version Not Independently Verified). Apple documents **no notice to other participants**, so a product that imports Local Capture files needs its own all-party consent step | S-WS06-217 |
| App Review | 2.5.14: "explicit user consent and… a clear visual and/or audible indication when recording". 2.5.4: background services only for intended purposes (whether audio-mode use for recording alone is rejected: Not Verified) | S-WS06-222 |

#### 3.3.2 Android

| Topic | Rule (official) | Source |
|---|---|---|
| Permission | `RECORD_AUDIO` is a runtime permission. Android 9+: apps without a foreground UI or foreground service receive silence | S-WS06-234, 237 |
| Foreground service | Android 14+: `foregroundServiceType="microphone"` plus `FOREGROUND_SERVICE_MICROPHONE`. While-in-use restriction: you "cannot create a microphone foreground service while your app is in the background", and cannot start one from `BOOT_COMPLETED` (exemptions listed) | S-WS06-232, 233 |
| Android 15 / 16 / 17 | 15 (apps targeting API 35+): `dataSync` and `mediaProcessing` FGS capped at 6 h per 24 h, and the timer resets when the user brings the app to the foreground. This matters for long on-device transcription or uploads; no documented cap for mic FGS. 16: JobScheduler quotas also apply alongside an FGS. 17: memory limits by device RAM; background-audio hardening (playback/focus) | S-WS06-238 to 241 |
| Concurrent capture | Two ordinary apps never capture at once. During `MODE_IN_CALL` / `MODE_IN_COMMUNICATION` (includes VoIP meeting apps) "The call always receives audio". Other apps are silenced unless they are an accessibility service or a privileged app with `CAPTURE_AUDIO_OUTPUT`. Detect with `AudioRecordingCallback` / `isClientSilenced()` | S-WS06-237 |
| Call audio sources | `VOICE_CALL`, `VOICE_UPLINK`, `VOICE_DOWNLINK` and `REMOTE_SUBMIX` need `CAPTURE_AUDIO_OUTPUT`, "not available to third-party applications" | S-WS06-234, 235 |
| Playback capture | `AudioPlaybackCapture` (Android 10+): MediaProjection consent prompt plus mediaProjection FGS. Captures only `USAGE_MEDIA` / `GAME` / `UNKNOWN` with an allow-capture policy, and apps can opt out. Voice-communication audio is not capturable | S-WS06-236 |
| Mic sources | `VOICE_COMMUNICATION` (AEC/AGC), `VOICE_RECOGNITION`, `UNPROCESSED` (raw if available). The highest-priority app's preprocessing wins | S-WS06-235, 237 |
| Indicators | Status-bar mic indicator (Android 12+) | S-WS06-245 |
| Native call recording / Play policy | Google Phone app: both parties hear a disclosure; supported regions only; "Many jurisdictions require consent by all parties". Play policy: the Accessibility API "cannot be requested for… remote call audio recording" | S-WS06-242, 243, 244 |

#### 3.3.3 Windows

| Topic | Rule (official) | Source |
|---|---|---|
| Mic privacy | Settings → Privacy & security → Microphone: per-app toggles for packaged apps plus one "Let desktop apps access your microphone" switch ("Desktop apps cannot be individually toggled") | S-WS06-249 |
| System audio | WASAPI loopback (`AUDCLNT_STREAMFLAGS_LOOPBACK` on a render endpoint, shared mode). DRM-protected content blocked by trusted drivers. **No OS consent prompt described**, so the app's own consent UI is the only gate (inference) | S-WS06-247 |
| Per-app audio | Process loopback (`AUDIOCLIENT_PROCESS_LOOPBACK_PARAMS`, include/exclude a process tree), Windows 10 build 20348+ | S-WS06-248 |
| Processing | Stream categories map to driver modes. RAW mode has no AEC/AGC/NS when supported. Deep Noise Suppression effect type in 24H2. Voice Clarity page 404 (Not Verified) | S-WS06-250 |

#### 3.3.4 macOS

| Topic | Rule (official) | Source |
|---|---|---|
| Mic | `NSMicrophoneUsageDescription`; per-app toggle in Privacy & Security → Microphone; Control Center recording indicator. MDM (PPPC) can deny access, but the page does not say it can pre-grant | S-WS06-200, 229, 230 |
| ScreenCaptureKit | `capturesAudio` (macOS 13+), `excludesCurrentProcessAudio`, `captureMicrophone` (macOS 15+). Needs Screen Recording permission | S-WS06-223 to 225 |
| Core Audio process taps | `CATapDescription` + `AudioHardwareCreateProcessTap` (macOS 14.2+): per-process taps, optional mute; `NSAudioCaptureUsageDescription`; system-audio permission prompt. "Screen & System Audio Recording" pane allows audio-only access | S-WS06-201, 227, 228 |
| Voice processing | Ducks other audio by default (configurable, macOS 14+). Avoid for pure capture | S-WS06-231 |
| Re-consent prompts | macOS 15.1+ shows a screen-capture alert that MDM can bypass (`forceBypassScreenCaptureAlert`: "the system bypasses the presentation of a screen capture alert"). Apple does not document its weekly/monthly cadence (community reports only, not verified), or whether it covers audio-only Core Audio taps. macOS 27 adds managed default permissions for supervised devices, shown in one consolidated consent prompt | S-WS06-390, 391 |

#### 3.3.5 Web browsers

| Topic | Rule (official) | Source |
|---|---|---|
| getUserMedia processing | `echoCancellation` (boolean, or "all" / "remote-only" where supported), `autoGainControl`, `noiseSuppression`. The spec and MDN state **no default values** (UA-defined), so read back with `getSettings()`. Set all three to `false` explicitly for room or speakerphone capture. `voiceIsolation` not documented on MDN (Not Verified) | S-WS06-251 to 253, 052 |
| getDisplayMedia audio | Requires user activation and prompts every time (no persistence). **Audio capture is Chromium-only.** System audio is captured when sharing a screen on Windows and ChromeOS, and, in current Chrome (about version 141+), on **macOS 14.2+**: Chromium source gates Mac system loopback on macOS ≥ 14.2 (Tier C), and an independent test confirms it (Tier D). MDN BCD still says tab-only on macOS (§4 C14). Linux: tab audio only by default (PulseAudio screen-share loopback is disabled by default). Firefox and Safari list no audio capture. Not available in Chrome Android; Safari iOS 27 adds getDisplayMedia. `systemAudio`, `windowAudio`, `restrictOwnAudio`, `suppressLocalAudioPlayback` | S-WS06-254, 255, 382 to 384 |
| Background tabs | Chrome intensive throttling (hidden >5 min, silent ≥30 s, no WebRTC, timer chain count ≥ 5) runs chained timers once per minute. Pages that played audio in the last 30 s, or that use WebRTC, are exempt; "a silent audio track doesn't count". Drive uploads from MediaRecorder/AudioWorklet events, not timers | S-WS06-256 |
| Safari / iOS | "WebKit only allows one tab to capture video or audio at a time". Background or locked-screen behaviour on iOS Safari Not Verified, so prefer a native app for long iPhone recordings | S-WS06-258 |
| Permissions-Policy | `microphone` defaults to 'self'; iframes need `allow="microphone"`; secure context required | S-WS06-257 |

#### 3.3.6 Capture-mode matrix

Modes: (a) external acoustic recording of a speakerphone or room; (b) same-device call recording; (c) direct telephony or meeting-platform capture.

| Platform | (a) External acoustic | (b) Same-device call recording | (c) Telephony / meeting API |
|---|---|---|---|
| iOS | **Allowed**: mic permission plus audio background mode. Interrupted by calls on the same phone. User-chosen Voice Isolation can suppress the loudspeaker voice, so read the mode and warn | **Not possible for third-party apps**: no API, and calls interrupt sessions. Only Apple's Phone-app recording, with an audio notice to both parties, saved to Notes, not available in the EU and others. The user can export and import the file (export path Not Verified) | Telephony provider bridge (Twilio dual-channel for two-party calls) or meeting APIs: Zoom RTMS; Teams post-meeting Graph transcripts. Teams policy-based recording is for certified-partner compliance deployments only |
| Android | **Allowed**: `RECORD_AUDIO` plus a mic FGS started from the foreground. Silenced if a call or VoIP session is active on the same device | **Not possible**: `VOICE_CALL`/`UPLINK`/`DOWNLINK` system-only; playback capture excludes voice communication; ordinary apps silenced during calls; Play bans accessibility workarounds. Only OEM/Google Phone recording with disclosure | As iOS |
| macOS | **Allowed** (TCC mic) | **Possible for VoIP/meeting apps**: Core Audio process tap of Zoom/Teams (14.2+, system-audio permission) or ScreenCaptureKit, plus the mic as a separate track | As iOS |
| Windows | **Allowed** (privacy toggle) | **Possible**: WASAPI loopback (system mix) or process loopback (build 20348+), plus the mic. No OS prompt, so in-app consent is essential | As iOS |
| Web | **Allowed**: getUserMedia with processing disabled | **Chromium only**: tab audio (all desktop OS) or system audio (Windows, ChromeOS and, in recent Chrome, macOS 14.2+) via getDisplayMedia, prompted each time. This gives a browser route to desktop meeting-app audio on Macs | — |
| Server-side | — | — | **Twilio:** two-party calls get one channel per party. Conferences get one channel for the first recorded participant plus one mixed channel for everyone else, not one per participant. Recordings are stored by Twilio and their metadata is kept 40 days after deletion; "you need to comply with… laws… regarding obtaining consent". **Zoom RTMS:** per-participant and merged audio, no bot. It is credit-metered (Zoom Developer Pack credits; the per-minute rate is not on a Zoom page, and a Tier D forum figure gives 0.01–0.02 credit/min). Zoom shows an in-meeting disclosure and per-app indicators, and participant-started streams need host approval. So the platform disclosure is verified, but legal consent remains the customer's duty. **Teams:** Graph media bots may not persist media without `updateRecordingStatus`, which "requires the use of the Teams policy-based recording solution". That solution is supported only for compliance recording by certified partners. It needs eligible licences and Azure Windows bots, and it gives notification but no participant consent. Post-meeting transcripts come via Graph (`OnlineMeetingTranscript.Read.All`, a tenant application access policy, admin settings). The Real-time Media Platform is in developer preview. **Google Meet:** the Media API is discontinued and its endpoints shut down 2027-01-15, so do not build on it. The official route is post-meeting artifacts via the Meet REST API: recordings and transcripts in the organizer's Drive, transcript entries kept 30 days, recording/transcription turned on in Meet before the meeting ends, no live audio (S-WS06-259 to 265, 385, 386, 388, 389, 398) |

### 3.4 Part 4 — Consent-based capture workflows (not legal advice)

| Jurisdiction / source | High-level rule | Source |
|---|---|---|
| US federal | One-party consent: 18 U.S.C. §2511(2)(d) allows a party, or someone with one party's prior consent, to record, unless the purpose is criminal or tortious | S-WS06-266 |
| US states (RCFP guide) | About 11 states are mainly all-party: CA, DE, FL, IL, MD, MA, MI (at least for third-party recorders), MT, NH, PA, WA. Splits: MO and OR all-party in person / one-party by phone; CT and NV all-party by phone / one-party in person; HI and ME all-party only in private places. Interstate calls: assume the stricter law applies | S-WS06-267 |
| Washington (primary statute) | RCW 9.73.030 requires consent of all participants. Consent is "considered obtained whenever one party has announced to all other parties… in any reasonably effective manner", and "if the conversation is to be recorded that said announcement shall also be recorded" | S-WS06-268 |
| California PC §632 | Primary text **not retrieved** (403, then a Cloudflare challenge on 2026-12-13), so **Not Independently Verified**. California is treated as all-party on the basis of the RCFP guide; quote §632's terms (e.g. "confidential communication") only after retrieving the statute | S-WS06-267 |
| 47 CFR 64.501 (primary regulation) | Applies to **telephone common carriers** recording their own interstate or foreign calls with the public. It requires all-party consent, a recorded verbal notice, or an automatic tone warning device. It is not a general rule for meeting-notes apps, but it is a useful pattern for audible notice | S-WS06-392 |
| India DPDP Act 2023 + DPDP Rules 2025 | Rules notified 2025-11-14 with an 18-month phased rollout. Duties include: a separate consent notice; breach notice to affected individuals; responses to rights requests within 90 days; India-based Consent Managers; penalties up to ₹250 crore. This summary is from the government (PIB) backgrounder, not the Rules text, and is not legal advice. The Rules themselves remain a follow-up source | S-WS06-393 |
| EU GDPR | Needs an Art. 6(1) lawful basis (e.g. consent or legitimate interests) and Art. 13 notice at collection. **Speaker identification / voiceprints** that "uniquely identify" a person are Art. 9 biometric data and need an Art. 9(2) condition, typically explicit consent. Anonymous per-file diarization labels are arguably not identification (Recital 51), but counsel must confirm. A DPIA (Art. 35) is likely for systematic recording | S-WS06-269 |
| EU ePrivacy | Art. 5(1): Member States must prohibit listening, tapping, storage or other interception of communications over public electronic communications services **by persons other than users**, without the users' consent, except as legally authorised. Art. 5(2) allows legally authorised business-record recording. Whether a participant's own recording is caught depends on national law (transpositions vary); GDPR applies regardless | S-WS06-270 |
| UK ICO | Biometric recognition guidance "under review" after the Data (Use and Access) Act; body not retrievable | S-WS06-271 |
| Platform signals | Apple and Google Phone recording notify both parties; iOS Local Capture documents no participant notice. Teams enforces notification, but offers participant consent only for convenience recording, not compliance recording. Zoom RTMS shows an in-meeting disclosure. Twilio puts consent duties on the customer. Apple App Review requires explicit consent plus a recording indicator. Google Play bans accessibility-based call recording | S-WS06-216, 217, 222, 242, 243, 261, 265, 388 |

**Recommended workflow (proposed; never bypass OS security):**
1. **Use documented capture paths only.**
   - Never use accessibility services, root/jailbreak, private APIs or undocumented loopback to obtain call audio.
   - For cellular calls on iOS or Android, offer three routes: (i) native OS call recording, then user-initiated import; (ii) speakerphone plus a second device (mode a); (iii) a telephony bridge (mode c).
   - Imported iOS Local Capture files carry no documented participant notice, so they go through the product's own all-party consent step.
2. **Show a pre-recording consent step.**
   - Default to the **all-party standard everywhere**.
   - Offer a short spoken announcement (auto-play or a read-aloud script) that is itself recorded. This matches statutes such as RCW 9.73.030.
   - Require the user to attest that participants were informed.
3. **Show a persistent recording indicator** in the app (Apple 2.5.14), in addition to OS indicators.
4. **Keep speaker identity separate from diarization.**
   - Anonymous diarization is the default.
   - Voiceprint enrolment or cross-meeting identification needs a separate explicit opt-in, plus EU DPIA and biometric handling.
5. **Prefer platform APIs with platform-native notices.**
   - Zoom RTMS: paid credits; in-meeting disclosure.
   - Teams: post-meeting transcripts via Graph (`callTranscript`) under tenant-admin consent and settings. Graph recording access was not re-checked.
   - Teams policy-based (compliance) recording is supported only for compliance use by certified partners. It needs eligible licences, tenant-assigned policies and Azure Windows bots, and gives notification but not participant consent. Use it only for enterprise compliance customers.
   - Record consent and notification state as metadata.
6. **Store consent evidence** (time, method, jurisdiction assumption) with each recording. Support participant deletion requests. Offer a local-only mode.

### 3.5 Implications for §14/§15 architecture (proposed, not measured)

- **Capture layer:**
  - A "raw-first" archive: lossless or high-bitrate, original sample rate, no AGC/NS.
  - Separate tracks for local mic and remote/system audio where the OS allows it.
  - A capture-quality monitor: clipping, low SNR, silenced client on Android, interruption events on iOS.
- **ASR path:**
  - Minimal processing.
  - AEC only when the same device plays far-end audio.
  - Neural VAD for decode regions and hallucination gating.
  - Overlap-gated separation only with multi-channel input or a verified benefit. Take overlap regions from the session-level diarization output (pyannote.audio 4.x community-1, WS05), because pyannote's stand-alone overlap-detection pipeline was removed in 4.0.0.
- **Streaming:** a live preview that degrades gracefully. Final transcript produced from the local archive, which survives poor connectivity.
- **Long-form:** VAD chunking with overlap and timestamp-based reconciliation; session-level diarization; per-segment forced alignment with a permissively licensed aligner.
- **Model selection signals** (§15 automatic selection):
  - Penalise small models for phone, narrowband or packet-loss conditions (SRB, Dissen).
  - Penalise Whisper-family and audio-LLM models without VAD for silence-heavy audio.
  - Prefer models with published far-field results (NOTSOFAR, CHiME, AMI SDM) for room capture.

### 3.6 Proposed robustness test protocol (input to spec §11; methodology only, nothing executed)

This extends the spec §11 benchmark protocol with WS06-specific conditions. Each condition is a **paired**
comparison: identical source audio and references, scored with one normaliser (Open ASR / Whisper English
normaliser plus a language-specific one) and meeting-aware metrics (WER, cpWER/tcpWER via MeetEval, DER/JER,
hallucination rate on non-speech, entity/term recall).

- **Repetitions:** at least 3 runs per cloud API (snapshot id and date recorded).
- **Reporting:** variation across runs, not best runs.

| Block | Construction | Levels | Primary metric |
|---|---|---|---|
| P1 Phone-speaker re-recording (C5) | Play real telephone-band meeting/call audio (e.g. AMI IHM or CallHome references) through (i) a phone loudspeaker and (ii) a conference speakerphone; record on a second phone, a laptop and a USB mic | Distance 0.3/1/2 m × volume (phone at 50/75/100%) × room (small office, reverberant meeting room, café with babble) | WER and Δ vs the original stream; cpWER for multi-speaker |
| P2 Codec chain | Transcode clean and far-field sets | PCM 16 kHz (reference); G.711 µ-law; AMR-NB 12.2; AMR-WB 23.85; Opus 12/16/24/32 kbps; MP3 32/64/128 kbps; double transcode (e.g. AMR → Opus) | ΔWER vs PCM |
| P3 Packet loss (streaming) | Gilbert-Elliott bursty loss on the streaming path; local lossless copy kept | 0/2/5/10/20% loss × burst 20–200 ms; plus reconnect events | Live-final ΔWER, time-to-final, transcript gaps; re-transcription recovery |
| P4 Preprocessing ablation | Same audio through each option | Off; OS voice processing (iOS VPIO / Android VOICE_COMMUNICATION / browser AEC+NS+AGC); RNNoise; DeepFilterNet; GTCRN; MossFormer2; mild remix (0.5 enhanced + 0.5 raw); WPE; AEC with reference | ΔWER per ASR model (strong vs small); deletion rate of quiet speakers |
| P5 Silence and non-speech | Insert room tone, HVAC, keyboard, music-on-hold and muted (digital-zero) gaps | 5 s, 30 s, 2 min, 10 min | Hallucinated words per hour of non-speech; with and without VAD |
| P6 Overlap and turns | NOTSOFAR-1, AMI SDM/MDM, LibriCSS (OV0–OV40), CHiME-6 | As published | tcpWER/cpWER, DER, backchannel recall (utterances < 1 s) |
| P7 Volume and distance | Gain-scaled far speakers and real distance recordings | −6/−12/−18 dBFS relative; 1–4 m | Per-speaker WER; VAD miss rate |
| P8 Long-form | 5/15/30/60/120/180+ min sessions | Chunking strategies: native long-form, VAD ≤30 s, fixed windows with overlap | WER drift per 10-min block; repetition loops; timestamp drift (ms) |
| P9 Jargon and mixed language | Business/technical term lists; code-switched meetings (WS07 sets) | No prompt, prompt or keyterms (where supported), oracle list | Term recall/precision; WER |
| P10 Capture-path parity | Same meeting captured via (a) acoustic, (b) desktop process-tap/loopback dual-track, (c) platform API (RTMS per-participant audio; Twilio dual-channel for two-party calls only, since conferences mix all but one participant) | All available paths per platform | WER, cpWER and DER by path |

---

## 4. Contradictions and root-cause notes

| # | Contradiction | Hypothesis | Evidence | Verdict |
|---|---|---|---|---|
| C1 | Enhancement helps (Google multichannel 60.7 → 19.1 at 0 dB pink noise; LibriCSS MVDR; CHiME-4 remix +23–25%) vs hurts (medical 0/40; SAM-Audio; tPLCnet on large-v2) | Multi-channel or reference-based vs single-channel blind processing; noise-trained strong ASR vs weak ASR; signal-loss training vs ASR-aware training; suppression strength | Helping cases are multichannel/AEC/remix or weak back-ends. Hurting cases are single-channel generic SE in front of strong models | **Explained** |
| C2 | Krisp claims −46% / −70% WER vs academic evidence that SE hurts strong ASR | The benchmark scores a co-located second voice as errors, so removing it counts as a gain. Background-speech removal suits single-talker call-centre or agent audio where the background is non-participants | Benchmark page read in WS10: Voice Isolation 2.5, 265 own recordings (public on HF, CC-BY-NC-4.0), 11 STT configurations, pooled WER 23.2 → 6.2. The reference is empty where the "secondary" voice speaks. How the developers page's 46% average is formed is still not stated (B-WS06-348/358/359) | **Explained**: the gains do not transfer to multi-party meeting transcription. Vendor figures kept as Tier C |
| C3 | Whisper large-v2 has worse clean WER than Parakeet/Canary in SRB but better robustness | Training-data diversity vs LibriSpeech-style optimisation | SRB Table 1; Whisper Table 2 | **Explained**: shows clean WER is not predictive |
| C4 | Whisper paper says best zero-shot LibriSpeech-clean WER is 2.5, Table 2 says 2.7 for large-v2 | Decoding differs, not the model | Tables 2 and 8 use greedy decoding; Table 9 (beam 5 + temperature fallback) gives large-v2 2.5 | **Explained**: same large-v2, different decoding. The greedy 2.7 is used in the CSV, with greedy decoding now stated in each row's condition |
| C5 | NOTSOFAR summary Table 6 swaps USTC SC/MC labels relative to Tables 2–3 | Editorial error | Main tables match "multi-channel better" | **Explained**; main tables used |
| C6 | CHiME review text "44 up to 88 speakers" vs Table 2 "4–8". NTT RTF 2.46 vs ">22" | Typos in the review | Internal inconsistency | **Unexplained**; neither figure used |
| C7 | Medical study calls Gemini both "most robust" and "catastrophic"; cites Gemini 1.5 while testing 2.0 Flash | Editorial inconsistency | Paper text | **Unexplained**; numbers kept with a revision caveat. gemini-2.0-flash was shut down 2026-06-01, so these rows are historical evidence only |
| C8 | SRB text says noise at 10–40 dB SNR; Table 2 lists 30/20/10/0 dB | Revision drift between versions | Paper text vs table | **Unexplained**; NWERD aggregates used only |
| C9 | Dissen adaptation network improves WER under loss but worsens at 0% (7.6 vs 7.2) | Robustness-accuracy trade-off | Table | **Explained** (trade-off) |
| C10 | VAD vendor comparisons each rank their own model first (Silero, FireRed, TEN) | Dataset, threshold and metric selection bias | B-WS06-300 to 319 | **Explained as bias**; no ranking made |
| C11 | Silero licence badge (CC BY-NC) vs LICENSE (MIT); torchaudio tutorial (removal in 2.9) vs maintainer (kept in 2.10); Qwen3-FA "0.6B" vs 0.9B params; SepFormer 14.3 vs 13.8 dB; GTCRN param counts; Meta Denoiser "real time" vs RTF 1.2 | See tool-fork notes | S-WS06-300 to 366 | Silero, torchaudio, GTCRN and Denoiser **explained**; Qwen and SepFormer **unexplained** |
| C12 | Apple Background Modes page describes "audio" as playing audible content; the `.record` doc says add the audio mode to keep recording in the background | Generic vs API-specific documentation | S-WS06-203 vs 205 | **Explained**: API doc governs. App Review stance Not Verified |
| C13 | Qwen3-ForcedAligner: vendor AAS 52.9 ms on 300 s concatenations vs third-party 990.1 ms mean word-boundary error at 300 s (Zolkepli 2026; 37.9 ms at 60 s) | Label source (MFA vs human); metric (AAS vs mean absolute boundary error); corpora and language mix; how recordings were joined; inference settings. Also a conflict of interest: the third party builds a rival aligner | B-WS06-334 vs 351; S-WS06-328 vs 048. The third-party recordings join human-labelled test items with 0.1–0.6 s digital silence, so they are not natural meetings | **Unexplained**. The vendor's 300 s stability claim is not independently confirmed; align on ≤60 s segments until §3.6 P8 runs |
| C14 | MDN BCD says getDisplayMedia captures only tab audio on macOS vs Chromium source and an independent test showing system audio on macOS 14.2+ | BCD note not updated after Chrome added CoreAudio-tap loopback | Chromium `desktop_media_picker_controller.cc` / `media_switches.cc` (gate `MacOSVersion() >= 14.2`); addpipe test, Chrome 141 on macOS 15 (Tier D) | **Explained** (stale BCD note). The exact Chrome version that shipped it is supported only by the Tier D test |

## 5. Evidence gaps and open questions

1. **Phone loudspeaker → second-device mic** (spec capability C5): no study measures modern ASR (Whisper large-v3, Parakeet v3, Canary v2, cloud APIs) on this path. This is the highest-priority item for the §3.6 protocol.
2. **Codec bitrate curves** (MP3, Opus, AMR-NB/WB, G.722) for current models and cloud APIs: none found beyond Parakeet's µ-law card and Google's guidance.
3. **No independent VAD benchmark**; all are vendor-run. No measurement of VAD-induced loss of quiet speakers.
4. **Dereverberation (WPE) with Whisper-class models:** no evidence found.
5. **Clean-to-meeting rank correlation coefficients:** not published. The Open ASR per-dataset and private-track data are gated. The coordinator can compute them from WS03 data (derived analysis).
6. **Backchannels and rapid turns:** no study isolating deletion of short utterances.
7. **Proprietary enhancement vendors.**
   - Krisp now publishes a vendor-run benchmark on its own public dataset, but it is not independently replicated, and it treats a second voice as noise.
   - NVIDIA Maxine/AFX publishes no ASR numbers. Its EULA is unread (developer page HTTP 503; NGC download gated as premium content).
   - Picovoice Cobra v3 engine terms are unreadable (the pricing page redirects to a contact form).
8. **Platform items not verified:**
   - iOS 27 ScreenCaptureKit audio scope;
   - the cadence of the macOS screen-capture alert and whether it covers audio-only taps (the alert and its MDM bypass are now documented, S-WS06-390);
   - App Review stance on recording-only background audio;
   - browser AEC/NS/AGC defaults;
   - iOS Safari background capture;
   - Windows Voice Clarity;
   - Zoom Meeting SDK raw data and Zoom's official RTMS per-minute credit rate (RTMS disclosure is now verified, S-WS06-388);
   - the exact Chrome version that shipped macOS system-audio capture;
   - OEM dialer recording rules;
   - the year the iOS Local Capture feature was introduced.
   - (Google Meet REST artifacts were checked in WS10, S-WS06-398.)
9. **Legal texts not retrieved:**
   - California PC §632 (Cloudflare challenge on 2026-12-13);
   - the India DPDP Rules text itself (only the PIB government summary was read);
   - the ICO biometric guidance body.
   - 47 CFR 64.501 was retrieved in WS10 (S-WS06-392).
10. Some numbers come from abstracts only, with the model variant unstated:
    - polar-projection Whisper size;
    - SAM-Audio datasets;
    - Zolkepli room-tone set (n = 42);
    - CAFE Whisper variant.

## 6. Self-verification checklist (spec §11 and §18)

| Criterion | Status | Why |
|---|---|---|
| Cloud model identity verified | N/A | WS06 does not qualify cloud models |
| Local model / tool: downloadable artefact and offline path | PARTIAL | Repo, model card and licence verified for 34 tools. Offline execution not tested (not allowed). Proprietary SDKs (Maxine, Krisp, Cobra) not downloadable without an account |
| Eligible for a performance ranking only with comparable evidence | PASS | No VAD, enhancement or robustness ranking issued. Vendor VAD tables flagged as non-comparable |
| No "native diarization" claim without evidence | PASS (corrected in WS10) | One record claims native diarization: pyannote speech-separation-ami-1.0 (PixIT joint diarization and separation, per its model card; now marked deprecated). WhisperX integrates third-party pyannote diarization and is recorded as native_diarization "no" (it previously said "yes"; WS10 WS06-ID-03). Channel-based attribution is labelled proposed |
| Every number traceable (dataset, conditions, evaluator, date, URL) | PASS (with caveats) | All 166 rows carry source_id, evaluator and condition. Some rows note "variant per paper" or abstract-only. The WS10 audit corrected a checkpoint mapping (B-WS06-027 etc.), mislabelled conditions and dataset descriptions |
| Commercial redistribution only after a licence check | PASS | Licences read on primary LICENSE files or model cards. Unknowns marked: Maxine/AFX EULA, Picovoice engine terms, and some WhisperX default aligners (no licence declared). SpeexDSP (BSD-3-Clause) and MFA models (CC BY 4.0) were resolved in WS10. Restricted licences flagged (TEN VAD, CC-BY-NC aligners including WhisperX's fr/de/es/it/vi defaults, AGPL) |
| Evidence tiers assigned | PASS | Every source and row has a tier. Vendor model cards and papers are C |
| Platform rules from official docs only | PASS | All Part 3 rows cite Apple, Google, Microsoft, W3C, MDN, Chrome or WebKit pages. Inferences are labelled as such |
| Consent section cites primary or authoritative sources and is flagged not legal advice | PASS | US Code, RCW, EUR-Lex, ICO, RCFP; 47 CFR 64.501 (govinfo) and the PIB DPDP summary added in WS10. California §632 still unretrieved and marked |
| No claim of running, installing or testing anything | PASS | Stated in the header and §1 |
| Contradictions preserved with root cause | PASS | §4: 14 entries (C13 and C14 added in WS10) |
| Recency (≤12 months preferred) | PARTIAL | Platform docs are current (2026-12). Several key robustness studies date from 2020–2024 (Whisper, LibriCSS, SRB, Google AEC) because no newer equivalents were found. 2025–2026 papers were added where available |
| Discovery completeness | PARTIAL | WebSearch unavailable, so arXiv API plus direct URLs only. Non-arXiv venues (ISCA/IEEE-only papers, vendor blogs) under-sampled |

## Audit corrections (WS10, 2026-12-13)

The independent WS10 verifiers raised **67 findings**: 1 critical, 12 important and 54 minor. The fixer re-checked each one against live public pages.
- **Applied:** 65, some with modified wording.
- **Unresolved:** 2, both minor and both marked in the text: California PC §632, and the Picovoice engine terms.
- **Rejected:** none.
- **Extra:** the fixer found and corrected one further error (FX-01).

The full disposition log, with evidence URLs, is `workstreams/WS10-audit/WS06.md`. Ids were kept stable: no row or record was renumbered or deleted.

**Critical (re-checked by the fixer before applying):**
- Whisper Table 2's "wav2vec 2.0 Large (no LM)" is `facebook/wav2vec2-large-960h`, not `-lv60-self`. Its Table 8 row matches exactly, and the lv60-self row differs. The model_id was corrected in B-WS06-027/029/031/033/035/037. Values are unchanged, so no conclusion changes.

**Numbers and benchmark traceability:**
- The Whisper CHiME-6 figures use worn binaural mics. They were removed as far-field evidence.
- The Whisper rows now state greedy decoding. C4 is explained: Table 9's 2.5 uses beam search.
- Open ASR: Canary-Qwen-2.5B is 4th on short-form, not best; the short-form leader, Cohere Labs Transcribe, is the best open long-form model. The §3.1.2 evidence is now described as mixed.
- Google's 60.7 WER is 0 dB pink noise mixed into re-recorded speech. Playback alone gave 6.4 vs 7.2 simulated (new row B-WS06-106).
- Qwen3-ForcedAligner: a third-party test found 990.1 ms at 300 s (new row B-WS06-351; contradiction C13), and the advice is now to align on ≤60 s segments. Per-language AAS figures were added (B-WS06-352 to 357); WhisperX's 2708 ms drift comes from non-English audio.
- Krisp's benchmark is now read and recorded (B-WS06-358/359). It scores a co-located second voice against an empty reference, so C2 is now explained. B-WS06-348 keeps the developers-page 46% claim.
- Other corrections: USTC (Dev-set-2, oracle GSS); CAST (in-house set, full cascade); Universal-1 identity and metric; CAFE (best pipeline, not raw Whisper); CHiME-7/8 correlation scope; DNS-2022 (target-speech distortion); Parakeet µ-law (+4.5%, not +4.1%); private-split hours; the Opus paper title; the GTCRN RTF source tier; EkaCare vendor-authorship caveat.
- FX-01: B-WS06-104 is Switchboard (English), not "Malay landline calls". The paper has a single author.

**Identity, lifecycle and licences:**
- Demucs is maintained again (4.1.0 from adefossez/demucs).
- pyannote segmentation-3.0 and speech-separation-ami-1.0 are vendor "Legacy" (3.4.x only), and 4.0.0 removed the overlap-detection pipeline.
- Denoiser and stable-ts are deprecated (archived, still installable).
- WhisperX is recategorised as an ASR+diarization pipeline with no diarization model of its own, matching WS05; the two records should be merged. Its non-commercial default aligners are now listed.
- Versions and dates were added for FireRedVAD, Cobra, webrtcvad, asteroid, MFA, nara_wpe, resemble-enhance, whisper-timestamped, torchaudio, MarbleNet, MossFormer2 and NeMo (repo moved to NVIDIA-NeMo/Speech).
- Gentle's canonical repo is strob/gentle.
- Licences resolved: SpeexDSP (BSD-3-Clause), torchaudio code (BSD-2-Clause), FunASR code (MIT; Model License v1.1 caveat), Qwen3-ASR toolkit (Apache-2.0), MFA models (CC BY 4.0), NVIDIA OML conditions, Maxine NGC gating.
- Gemini 2.0 Flash is shut down and Scribe v2 is superseded; both are now marked.

**Platform and legal:**
- Chrome captures system audio on macOS 14.2+ (C14: MDN BCD is stale). Linux is tab-only by default.
- Teams policy-based recording is for certified-partner compliance use only. Teams transcripts come via Graph.
- Zoom RTMS: credits, in-meeting disclosure and host approval.
- Twilio dual-channel is per party only on two-party calls.
- Google Meet's post-meeting REST artifacts are the remaining route.
- Additions: Android 15 and Chrome throttling qualifiers; the macOS screen-capture alert and its MDM bypass; Local Capture has no participant notice.
- Legal: ePrivacy Art. 5 scope; RCW proviso quoted; 47 CFR 64.501 retrieved (it applies to carriers only); India DPDP Rules 2025 summarised from the PIB summary.
