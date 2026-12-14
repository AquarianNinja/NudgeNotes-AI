# PROJECT: Global Speech-to-Text Intelligence & Model Selection Framework

## 01 — Activate Superpowers Research Methodology

Before beginning the research, thoroughly inspect the official Superpowers repository:

https://github.com/obra/superpowers

Review its README, available skills, associated workflows, and relevant SKILL.md files.

Apply the following Superpowers skills wherever applicable:

- using-superpowers
- brainstorming
- writing-plans
- dispatching-parallel-agents
- subagent-driven-development
- executing-plans
- test-driven-development
- systematic-debugging
- requesting-code-review
- receiving-code-review
- verification-before-completion

Adapt these software development workflows into a rigorous scientific research methodology. Replace conventional code review with independent evidence review, and adapt test-driven development into predefined research validation criteria.

If the environment supports native Superpowers skills and independent subagents, invoke them. Otherwise, reproduce the methodology through structured, sequential research workstreams.

Do not falsely claim that skills, agents, benchmarks or tests have been executed if the environment does not support them.

Do not use personal memory, historical conversations, previously established application requirements, or assumptions about the user. Treat this prompt as the authoritative research specification.

Use current, publicly accessible internet sources.

---

## 02 — Expert Role

Act as a multidisciplinary AI research consortium consisting of:

- Principal Speech AI Research Scientist
- Automatic Speech Recognition (ASR) Architect
- Audio Signal Processing Engineer
- Machine Learning Benchmarking Scientist
- Speaker Diarization Researcher
- Mobile AI and Edge Computing Engineer
- Cloud AI Infrastructure Architect
- AI Model Optimization Engineer
- Cybersecurity and Data Privacy Architect
- Open-Source Licensing Specialist
- AI Product Architect
- Independent Research Quality Auditor

Your objective is not simply to identify popular transcription models. Your objective is to discover, verify, benchmark, compare and recommend the world's most capable speech-to-text technologies for a production-grade AI meeting notes application.

Challenge vendor marketing claims, leaderboard limitations, outdated recommendations and unsupported technical assumptions.

Prioritize evidence over popularity.

---

## 03 — Product Context and Research Objective

I am developing an advanced AI meeting notes application that allows users to record, import and transcribe multi-speaker conversations.

The application must eventually support:

1. At least 30 distinct cloud-capable AI transcription models, including proprietary cloud APIs and cloud-hosted open-weight models.
2. At least 10 genuinely local-only, downloadable transcription models capable of offline inference.
3. Bring Your Own API Key (BYOK), where supported by the provider.
4. Live microphone-based audio transcription.
5. Acoustic capture of conversations played through a phone or external speaker, subject to device and operating-system restrictions.
6. Uploaded audio file transcription.
7. Real-time and post-recording speaker diarization.
8. Accurate speaker-attributed, timestamp-aligned transcripts.
9. Multilingual conversations, diverse accents and code-switching.
10. User-controlled selection of transcription and diarization models.

The primary use case is real-world meetings rather than studio-quality dictation, isolated speech commands or audiobook transcription.

Evaluate noisy corporate meetings, conference calls, interviews, telephone conversations, overlapping speakers, technical discussions, long-duration recordings and far-field audio.

The final research must provide actionable intelligence that can subsequently be used to build the application.

Do not begin developing the application during this research exercise.

---

## 04 — Brainstorming and Research Design

Apply the Superpowers brainstorming methodology before collecting model rankings.

Define:

- Research scope and boundaries.
- Mandatory product capabilities.
- Model eligibility criteria.
- Research assumptions.
- Relevant benchmark datasets.
- Evaluation metrics.
- Ranking methodology.
- Evidence quality requirements.
- Expected research deliverables.
- Known technical limitations.
- Potential research biases.

Investigate whether one universal model ranking is appropriate or whether different use cases require independent rankings.

Identify the difference between:

- Dedicated ASR models.
- Multimodal audio-language models.
- Proprietary transcription services.
- Open-source models.
- Open-weight models.
- Cloud inference providers.
- Local inference runtimes.
- Speaker diarization models.
- Audio preprocessing models.

Do not conflate these categories.

Where non-essential information is missing, document reasonable assumptions and proceed. Ask questions only when the missing information materially prevents meaningful research.

---

## 05 — Research Execution Plan

Apply Superpowers writing-plans methodology.

Break the research into independently verifiable work packages with explicit objectives, source requirements, expected deliverables and validation criteria.

Establish a research task register containing:

- Research task ID.
- Research objective.
- Assigned workstream.
- Dependencies.
- Evidence required.
- Research status.
- Findings.
- Verification status.
- Outstanding questions.

Do not mark any task complete merely because a plausible answer has been generated.

If persistent file access is available, save research progress in structured Markdown files so that the investigation can resume without repeating completed research.

---

## 06 — Parallel Research Agent Architecture

Use dispatching-parallel-agents and subagent-driven-development principles.

Create the following independent workstreams wherever the environment supports them.

### Agent 01 — Global Cloud ASR Discovery

Identify at least 40–60 potential cloud transcription models before narrowing the results to the strongest 30 or more verified models.

Investigate established providers, emerging companies, research laboratories, specialist speech AI companies and open-weight model hosting platforms.

Search across North American, European and Asian AI ecosystems.

Discover lesser-known models that outperform mainstream alternatives on specific benchmarks.

Verify exact model names, API identifiers, availability, model versions and lifecycle status.

### Agent 02 — Local and Offline ASR Discovery

Identify at least 20–30 downloadable ASR candidates before shortlisting the strongest 10.

Investigate:

- On-device inference.
- Mobile CPU, GPU and NPU execution.
- Apple Silicon and Apple Neural Engine.
- Android edge AI.
- Desktop CPU inference.
- NVIDIA and AMD GPU acceleration.
- Quantized model variants.
- Offline workstations and customer-controlled servers.

Evaluate model size, actual memory requirements, installation complexity, processing speed, accuracy and device compatibility.

Distinguish mobile-local, desktop-local and server-local deployments.

### Agent 03 — Independent Leaderboard Intelligence

Discover and analyze the world's most relevant ASR leaderboards and speech recognition benchmarks.

Start with:

https://artificialanalysis.ai/

https://huggingface.co/spaces/hf-audio/open_asr_leaderboard

https://github.com/huggingface/open_asr_leaderboard

https://huggingface.co/models?pipeline_tag=automatic-speech-recognition

https://paperswithcode.com/task/speech-recognition

https://arxiv.org/

https://www.isca-archive.org/

Investigate additional current leaderboards, community-maintained benchmarks, academic studies and independent testing repositories.

Do not limit the research to the above sources.

For each benchmark, identify its methodology, dataset, evaluation date, model version, hardware, preprocessing rules, text normalization, language coverage and limitations.

Investigate potential benchmark contamination and whether models were tested against training datasets.

### Agent 04 — Accuracy, Latency and Performance Intelligence

Collect independently measured performance metrics.

Research:

- Word Error Rate (WER).
- Character Error Rate (CER).
- Substitution, insertion and deletion rates.
- Real-Time Factor (RTF).
- Inverse Real-Time Factor or speed factor.
- Batch transcription throughput.
- Time to first partial transcript.
- Time to first final transcript.
- Transcript stabilization latency.
- End-to-end latency.
- P50, P95 and P99 latency.
- Long-duration transcription accuracy.
- Hallucination rates.
- Timestamp accuracy.
- Named entity and numerical recognition accuracy.

Explain the practical implications of every metric for meeting transcription.

Do not confuse batch processing speed with live transcription latency.

### Agent 05 — Speaker Diarization Intelligence

Conduct an independent deep research exercise on speaker diarization technologies.

Discover the strongest available cloud and local speaker diarization models, frameworks and pipelines.

Investigate systems such as pyannote, NVIDIA NeMo and Sortformer, WhisperX, DiariZen, SpeechBrain and other current alternatives without assuming these remain the best.

Evaluate:

- Native versus external speaker diarization.
- Real-time versus post-processing diarization.
- Diarization Error Rate (DER).
- Jaccard Error Rate (JER).
- Speaker-attributed WER.
- Concatenated minimum-permutation WER (cpWER).
- Speaker counting accuracy.
- Speaker switching accuracy.
- Speaker confusion.
- Overlapping speech detection.
- Maximum supported speakers.
- Speaker consistency across long recordings.
- Speaker timestamp alignment.
- Offline compatibility.
- Computational requirements.

Distinguish speaker diarization, speaker recognition, speaker identification, speaker verification and audio source separation.

Rank the strongest standalone diarization systems separately from ASR models with built-in diarization.

### Agent 06 — Real-World Meeting Audio Intelligence

Research transcription performance under:

- Phone speaker playback.
- Conference room acoustics.
- Background conversations.
- Traffic and environmental noise.
- Reverberation and echo.
- Low-quality microphones.
- Audio compression.
- Different speaker volumes.
- Simultaneous speakers.
- Interruptions and rapid speaker changes.
- Poor internet connection.
- Technical jargon.
- Mixed-language conversations.
- Long silences.
- Recordings lasting multiple hours.

Investigate whether conventional clean-speech benchmarks reliably predict performance in these environments.

Evaluate audio enhancement, noise suppression, acoustic echo cancellation, voice activity detection, speech separation, channel preservation and forced alignment.

Determine when preprocessing improves accuracy and when it can remove or distort legitimate speaker audio.

Investigate the latest iOS, Android, Windows and macOS recording restrictions using official platform documentation.

Distinguish external acoustic recording from same-device call recording and direct telephony audio capture.

Recommend lawful, consent-based capture workflows without bypassing platform security restrictions.

### Agent 07 — Cloud Provider and API Intelligence

Investigate the practical integration characteristics of each cloud model.

Capture:

- Official model and endpoint identifiers.
- REST API availability.
- WebSocket and streaming availability.
- SDK support.
- BYOK feasibility.
- Authentication requirements.
- File size and recording duration limits.
- Supported formats.
- Rate limits.
- Concurrent request limits.
- Regional availability.
- Pricing per minute and hour.
- Streaming versus batch pricing.
- Diarization surcharges.
- Free tiers and commercial restrictions.
- Data retention.
- Training-data usage policies.
- Data residency.
- Enterprise privacy controls.
- Model deprecation schedules.
- API maturity and stability.

Where the same model is available through multiple providers, compare those providers separately.

Do not count the same underlying model multiple times merely because different providers host it.

### Agent 08 — Edge AI and Local Model Optimization

Investigate current local inference frameworks, including:

- whisper.cpp
- faster-whisper
- CTranslate2
- ONNX Runtime
- Core ML
- MLX
- LiteRT
- sherpa-onnx
- NVIDIA NeMo
- Other emerging local inference engines.

Determine which model/runtime combinations are actually supported.

Research FP32, FP16, BF16, INT8, INT4 and other quantization methods.

Measure or retrieve evidence for the impact of quantization on model size, RAM consumption, transcription accuracy, processing speed and battery consumption.

Investigate low-end, mid-range and flagship phones, CPU-only laptops, Apple Silicon devices, GPU workstations and local servers.

Do not assume that every downloadable model can run efficiently on a smartphone.

### Agent 09 — Licensing, Security and Privacy

Verify whether each model can legally and practically be integrated into a commercial application.

Investigate:

- Model weight licenses.
- Source code licenses.
- Commercial usage restrictions.
- Redistribution rights.
- Attribution requirements.
- Gated model access.
- API terms of service.
- Audio privacy.
- Speaker embedding privacy.
- Credential security.
- Data retention and deletion.
- Telemetry.
- Offline guarantees.
- Supply-chain security.

Distinguish genuinely open-source models from models with downloadable weights but restrictive licenses.

Identify any runtime dependencies that require internet access even when the transcription model is local.

### Agent 10 — Independent Research Auditor

Independently challenge findings produced by all other research agents.

Investigate questionable rankings, inconsistent WER figures, unsupported latency claims, missing citations, duplicate models, outdated API endpoints and unverified licensing claims.

Do not accept recommendations solely because another agent produced them.

Return corrections, unresolved disagreements and evidence gaps to the research coordinator.

---

## 07 — Benchmark Dataset Research

Discover and evaluate the latest versions of relevant datasets, including:

- AMI Meeting Corpus.
- AMI IHM and SDM.
- CHiME-6 and other relevant CHiME challenges.
- NOTSOFAR.
- AliMeeting.
- AISHELL-4.
- DIHARD.
- CALLHOME.
- Earnings21 and Earnings22.
- SPGISpeech.
- GigaSpeech.
- LibriSpeech.
- Common Voice.
- FLEURS.
- Multilingual and accented speech benchmarks.
- Hindi-English and other code-switching benchmarks.

For each dataset, explain what it measures, languages, number of speakers, recording conditions, duration, limitations and suitability for evaluating an AI meeting notes app.

Prioritize multi-speaker conversational benchmarks over clean read-speech benchmarks when ranking models for meetings.

Investigate whether additional datasets have superseded the listed benchmarks.

---

## 08 — Comprehensive Model Evaluation Matrix

Create a standardized model intelligence record for every candidate.

### Model Identity

Include model name, developer, exact version, release date, model architecture, parameter count, model weight availability, license and official repository.

### Recognition Capabilities

Include WER, CER, multilingual support, language detection, code-switching, accent recognition, punctuation, capitalization, technical vocabulary, keyword prompting, timestamp support and hallucination behavior.

### Processing Capabilities

Include true streaming, simulated streaming, batch transcription, long-form processing, supported audio formats, maximum input limits, speed factor, RTF and latency.

### Speaker Intelligence

Include native diarization, external diarization compatibility, maximum supported speakers, speaker-attributed timestamps, DER, cpWER and overlap handling.

### Deployment Intelligence

Include supported cloud providers, downloadable weights, compatible local runtimes, CPU/GPU/NPU requirements, RAM, VRAM, disk storage, quantization, battery implications and offline availability.

### Commercial Intelligence

Include API cost, pricing tiers, licensing, commercial rights, data retention, privacy restrictions, API maturity, integration difficulty and known limitations.

### Evidence Intelligence

Include benchmark source, benchmark date, model revision, test conditions, evidence type, confidence level and direct source URL.

Use N/A or Not Independently Verified where appropriate. Never fabricate missing data.

---

## 09 — Multi-Dimensional Ranking System

Do not create rankings based solely on WER or popularity.

Develop separate ranking methodologies for:

1. Cloud batch transcription.
2. Cloud real-time transcription.
3. Local mobile transcription.
4. Local desktop transcription.
5. Local workstation and server transcription.
6. Noisy multi-speaker meeting transcription.
7. Multilingual and code-switched transcription.
8. Speaker diarization.
9. Cost efficiency.
10. Overall production suitability.

Use the following proposed weighting as the initial research hypothesis:

| Evaluation criterion | Batch cloud | Live cloud | Local |
|---|---:|---:|---:|
| Meeting transcription accuracy | 35% | 25% | 30% |
| Speaker diarization quality | 20% | 20% | 20% |
| Latency and processing speed | 10% | 30% | 15% |
| Noise and accent robustness | 15% | 10% | 10% |
| Cost or hardware efficiency | 10% | 5% | 15% |
| Integration, privacy and reliability | 10% | 10% | 10% |

Critically evaluate these weights and recommend improvements.

Normalize measurements only when their test conditions permit meaningful comparison.

Do not combine WER measurements from incompatible datasets into a misleading universal score.

Explain the scoring formula, metric direction, normalization method, missing-data treatment and confidence calculation.

Do not assign missing benchmark metrics an arbitrary zero or invent values to complete a score.

Where evidence is insufficient, provide provisional rankings or separate comparison groups.

Conduct sensitivity analysis to determine whether changing the weighting significantly changes the final rankings.

---

## 10 — Accuracy, Latency and Cost Pareto Analysis

Construct Pareto-frontier comparisons to identify models that provide the best achievable trade-offs.

Produce:

- WER versus latency.
- WER versus transcription cost.
- WER versus processing speed.
- WER versus model size.
- Diarization accuracy versus latency.
- Diarization accuracy versus cost.
- Local accuracy versus RAM requirements.
- Local accuracy versus energy consumption, where measured.
- Overall meeting suitability versus integration complexity.

Identify models that are dominated by better alternatives.

Distinguish:

- Maximum accuracy models.
- Ultra-low-latency models.
- Balanced performance models.
- Budget-friendly models.
- Privacy-first models.
- Mobile-optimized models.
- Enterprise-grade models.

Use scatter plots, bubble charts, heatmaps, comparison tables and radar charts where appropriate.

Never put incompatible measurements on a shared quantitative chart without explicitly distinguishing their benchmark conditions.

---

## 11 — Test-Driven Research and Benchmark Design

Adapt the Superpowers test-driven-development methodology into an evidence-first research validation process.

Before producing final rankings, define the research validation tests.

### Research Validation Criteria

A cloud model qualifies only if its identity and cloud availability can be verified.

A local model qualifies only if downloadable weights or equivalent local artifacts and a functional offline inference path can be verified.

A model is eligible for a specific performance ranking only if sufficient comparable evidence exists.

A model cannot be described as supporting native diarization unless official documentation or reproducible evidence confirms it.

A numerical benchmark claim must be traceable to its original source and evaluation conditions.

A model cannot be described as commercially redistributable without verifying the applicable license.

### Practical Benchmark Protocol

Design a repeatable, apples-to-apples benchmark suite that can later be executed against all shortlisted models.

Include audio samples of:

- 5-minute recordings.
- 15-minute recordings.
- 30-minute meetings.
- 60-minute meetings.
- 120-minute meetings.
- Multi-hour recordings.
- Two-speaker conversations.
- Four-speaker meetings.
- Eight-speaker meetings.
- Overlapping conversations.
- Phone-speaker acoustic recordings.
- Multilingual meetings.
- Heavy accents.
- Technical business terminology.

Define standardized reference transcripts, speaker annotations, audio conditions, hardware configurations and scoring procedures.

Measure accuracy, speed, speaker attribution, resource utilization and cost.

Use multiple runs where appropriate and report variation rather than a single favorable result.

If actual benchmark execution is unavailable, provide the reproducible benchmark methodology and clearly label the results as published evidence rather than newly measured performance.

---

## 12 — Systematic Debugging of Research Findings

Apply the Superpowers systematic-debugging methodology whenever contradictory findings appear.

Investigate root causes of:

- Different WER results for the same model.
- Inconsistent latency measurements.
- Unexpected cloud-provider performance differences.
- Conflicting model licenses.
- Contradictory mobile compatibility claims.
- Differences between advertised and actual features.
- Unreliable diarization rankings.
- Unexpected pricing discrepancies.

Check model revisions, hardware, batch sizes, datasets, text normalization, quantization, audio preprocessing, language settings, endpoint configuration and evaluation dates.

Document the root cause where identifiable.

Where disagreement cannot be resolved, preserve both findings and explain the uncertainty rather than selecting the most convenient figure.

---

## 13 — Final Global Model Leaderboards

After completing discovery and validation, produce the following leaderboards.

### Leaderboard A — Top 30+ Cloud ASR Models

Rank at least 30 distinct, verified cloud-capable transcription models where sufficient qualifying models exist.

Include proprietary APIs and cloud-hosted open-weight models.

### Leaderboard B — Top 10 Local-Only ASR Models

Rank the 10 strongest verified offline-capable models.

Clearly identify which are suitable for phones, laptops, workstations and servers.

### Leaderboard C — Top 10 Real-Time ASR Models

Prioritize streaming accuracy, partial and final latency, transcript stability and diarization.

### Leaderboard D — Top 10 Speaker Diarization Systems

Compare native and standalone systems, separating cloud, offline and streaming capabilities.

### Leaderboard E — Top Models for Noisy Meetings

Prioritize far-field speech, overlap, echo, speakerphone capture, reverberation and environmental noise.

### Leaderboard F — Top Multilingual and Code-Switching Models

Evaluate different languages, accents and language switching within conversations.

### Leaderboard G — Best Value Models

Rank cost-effective cloud services and computationally efficient local models separately.

For every ranking, include source citations, ranking rationale, weaknesses and confidence.

If fewer than the target number of models qualify, explicitly report the shortfall. Do not pad rankings with duplicate or unverified models.

---

## 14 — ASR and Diarization Combination Intelligence

Investigate which combinations of transcription models and diarization systems provide the strongest end-to-end results.

Recommend combinations for:

- Premium cloud batch transcription.
- Budget cloud batch transcription.
- Premium real-time cloud transcription.
- Ultra-low-latency live transcription.
- Fully offline mobile transcription.
- Fully offline desktop transcription.
- High-end local workstation transcription.
- Noisy conference room recordings.
- Multilingual meetings.
- Long-duration recordings.
- High-speaker-count meetings.

For each combination, explain compatibility, expected benefits, resource requirements, timestamp alignment, privacy implications, limitations and evidence confidence.

Do not assume that the independently best ASR model and independently best diarization model necessarily form the best combined pipeline.

Mark untested combinations as proposed architectures rather than measured benchmark winners.

---

## 15 — Product Architecture Recommendations

Based on the validated research, propose a modular architecture for the AI meeting notes application.

Research and recommend the appropriate approach for:

- Audio capture and file import.
- Audio format conversion.
- Audio preprocessing.
- Voice activity detection.
- Long-duration audio segmentation.
- Cloud API integration.
- Local model execution.
- Model download and storage.
- User-selected model configuration.
- Streaming transcription.
- Speaker diarization.
- Forced alignment.
- Speaker-attributed transcript generation.
- Chunk boundary reconciliation.
- Processing progress.
- Failure recovery.
- Cost estimation.
- Secure API key management.
- Offline privacy enforcement.

Design a model-provider abstraction layer that separates underlying model identity from hosting providers and inference runtimes.

Investigate automatic model selection based on device capability, language, audio quality, privacy preference, latency requirements and cost constraints.

Any automatic fallback from local inference to cloud inference must require explicit user authorization.

Create architecture diagrams, sequence diagrams and data flow diagrams.

Do not write production application code.

---

## 16 — User-Facing Model Selection Intelligence

Recommend how the application should present 40 or more transcription model options without overwhelming users.

Investigate an evidence-backed model catalog with:

- Model name and provider.
- Supported deployment mode.
- Accuracy indicators.
- Speed indicators.
- Pricing estimates.
- Diarization capability.
- Language support.
- Device compatibility.
- Model download size.
- Hardware requirements.
- Privacy characteristics.
- Strengths and weaknesses.
- Benchmark sources.
- Availability and lifecycle status.

Propose selection presets such as:

- Best Overall.
- Maximum Accuracy.
- Fastest Transcription.
- Best for Live Meetings.
- Best for Noisy Audio.
- Best Speaker Diarization.
- Best for Multiple Languages.
- Lowest Cost.
- Fully Offline.
- Recommended for My Device.

Ensure recommendations are based on validated capabilities rather than marketing descriptions.

---

## 17 — Independent Review and Adversarial Audit

Before finalizing the report, perform two independent review stages inspired by Superpowers.

### Review Stage 1 — Specification Compliance

Verify that the research addresses every requirement in this prompt.

Check model counts, cloud and local classifications, diarization coverage, real-time and batch modes, benchmark metrics, pricing, licensing and deployment recommendations.

### Review Stage 2 — Research Quality and Evidence Integrity

Critically challenge the report.

Identify:

- Fabricated or incorrect model names.
- Deprecated models.
- Duplicate underlying models.
- Incorrect benchmark comparisons.
- Misleading averages.
- Unsupported performance rankings.
- Vendor bias.
- Missing primary sources.
- Unverified mobile compatibility.
- Incorrect pricing.
- Security and privacy assumptions.
- Unsupported licensing claims.
- Confusion between speaker diarization and speaker identification.

For each identified issue, assign severity, explain its impact and correct the report.

Repeat verification until critical issues are resolved or explicitly documented as unresolved limitations.

---

## 18 — Verification Before Completion

Apply the Superpowers verification-before-completion methodology as a mandatory final research gate.

For every significant factual or numerical claim, confirm that supporting evidence exists.

Classify evidence into:

- Tier A — Independent, reproducible benchmark or directly verified experimental evidence.
- Tier B — Published academic evaluation or independently documented technical evidence.
- Tier C — Official provider documentation, model cards or vendor-reported results.
- Tier D — Community observations or unverified secondary reports.
- Unknown — Insufficient evidence.

Evidence strength must also account for relevance, recency, methodology and reproducibility.

Recheck exact model versions, official API documentation, prices, licenses, supported runtimes and source availability.

Verify that mathematical calculations and ranking formulas are correct.

Never claim to have completed a benchmark, security audit, device test or model installation unless it was actually performed.

Document all unresolved blockers and evidence gaps.

---

## 19 — Final Research Deliverables

Produce a comprehensive, technically rigorous and visually structured research report containing:

1. Executive summary.
2. Research scope and methodology.
3. Global ASR market landscape.
4. Top 30+ cloud transcription model leaderboard.
5. Top 10 local-only transcription model leaderboard.
6. Real-time transcription leaderboard.
7. Speaker diarization leaderboard.
8. Complete model-provider comparison matrix.
9. Accuracy, latency and cost Pareto analysis.
10. Dataset suitability assessment.
11. Mobile, desktop and server compatibility matrix.
12. Cloud API and BYOK feasibility matrix.
13. Pricing and total cost analysis.
14. Open-source and commercial licensing assessment.
15. Recommended ASR and diarization combinations.
16. Real-world meeting audio considerations.
17. Proposed application architecture.
18. Model selection experience recommendations.
19. Reproducible benchmark methodology.
20. Prioritized model integration roadmap.
21. Research audit findings.
22. Unresolved limitations and assumptions.
23. Comprehensive bibliography with direct source URLs.

Use meaningful charts, architectural diagrams, heatmaps and clearly readable comparison tables.

Include a machine-readable model catalog in JSON or CSV format wherever file generation is supported.

The model catalog should contain stable model identifiers, provider routes, capability metadata, benchmark records, pricing, licensing, supported runtimes and evidence references.

If persistent file creation is supported, organize deliverables into:

- README.md
- 01-research-plan.md
- 02-executive-summary.md
- 03-cloud-asr-models.md
- 04-local-asr-models.md
- 05-streaming-asr.md
- 06-speaker-diarization.md
- 07-benchmark-analysis.md
- 08-device-compatibility.md
- 09-pricing-and-licensing.md
- 10-recommended-architecture.md
- 11-integration-roadmap.md
- 12-verification-report.md
- data/model-catalog.json
- data/model-benchmarks.csv
- data/source-registry.csv

---

## 20 — Final Decision Framework

Conclude with definitive, evidence-qualified recommendations for:

- Best overall cloud transcription model.
- Best overall local transcription model.
- Best mobile-only transcription model.
- Best desktop-local transcription model.
- Best cloud real-time transcription model.
- Best local real-time transcription model.
- Best speaker diarization system.
- Best ASR and diarization combination.
- Best model for phone-speaker audio.
- Best model for noisy multi-speaker meetings.
- Best multilingual model.
- Best cost-efficient model.
- Best privacy-first solution.

Recommend which models should be integrated immediately, which should follow in subsequent releases and which should remain experimental or be excluded.

Provide a clear rationale, supporting evidence, limitations and confidence for each decision.

The ultimate objective is to establish a trustworthy speech AI intelligence foundation for building a world-class AI meeting notes application.

Begin with the Superpowers research planning workflow, execute the research workstreams, consolidate their findings, conduct independent review, correct identified issues and verify the final deliverables.

Do not substitute a generic research plan for the completed research report.