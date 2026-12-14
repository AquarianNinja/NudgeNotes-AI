# Part B: Proposed application architecture (deliverable 17)

**Date:** 2026-12-14 · **Basis:** the wave-1 sections on streaming (05), diarization (06a, 06b), device compatibility (08), pricing, BYOK and licensing (09a, 09b) and meeting audio (10a), the machine-readable catalogue (`data/model-catalog.json`), plus six platform documents re-read on 2026-12-14 (listed under Sources used). **Status:** proposed architecture. Nothing here was built, installed, benchmarked or tested by this programme, and no production code is given. Interface sketches are tables and JSON schemas. Legal content is not legal advice.

### Key findings

1. **The proposed architecture has 20 modules behind one egress gate, and a local lossless recording is authoritative.** Capture, conversion, optional preprocessing, VAD and segmentation feed a planner and a job orchestrator; cloud adapters, local runtime hosts and a streaming manager write separate versioned layers that a merger joins on read. Cloud streaming is a preview, because frame loss hurts a strong model (Whisper large-v2 on FLEURS French with zeroed frames: +18% relative WER at 10% loss, +43% at 20%, Tier B) and the join of words and speakers is where pipelines drift (B1, B6).
2. **The provider abstraction mirrors the catalogue's own shape: identity, route, runtime.** The catalogue has 358 records, 271 routes on 173 records (55 records have two or more routes; one has 14), and 209 records with local artefacts (137 list two or more runtimes); only 39 have both. An engine is one identity plus exactly one route or runtime. Price, limits, retention, lifecycle and word-timestamp support are read from the binding, and a pipeline recipe such as WhisperX is a first-class object rather than a model with native diarization (B3).
3. **Automatic selection filters first and ranks second, using only the no-AA variant of the scoring boards as a prior.** Six inputs (device, language, audio quality, privacy, latency, cost) drive hard filters, then a board prior, then tie-grouping by rank range. A rank is never a capability: AirCaps AI Live-1 is rank 1 of 48 on the AA-inclusive real-time board (rank 2 of 34 without AA) yet its API refuses diarization. Source for the AA-inclusive rank: Artificial Analysis (artificialanalysis.ai); internal use only. Catalogue device tags are inclusive, so a timing run on the device is required before "recommended for this device" (B4). No Artificial Analysis number may enter the product.
4. **Any local-to-cloud fallback, and any move of audio to a new party, needs an explicit, recorded authorisation.** The default is ask-each-time, a declined request has a defined outcome, `local-only` is a hard mode in which the egress gate denies every vendor call, and recovery paths never change the destination silently (B4.5, B7.4).
5. **Offline claims cannot rest on library flags.** Seven component families have telemetry or revalidation on by default (pyannote.audio 4.x, Hugging Face libraries, ONNX Runtime 1.29.0 and later, vLLM, Cactus, OpenVINO tooling, ML Kit), and at least four SDKs need online licence, token or telemetry contact by contract (Picovoice, pyannoteAI on-premises, Moondream Kestrel, Argmax Pro). Platform-level denial exists as a macOS entitlement and an Android permission (app-wide), applies on Windows only to AppContainer apps, and was not established for iOS. No traffic was captured for any stack, so "audio never leaves your device" is not claimable until validation item V1 passes (B8.2).
6. **BYOK is a device-plane capability.** Several vendors' terms bar relaying a key through a publisher server, so the user's key lives in the operating system's credential store and the device calls the vendor directly. Platform documents re-read on 2026-12-14 support non-exportable Android Keystore keys, Apple `ThisDeviceOnly` Keychain items and per-user Windows DPAPI protection. Under BYOK the retention and training controls belong to the user's account, so the authorisation prompt must say what depends on the plan (B8.1).
7. **Speaker attribution is designed around the evidence gaps.** Diarization runs on the whole session, layers stay separate, and every untested ASR-plus-diarizer pairing is labelled "proposed (untested)". The measured pipelines are NVIDIA-run: the same DiCoW v3.3 ASR spans 17.06 to 30.11 tcpWER across diarizers on AMI-SDM. No speaker-attributed measurement exists above 8 speakers or beyond about an hour (B6.6).
8. **Thirteen validation gates (V1 to V13) separate this design from a tested one.** The largest are offline traffic capture, phone real-time factor and battery, phone-loudspeaker capture, long-form boundary reconciliation, join accuracy against integrated services, background execution, and egress-gate completeness (B10).

### Scope and evidence base

- **Inputs.** The wave-1 sections: 05 streaming ASR, 06a diarization, 06b ASR and diarization combinations, 08 device compatibility, 09a pricing and BYOK, 09b licensing, security and privacy, 10a meeting audio (Part A of this document). References such as "10a A5b" or "09a A3.3" name those sections; "07c" is the benchmark protocol and "10c" the model-selection experience. Catalogue counts were computed from `data/model-catalog.json` (merged 2026-12-14); board names and ranked counts were read from `data/scoring/results-noaa.json`. No score or rank is computed or typed here.
- **Re-read on 2026-12-14 for this part:** six platform documents on key storage and network permissions (listed under Sources used). 09a left key-store handling to this part; Apple's rendered pages returned only their titles, so the two Apple facts used were read from Apple's documentation data endpoint.
- **Not done.** No module was built, no benchmark, installation, device test, traffic capture or security audit was run, and no key store was tested. Every approach is a proposed architecture. Legal readings are inputs for counsel, not advice.
- **Artificial Analysis (AA).** AA rows are internal-use only. This part quotes no AA figure as a deciding number; where it relies on a finding that came from AA rows (05 sections 1.2 and 1.3) it says so and carries the attribution. Selection priors use the no-AA variant only.

---

## B1. Architecture at a glance

### B1.1 Design rules taken from the evidence

Each rule below is a constraint from a wave-1 finding, not a preference. The architecture sections that apply it are in brackets.

| # | Rule | Evidence behind it | Applied in |
|---|---|---|---|
| D1 | The local lossless recording is authoritative. Cloud streaming output is a live preview and is replaced by a pass over the local copy | Frame loss of 10% raises Whisper large-v2 WER by 18% relative and 20% by 43% relative (FLEURS French, zeroed frames: 7.2 to 8.5 to 10.3); concealment hurts a strong model (B-WS06-041 to 051, Tier B). 06b merge rule 1 | B6, B7 |
| D2 | Raw-first. A strong ASR gets unprocessed or minimally processed audio. Every transformation is an optional, versioned layer, never an overwrite | Generic denoising worsened semantic WER in 40 of 40 configurations (B-WS06-026, Tier B, vendor-authored caveat); full-strength suppression erases the gain (10a A5b) | B2 row 3, B6 |
| D3 | Store ASR words, aligner output and diarizer turns as separate versioned layers and join on read | The join is where speaker labels and word times drift apart; no benchmark isolates it (06b section 5.3 rule 6) | B6, B9 |
| D4 | Model identity, hosting route and inference runtime are three separate things | The catalogue holds 358 records, 271 routes on 173 records and 209 records with local artefacts; 55 records have two or more routes (one has 14) | B3 |
| D5 | Audio moves to a new party only after explicit, recorded authorisation. No recovery path changes the destination silently | Spec §15; 06b "where the audio goes" column; 09a A3.4 (BYOK moves retention and training into the user's account) | B4.5 |
| D6 | Capability is checked against the catalogue, never inferred from a board rank | AirCaps AI Live-1 is rank 1 of 48 on the AA-inclusive real-time board (Source: Artificial Analysis, artificialanalysis.ai; internal use only), yet its API refuses diarization (05, 06b) | B3.4, B4 |
| D7 | No Artificial Analysis (AA) number enters the product. Selection priors come from the no-AA variant or from the programme's own benchmark protocol | AA Data Platform Terms s2.4(c), s2.5, s2.6(d) (09b section 12) | B4.3 |
| D8 | Unknown stays unknown in the data model and the interface. A missing value is never defaulted to "yes", "no" or zero | 09a A2 (unknown is "not established"); 08 (catalogue device tags are inclusive) | B3, B9 |
| D9 | Pin what can change: model files to a commit and hash, cloud model identifiers where the vendor allows it, and record the version that actually served a request | Pinning is documented for 49 of 156 cloud models; Soniox v5 and AssemblyAI default models auto-route to successors (09a A6); Apple SpeechAnalyzer models are system-updated with no pinned revision (08 section 2.1) | B3.5, B8 |
| D10 | Fail visibly and resume cheaply: checkpoint every stage, make chunk jobs idempotent, and never retry across a trust boundary without asking | Session caps of 5 min to 48 h (09a A2.4); session-scoped speaker labels (05 section 1.5) | B7 |

### B1.2 Components and how they connect

```mermaid
flowchart TB
  subgraph IN["Input"]
    CAP["M1 Capture adapters"]
    IMP["M2 File import"]
  end
  subgraph PREP["Audio preparation"]
    ING["M3 Ingest and conversion"]
    ARC[("M4 Raw archive and tracks")]
    PRE["M5 Optional preprocessing"]
    SEG["M6 VAD and segmenter"]
  end
  subgraph CTRL["Decision and control"]
    PROBE["M20 Device probe"]
    SEL["M8 Selection engine"]
    POL["M9 Privacy policy and consent"]
    EST["M16 Cost estimator"]
    PLAN["M7 Pipeline planner"]
    JOB["M15 Job orchestrator"]
  end
  subgraph ENGL["Provider layer"]
    REG["M10 Engine registry"]
    CLD["M12 Cloud adapters"]
    LOC["M13 Local runtime hosts"]
    STR["M11 Streaming session manager"]
  end
  subgraph ASM["Assembly"]
    LAY[("M14a Layer store")]
    MRG["M14 Merger and reconciler"]
    TRX["Speaker-attributed transcript"]
  end
  VAULT["M17 Secrets vault"]
  MM["M18 Model manager"]
  GATE{"Egress gate"}
  NET[("Vendor clouds and model mirror")]

  CAP --> ING
  IMP --> ING
  ING --> ARC
  ARC --> PRE
  ARC --> SEG
  PRE --> SEG
  PROBE --> SEL
  POL --> SEL
  REG --> SEL
  SEL --> PLAN
  EST --> PLAN
  PLAN --> JOB
  JOB --> SEG
  JOB --> CLD
  JOB --> LOC
  JOB --> STR
  CLD --> LAY
  LOC --> LAY
  STR --> LAY
  LAY --> MRG
  MRG --> TRX
  VAULT --> CLD
  MM --> LOC
  CLD --> GATE
  STR --> GATE
  MM --> GATE
  POL --> GATE
  GATE --> NET
```

The diagram has 23 nodes. The egress gate is the only path to the network: cloud adapters, the streaming manager and the model manager all call out through it, and it consults the privacy policy (M9) on every call. M19 (registry sync) is a client of the same gate and is omitted to keep the figure readable.

### B1.3 Module responsibilities

| ID | Module | Responsibility | Constraint or evidence that shapes it |
|---|---|---|---|
| M1 | Capture adapters | One adapter per documented platform route: desktop microphone, desktop system audio, mobile microphone, speakerphone with a second device, conferencing-platform APIs, telephony bridge. Records mic and system audio as separate tracks on one clock | Same-device cellular and VoIP call audio is not capturable by third-party apps on iOS and Android; Chromium-only system audio in browsers (10a A1, A1a) |
| M2 | File import | Accepts any recorded file, including iOS Local Capture exports. Imported files get the same consent attestation as live capture | Local Capture documents no notice to other participants (10a A3b) |
| M3 | Ingest and conversion | Keeps the original bytes, writes a lossless working copy, and derives per-engine inputs on demand. Never builds a lossy-to-lossy chain | Lossy codecs "may reduce accuracy" (Google guidance, S-WS06-051); no independent codec-versus-WER study exists (10a A4) |
| M4 | Raw archive and tracks | Append-only, crash-safe store of original and working audio per track; the authoritative record | D1 |
| M5 | Optional preprocessing | Echo cancellation, spatial processing or mild enhancement, only where the plan enables it. Output is a derived layer; the raw track is never replaced | 10a A5b rule list |
| M6 | VAD and segmenter | Neural VAD chooses where to decode; the segmenter turns speech regions into a chunk plan that respects the chosen engine's limits | 10a A5c, A6c; limits in 09a A2.4 |
| M7 | Pipeline planner | Turns a selected engine set into an executable plan: integrated service, composite pipeline or joint model, with the extra stages each needs (aligner, diarizer, VAD gate) | 06b section 1 vocabulary and section 3 rules |
| M8 | Selection engine | Hard filters, then ranking, then explanation, over devices, language, audio quality, privacy, latency and cost | B4 |
| M9 | Privacy policy and consent | Holds the privacy mode, consent records and egress authorisations; the egress gate enforces them | Spec §15; 10a A3c; 09b section 10 |
| M10 | Engine registry | Signed snapshot of the catalogue reduced to what the app needs: models, routes, runtimes, components, lifecycle, licence verdicts | B3 |
| M11 | Streaming session manager | Opens, rotates, resumes and closes live sessions; keeps a local ring buffer for replay | Session caps 5 min to 48 h; client-driven commit on several routes (05 section 1.4) |
| M12 | Cloud adapters | One adapter per hosting route behind the contracts of B3.3. Hides wire details, normalises errors, usage and served versions, and calls out only through the egress gate | B7.2; 09a A2 |
| M13 | Local runtime hosts | One out-of-process host per runtime and platform. Admits a model by memory budget, warms it, reports timing and thermal state, opens no sockets by design | B8.3; 08 sections 2 and 5 |
| M14 | Merger and reconciler | Joins layers into a speaker-attributed transcript, reconciles chunk and session boundaries. Reads the layer store (M14a: versioned, append-only, one layer per engine run) | 06b section 5.3 |
| M15 | Job orchestrator | State machine, checkpoints, retries within the authorised destination, progress events | B7 |
| M16 | Cost estimator | Price per route with billing granularity, surcharges and caps | 09a A4, A5 |
| M17 | Secrets vault | Holds users' vendor keys in the operating system's credential store; never exports them | 09a K1 to K8; B8.1 |
| M18 | Model manager | Downloads, verifies, stores, updates and removes local artefacts | 09b sections 9 and 11; B8.3 |
| M19 | Registry sync | Fetches the signed registry snapshot (engines, scored prices, lifecycle dates, licence verdicts) on user approval; a client of the egress gate, so it is denied in local-only mode except as an explicit user action | B3.2, B3.5; D9 |
| M20 | Device probe | Reads device class and runs a short on-device timing check before any local engine is offered as "recommended for this device" | Catalogue device tags are inclusive; phone evidence is short-utterance (08 section 8) |

### B1.4 Two execution planes and three ways to hold the vendor relationship

09a A3.1 distinguishes three operating models. The architecture supports all three as adapter types, but the evidence makes them unequal.

| Plane | Who calls the vendor | Whose key and account | What the architecture must add | Evidence status |
|---|---|---|---|---|
| **Device plane, user's key (B1 in 09a)** | The user's device, directly | The user's key and plan | Secrets vault, key validation, per-vendor privacy disclosure; no relay | Key-confidentiality clauses at Speechmatics, Mistral, Gladia, Reson8, Zoom and others bar relaying a key through a publisher server (09a A3.2, K2) |
| **Managed plane, publisher's account (B2)** | A publisher server, or a device using short-lived tokens the server mints | The publisher's account | Server-side vault, quota control, abuse handling, DPAs and sub-processor lists | Every cloud row is a counsel item; competing-use and "internal business purposes" clauses are unsettled (09b section 8.2, W26 open). Not designed in detail here |
| **Customer tenancy (B3)** | The customer's own cloud account or self-deployed endpoint | The customer's | A "bring your endpoint" adapter with IAM or Entra credentials | Example: AssemblyAI's SageMaker listing runs in the customer's account (09a A3.1). Self-deployed open-weight endpoints have unknown BYOK terms |

Consequence: server-side processing of an uploaded meeting cannot use a user's key unless the vendor agrees in writing. A "BYOK plus background cloud processing" feature therefore means the device itself uploads to the vendor and waits for the result. Whether a phone can keep an upload and a long poll alive in the background was not researched (see Limitations).

## B2. Coverage of the 19 required areas (spec §15)

Every bullet of spec §15 has one row. All approaches are **proposed architecture**: they follow the cited evidence but none was built or measured here. "Tier" is the evidence tier of the strongest source behind the approach (A independent reproducible; B peer-reviewed or independently documented; C official documentation or vendor-reported; D community). "Detail" points to the subsection that gives the design.

| # | Area (spec §15) | Recommended approach (proposed) | Evidence and tier | Avoid | Detail |
|---|---|---|---|---|---|
| 1 | Audio capture and file import | Platform adapters on documented routes only. Microphone and system audio recorded as separate tracks on one clock. Consent step and visible recording indicator before capture. Imported files get the same attestation | Platform rules and consent text, 10a A1 to A3 (C; some primary legal texts not retrieved) | Accessibility services, root, private APIs or undocumented loopback to obtain call audio; the Google Meet Media API (shut down 2027-01-15) | B6.1 |
| 2 | Audio format conversion | Keep the original bytes; write a lossless working copy per track; derive engine inputs at the boundary (for example 16 kHz mono for pyannote community-1); choose the upload encoding from the route's `formats` and size fields | Google guidance (C); no independent codec-versus-WER study (10a A4); route limits (09a A2.4, C) | Downmixing before ASR or diarization; lossy-to-lossy chains | B6.2 |
| 3 | Audio preprocessing | Off by default for strong ASR. Plan switches: echo cancellation only with a playback reference; spatial processing only with real multichannel input; separation only on overlap taken from session-level diarization; mild enhancement remixed with the original if offered. Raw audio always kept | 10a A5b (B, with the EkaCare vendor-authored caveat) | Single-channel denoising, voice isolation or personalised suppression on multi-party audio; AGC on the ASR path; packet-loss concealment before a strong model | B6.3 |
| 4 | Voice activity detection | A neural VAD decides where to decode and never deletes audio. Low threshold, 200 to 500 ms padding, rescan of rejected regions at session end, flag of text emitted in non-speech regions. A client-side VAD is also required on routes with client-driven commit | 10a A5c (every comparison is vendor-run, contradiction C10); 05 section 1.4 (C) | WebRTC VAD (missed 64% of speech on FLEURS-VAD-102, vendor run); TEN VAD unless counsel accepts its extra conditions; run-time `torch.hub` code fetches | B6.4 |
| 5 | Long-duration audio segmentation | A chunk plan built from the engine's limits and decoder family. VAD segments of 30 s or less for Whisper-family decoders, 60 s or less for Qwen3-ForcedAligner, coarser for TDT and CTC models. Overlapping windows of 2 to 5 s. Whole-session diarization. Prefer one request to a service that keeps labels consistent where the route's duration limit allows | 10a A6 (B, C); route limits in 09a A2.4 (C); 06b scenario 10 (Low confidence) | Fixed windows without VAD (repeat loops and hallucination in silence); concatenated test audio as a stand-in for real sessions | B6.5 |
| 6 | Cloud API integration | One adapter per route behind a common capability contract. Direct device-to-vendor calls under BYOK. Pin the model identifier where the vendor allows it and record the version that served the request. Normalise errors into one taxonomy | Route fields for 271 routes: 210 list REST, 151 SDK, 114 WebSocket, 24 gRPC; pinning documented for 49 of 156 cloud models (09a A6) (C) | A vendor key in a URL or log line; relaying a user's key through a publisher server; new integration on deprecated models | B3, B7.2 |
| 7 | Local model execution | Out-of-process runtime hosts per platform, admitted by a memory budget, warmed before use, checked by a short timing run and watched for thermal pressure | 08 sections 2, 5 and 6 (C, with some B); no phone battery or thermal data exist | Android NNAPI (deprecated in Android 15); private Apple APIs (ANEForge, not shippable); `trust_remote_code`; pickle loaders for downloaded files | B3.3, B8.3 |
| 8 | Model download and storage | Signed manifest with commit pin and SHA-256 per file; safe formats only; licence verdict shown and enforced; publisher-controlled mirror for the bytes; user-initiated, resumable, space-checked, excluded from backups; user-approved updates | 09b sections 4, 9, 11 (B for code reading, C otherwise); disk budgets in 08 section 5 | Run-time Hugging Face downloads in an "offline" build (revalidation requests and telemetry); floating `main` references; mirroring non-commercial weights into a commercial product | B8.3 |
| 9 | User-selected model configuration | Layered profile (app default, workspace, meeting) holding pinned engine references, privacy mode, cost cap and fallback policy. A capability checker validates the pairing. The resolved configuration is stored with every transcript | 06b decision rules; 05 key findings 3 and 4 (C) | Changing the model silently between re-runs | B3.6, B9 |
| 10 | Streaming transcription | Local recording always on; a copy streamed for live text. Partials are provisional, finals are committed. Session rotation, ring-buffer replay after a drop, and an end-of-meeting pass over the lossless copy. Only finals feed summaries and indexes | 05 sections 1.2 to 1.5 (A, B, C); 09a A2.4; packet-loss rows B-WS06-041 to 051 (B) | Treating partial speaker labels as final; zero-filling dropped frames; holding sockets open through silence on session-billed routes | B7.1 |
| 11 | Speaker diarization | Three patterns: integrated service, composite pipeline, joint or diarization-conditioned model. Diarize the whole session. Check the engine's speaker cap against the expected count. Anonymous labels only. Rank pairings by pipeline measurements, label untested pairings "proposed" | 06a, 06b sections 2 and 3: the same DiCoW v3.3 ASR spans 17.06 to 30.11 tcpWER across diarizers (B-WS05-166, -158; NVIDIA-reported, B) | CC-BY-NC diarizers (DiariZen, Sortformer v1) in a commercial product; voiceprint enrolment by default; pyannote.audio 4.x without the telemetry opt-out | B6.6 |
| 12 | Forced alignment | Run only where the ASR gives no word times or coarse ones, per VAD segment, with a licence-checked aligner per language. Record `time_source` on every word | 06b sections 5.1, 5.2; 10a A6b: vendor and third-party drift figures contradict each other (WS06 C13, unresolved) | MMS-based aligners and `ctc-forced-aligner` (CC-BY-NC-4.0); whisper-timestamped (AGPL-3.0); WhisperX default aligners for fr, de, es, it and vi | B6.7 |
| 13 | Speaker-attributed transcript generation | Join layers on read: one clock, largest-overlap turn assignment, overlap flag, segment-only attribution, boundary reconciliation, labels are not identities | 06b section 5.3 (design rules built from the NVIDIA pairing guide and WS06; no benchmark isolates the join) | Interpolating word times inside a segment without an aligner; re-splitting a joint model's own speaker segments with another diarizer | B6.8, B9 |
| 14 | Chunk boundary reconciliation | Text by word-time and longest-common-subsequence matching in the overlap. Speakers by embedding comparison or a post-meeting diarization pass. A repetition and non-speech monitor at every join. Rotated cloud sessions use the same logic | 10a A6c (proposed, not measured); 06b rule 5; 05 section 1.5 (session-scoped labels) | Merging speakers by label name | B6.9 |
| 15 | Processing progress | Stage-weighted progress with an ETA from the first completed chunks on this device or route, not from catalogue figures. Text states: provisional, final. A running cost meter on metered routes | 08 section 8 caution 1 (phone speed rows are 100 short utterances); billing rules in 09a A4.5 | Showing a catalogue RTF as an ETA | B7.3 |
| 16 | Failure recovery | A failure taxonomy that separates "retry within the authorised destination" from "ask the user". Idempotent chunk jobs, persisted vendor job ids, write-ahead layer checkpoints | Session and size limits (09a A2.4); plan-state errors such as Mistral Free HTTP 402 (09a K6); lifecycle dates (09a A6) | Any retry that sends audio to a new party without authorisation | B7.4 |
| 17 | Cost estimation | An estimator over the scored list prices with billing granularity, diarization surcharges, channel and idle-time effects, add-ons and fixed fees. A per-meeting cap that needs confirmation to exceed. Local engines show "no per-hour fee; device cost unmeasured" | 09a A4.1 to A4.8, A5.4 (C, list prices, no invoice) | Catalogue route price fields (38 of 109 differ from the scored price); AA prices | B7.5 |
| 18 | Secure API key management | Operating-system credential store; non-exportable wrapping keys where the platform has them; device-only accessibility on Apple platforms; user-scoped encryption on Windows; no keys in URLs, logs, crash reports, backups, exports or analytics; validate on entry; fingerprint-only logging; replace and delete actions; device plane only | 09a K1 to K8 (C); platform documents re-read 2026-12-14 (C) | Relaying a key through a publisher server; syncing keys | B8.1 |
| 19 | Offline privacy enforcement | Privacy mode as a hard filter; one deny-by-default egress gate; library hardening switches; platform-level network denial where the platform has it; a traffic-capture test before any "audio never leaves your device" claim | 09b section 9 (B for code reading, C otherwise); 08 section 7; platform documents re-read 2026-12-14 (C). Nothing was captured or executed in this programme | Trusting library flags alone; calling a stack "offline" when a component validates a licence or reports telemetry by contract | B8.2 |

Mapping to spec §15's other requirements:

| Spec §15 requirement | Where it is met |
|---|---|
| Model-provider abstraction that separates model identity from hosting providers and inference runtimes | B3 |
| Automatic model selection by device capability, language, audio quality, privacy preference, latency and cost | B4.1 to B4.4 |
| Any local-to-cloud fallback needs explicit user authorisation | B4.5 (egress authorisation), B7.4 (recovery rules), B5.3 (sequence) |
| Architecture diagrams, sequence diagrams and data-flow diagrams | B1.2 (component), B4.4 (selection flow), B5.1 to B5.4 (sequences), B5.5 (data flow), B7.3 (job states) |
| No production code | Interface sketches are tables and JSON schemas only (B3.2, B9) |

## B3. Model-provider abstraction layer: identity, route, runtime

### B3.1 Three axes, mirrored from the catalogue

The catalogue (`data/model-catalog.json`, merged 2026-12-14) already separates the three things the spec asks the abstraction to separate: a **model record** (one per underlying model), its **`routes`** (hosts that serve it as an API) and its **`local`** block (runtimes and artefacts that run it on a device). The registry keeps that shape and adds one derived object, the **engine**, which is what a job actually runs.

| Axis | Question it answers | Catalogue source | Registry entity | What varies independently of the other two |
|---|---|---|---|---|
| **Model identity** | Which weights or service version is this, what can it do, and under what licence? | `model_id`, `category`, `openness`, `license_*`, `version`, `languages`, `timestamps`, `streaming`, `native_diarization`, `max_speakers`, `lifecycle` | `ModelIdentity` | Accuracy and capability claims; licence of the weights |
| **Hosting route** | Who runs it, under which terms, at what price and limit? | `routes[]`: `provider`, `model_identifier`, `endpoint`, `api_types`, `price_*`, `max_*`, `regions_residency`, `data_retention`, `training_use`, `byok`, `auth` | `HostingRoute` | Price, limits, retention, training use, residency, shutdown date of the hosted offer, the API string |
| **Inference runtime** | How does it run on this device and what does that cost in disk, memory and network? | `local`: `runtimes`, `quantizations`, `devices`, `disk_size_mb`, `ram_gb`, `vram_gb`, `offline_inference_verified`, `internet_dependencies` | `RuntimeBinding` | Speed, memory, quantisation accuracy cost, telemetry defaults, offline behaviour |
| **Engine** (derived) | What does a job run? | Not in the catalogue | `Engine` = identity + exactly one route or runtime + parameters | Chosen per job or per profile |

Why the separation is load-bearing, with the catalogue's own numbers:

| Fact | Count or example | Consequence for the abstraction |
|---|---|---|
| Models served by several hosts | 55 of 173 records with routes have two or more routes; `openai/whisper-large-v3` has 14 and `openai/whisper-large-v3-turbo` has 9 | Price, limits and retention must be read from the route, not the model (09a A4.9) |
| Models with several runtimes | 137 of 209 local records list two or more runtimes; Parakeet TDT v3 has 7 runtime entries and no whisper.cpp or CTranslate2 path (08 section 3) | Speed, memory and telemetry belong to the runtime binding |
| Models that are both | 39 records have a cloud route and a local artefact | One identity, two bindings: the selector can compare "same model, two places" and the consent gate sees the difference |
| Cloud-only and local-only | 134 records are cloud-only and 170 local-only | Many models have exactly one binding kind; the schema must not require both |
| Capability that differs by host | Whisper large-v3-turbo word timestamps depend on the host (06b section 5.1) | Capabilities need a route-level override |
| Lifecycle that differs by host | Hosted Mistral realtime-2602 is deprecated (retires 2027-04-30) while the open weights are unaffected; Alibaba's hosted qwen3-asr goes offline on 2027-03-01 while open Qwen3-ASR weights are separate (09a A6, 06b) | Lifecycle and shutdown date attach to the route or artefact as well as the model |
| Spread between hosts of identical weights | Hosts of the same weights can differ in speed, and the scoring method reads a WER spread across hosts as a sign of host configuration, not of the weights (wiring decision W1) | Never carry a measured score from one engine to another engine of the same identity without a flag |

### B3.2 Descriptor schemas (interface sketch, not code)

One registry entry per engine. Every optional capability is tri-state (`yes`, `no`, `unknown`); a missing value is `unknown`, never `no` (rule D8).

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "EngineDescriptor",
  "type": "object",
  "required": ["engine_id", "kind", "identity", "binding", "capabilities", "lifecycle", "privacy"],
  "properties": {
    "engine_id": {"type": "string", "description": "identity.model_id + '@' + binding id; stable across registry updates"},
    "kind": {"enum": ["asr", "asr+diarization", "diarization", "vad", "aligner", "preprocessor", "pipeline-recipe"]},
    "identity": {"$ref": "#/$defs/ModelIdentity"},
    "binding": {"oneOf": [{"$ref": "#/$defs/HostingRoute"}, {"$ref": "#/$defs/RuntimeBinding"}]},
    "capabilities": {"$ref": "#/$defs/Capabilities"},
    "lifecycle": {"$ref": "#/$defs/Lifecycle"},
    "privacy": {"$ref": "#/$defs/PrivacyProfile"}
  },
  "$defs": {
    "ModelIdentity": {
      "type": "object",
      "required": ["model_id", "category", "openness", "licence"],
      "properties": {
        "model_id": {"type": "string", "description": "catalogue model_id, canonical, never an alias"},
        "category": {"enum": ["dedicated-asr", "audio-llm", "asr+diarization-service", "diarization", "vad", "alignment", "preprocessing", "os-engine"]},
        "openness": {"enum": ["open-source", "open-weight", "proprietary", "unknown"]},
        "licence": {"type": "object", "properties": {
          "weights": {"type": "string"}, "code": {"type": "string"},
          "commercial_use": {"enum": ["yes", "restricted", "no", "unknown"]},
          "verdict": {"enum": ["cleared", "cleared-with-conditions", "restricted", "not-permitted", "unknown"]},
          "verified_on": {"type": "string", "format": "date"}}}
      }
    },
    "HostingRoute": {
      "type": "object",
      "required": ["route_id", "provider", "api_model_string", "endpoint", "job_models", "auth"],
      "properties": {
        "route_id": {"type": "string"}, "provider": {"type": "string"},
        "api_model_string": {"type": "string", "description": "exact identifier sent to the API; pin where the vendor allows"},
        "endpoint": {"type": "string"},
        "job_models": {"type": "array", "items": {"enum": ["sync", "async-upload-poll", "stream-websocket", "stream-grpc", "stream-sse", "stream-webrtc"]}},
        "auth": {"type": "object", "properties": {
          "scheme": {"enum": ["api-key", "bearer", "sigv4", "iam", "entra", "oauth", "token-exchange"]},
          "short_lived_token": {"enum": ["yes", "no", "unknown"]}}},
        "limits": {"type": "object", "properties": {
          "max_file_mb": {"type": ["number", "null"]}, "max_duration_s": {"type": ["number", "null"]},
          "stream_session_s": {"type": ["number", "null"]}, "concurrency": {"type": ["string", "null"]}}},
        "pricing": {"type": "object", "properties": {
          "batch_usd_per_hour": {"type": ["number", "null"]}, "stream_usd_per_hour": {"type": ["number", "null"]},
          "billing_rule": {"enum": ["per-second", "rounded-up", "per-request-minimum", "session-time-incl-silence", "speech-only", "unknown"]},
          "per_channel_billing": {"enum": ["yes", "no", "unknown"]}, "evidence_tier": {"enum": ["A", "B", "C", "D"]}, "priced_on": {"type": "string", "format": "date"}}},
        "byok": {"enum": ["yes", "no", "unknown"]},
        "regions": {"type": "array", "items": {"type": "string"}}
      }
    },
    "RuntimeBinding": {
      "type": "object",
      "required": ["runtime_id", "runtime", "artefacts", "device_classes", "network_capable"],
      "properties": {
        "runtime_id": {"type": "string"}, "runtime": {"type": "string"},
        "artefacts": {"type": "array", "items": {"type": "object", "required": ["file", "sha256", "source_commit"],
          "properties": {"file": {"type": "string"}, "sha256": {"type": "string"}, "source_commit": {"type": "string"},
                         "format": {"enum": ["safetensors", "onnx", "ggml-gguf", "ctranslate2", "coreml", "executorch", "other-reviewed"]}, "size_mb": {"type": "number"}}}},
        "device_classes": {"type": "array", "items": {"enum": ["phone-low", "phone-mid", "phone-flagship", "laptop-cpu", "apple-silicon", "gpu-workstation", "server", "browser"]}},
        "evidence_for_class": {"type": "object", "description": "per device class: none | tag-only | published-measurement (with benchmark ids)"},
        "memory": {"type": "object", "properties": {"ram_gb": {"type": ["number", "null"]}, "vram_gb": {"type": ["number", "null"]}}},
        "network_capable": {"type": "boolean", "description": "true if the runtime or its SDK can open sockets by design (licence checks, telemetry, downloads)"},
        "telemetry_switches": {"type": "array", "items": {"type": "string"}, "description": "environment variables or build flags that must be set"},
        "offline_status": {"enum": ["documented", "unknown"], "description": "never 'tested' by this programme"}
      }
    },
    "Capabilities": {
      "type": "object",
      "properties": {
        "languages": {"type": "array", "items": {"type": "string"}}, "language_detection": {"enum": ["yes", "no", "unknown"]},
        "code_switching": {"enum": ["documented", "claimed", "not-supported", "unknown"]},
        "word_timestamps": {"enum": ["yes", "segment-only", "no", "unknown"]},
        "streaming": {"enum": ["native", "simulated", "none", "unknown"]},
        "diarization": {"type": "object", "properties": {
          "native": {"enum": ["yes", "no", "unknown"]}, "streaming": {"enum": ["yes", "no", "unknown"]},
          "max_speakers": {"type": ["integer", "null"]}, "overlap_output": {"enum": ["yes", "no", "unknown"]}}},
        "keyterms": {"enum": ["yes", "no", "unknown"]},
        "long_form": {"type": "string"}
      }
    },
    "Lifecycle": {
      "type": "object",
      "required": ["state"],
      "properties": {"state": {"enum": ["GA", "preview", "beta", "deprecated", "retired", "research", "unknown"]},
                     "shutdown_date": {"type": ["string", "null"], "format": "date"}, "successor": {"type": ["string", "null"]},
                     "auto_routes_to_successor": {"enum": ["yes", "no", "unknown"]}}
    },
    "PrivacyProfile": {
      "type": "object",
      "properties": {
        "audio_leaves_device": {"enum": ["no", "yes", "unknown"]},
        "destination": {"type": "string", "description": "vendor and region, or 'device'"},
        "retention": {"enum": ["none", "limited", "default-retained", "unknown"]},
        "zero_retention_option": {"enum": ["yes", "no", "unknown"]},
        "training_default": {"enum": ["no", "yes", "plan-dependent", "unknown"]},
        "controlled_by": {"enum": ["publisher", "user-account", "device"]}
      }
    }
  }
}
```

The registry is a reduced, signed snapshot of the catalogue, not the catalogue itself:

| Registry entity | Built from | Dropped on purpose |
|---|---|---|
| `ModelIdentity` | Model-level fields in the catalogue plus the verified licence verdict from `data/partials/WS09-licenses.csv` | Free-text `strengths` and `weaknesses`; they remain on the research side |
| `HostingRoute` | `routes[]` plus the scored price from the price tables (the catalogue route price is stale on 38 of 109 priced models, W24) | Any price or limit taken from AA |
| `RuntimeBinding` | `local` plus the verified artefact list and hashes the model manager records | Unverified device tags are kept but flagged `tag-only` |
| Scores and ranks | `results-noaa.json` only, with confidence, rank range and coverage | Every AA-derived score, rank and benchmark row (rule D7) |

### B3.3 Contracts

Every pluggable component implements one of these contracts. The planner talks only to contracts; adapters and runtime hosts hide the vendor or runtime detail.

| Contract | Operations (inputs, outputs) | Notes |
|---|---|---|
| `Describe` | none, returns the `EngineDescriptor` and its `egress_profile` | Cheap, offline, deterministic. The selector and the consent prompt read this and nothing else |
| `Estimate` | audio duration, channels, mode, options, returns cost range, time range, assumptions | Cloud: price and billing rules (B7.5). Local: time from a measured timing run, cost shown as "no per-hour fee" |
| `Prepare` | for a route: validate key and plan state; for a runtime: admit by memory budget, load, warm up | Key validation is one cheap call that shows vendor, plan and error class (09a K6) |
| `Submit` / `OpenStream` | audio reference or live frames, options, returns a job or session handle | Cloud calls go through the egress gate; local calls never open sockets |
| `Poll` / `Events` | handle, returns state, progress, partials, finals | Normalised event types: `partial`, `final`, `speaker-update`, `error`, `usage` |
| `Result` | handle, returns normalised words, segments, speaker turns, confidences, language, `time_source`, served version, usage | Schema in B9 |
| `Cancel` / `Delete` | handle, removes remote copies where the vendor has a delete API (AssemblyAI, AWS, Azure batch, Gemini Files, Soniox async, pyannoteAI delete-media) | Under BYOK it also tells the user where remote copies live (09b section 9.4) |
| `Health` | none, returns reachable, authorised, rate-limited, shutdown-warning | Feeds the failure taxonomy (B7.4) |

Contracts by component kind: ASR and ASR-plus-diarization engines implement all of the above. A **diarization** engine takes a whole-session audio reference (never a single chunk) and returns turns, with `speaker_count`, `overlap` flags and the speaker cap it enforces. An **aligner** takes audio segments of at most its own limit plus text, and returns word times with a `time_source` value. A **VAD** takes frames and returns speech regions with a threshold and padding record. A **preprocessor** takes tracks and returns a derived track plus the transform record; it never overwrites the raw track.

### B3.4 Capability negotiation: how the planner fills gaps

The selector asks for capabilities the user needs. Where an engine lacks one, the planner adds a stage or refuses, and tells the user which. It never treats a capability as present because the catalogue field is empty.

| Needed | Engine lacks it | Planner action | Label shown |
|---|---|---|---|
| Word-level times | `timestamps` is segment, none or unknown (for example Meta Muse is segment-level; Whisper small is segment-level) | Add a licence-checked forced aligner on VAD segments, or accept segment-level attribution | `time_source: forced-aligned` or `segment` |
| Speaker labels | `native_diarization` is no or unknown | Composite pipeline with a diarizer; whole-session pass | "Proposed pipeline (untested)" unless that exact pair has a measured speaker-attributed error rate (06b section 2) |
| Live speaker labels | Batch-only diarization (for example Gemini 3.5 Transcribe, Chirp 3 streaming, Voxtral 4B Realtime, OpenAI Realtime) | Live captions without labels; labels are produced by a batch pass after the meeting | "Speakers added after the meeting" |
| Streaming | `streaming` is none or simulated | Offer batch only, or simulated streaming (re-decoding), clearly marked | "Simulated live" with its latency caveat |
| Enough speakers | `max_speakers` is below the expected count (Sortformer 4; Nemotron 3 and Gemini 3.5 Transcribe 8; Mistral 10; Soniox 15; Amazon 30) | Switch to a clustering diarizer with no documented cap, or warn | "Speaker limit: N" |
| Long recordings | Route duration or size limit is below the file | Chunk plan (B6.5) or another route | "Processed in N parts" |
| Language | Language not listed, or `code_switching` is claimed or unknown for a mixed-language meeting | Exclude, or warn that mixed-language support is unverified | "Mixed-language support: claimed / unverified" |
| Vocabulary boosting | `keyterms` none or unknown | Warn; do not assume prompting works. Open models showed little or no gain from textual context (PROFASR-Bench, 10a A4) | "Custom vocabulary not supported" |
| Overlapping speech | `overlap_output` is no or unknown (none of the 27 ranked native-diarization services documents overlapping output, 06a) | Flag overlapped words as low confidence; for heavy overlap prefer an overlap-aware diarizer or multichannel input | "Overlap handled: no" |

### B3.5 Identity hygiene, version provenance and lifecycle

| Rule | Reason |
|---|---|
| The selectable list is built only from records that count as distinct models. The 8 catalogue records flagged `count_as_distinct_model: false` (Core ML and Qualcomm build records and version-ambiguous family labels such as the ElevenLabs Scribe family label) resolve to their canonical model or are hidden (W14) | Otherwise a build record appears as a second model and a family label as a pinned version |
| A Core ML or other build record becomes a `RuntimeBinding` of its canonical model | Same weights, different runtime |
| **Pipeline recipes are first-class.** WhisperX is modelled as a recipe (faster-whisper ASR, a wav2vec2 aligner, pyannote community-1 diarization) with its own licence rows, not as a model with native diarization. The catalogue carries it as `asr+diarization-service` with `weights_available` true and `native_diarization` yes (a WS12 decision), while WS06 records native diarization as no because the diarization comes from third-party pyannote | An unresolved record conflict (10a RR-01). The recipe form is correct under either reading and exposes the gated pyannote download, the aligner licences and the telemetry defaults as separate components |
| Record `requested_id` and `served_id` on every cloud job; store the served version if the API returns it | Vendors move requests to successors: Soniox v5 requests go to v6 from 2026-12-15, AssemblyAI default-model accounts moved to AssemblyAI-STT-3.7 on 2026-12-08, ElevenLabs served scribe_v1 requests with scribe_v3 from 2026-11-30 (09a A6) |
| Treat Apple SpeechAnalyzer and other system-updated engines as `revision: unpinned` and store the OS version with the transcript | Models are system-updated, so a re-run can differ (08 section 2.1) |
| Never offer `deprecated` or `retired` engines for new work; show shutdown dates on existing profiles | Spec §11 and the synthesis brief section 4 |
| Re-read the licence before each registry release and pin artefacts to a commit | Two publishers changed a published licence in 2026 (09b section 4.3) |

Dated events the lifecycle watcher must handle at launch (from 09a A6; vendor pages read 2026-12-12 to 2026-12-14):

| Date | Event |
|---|---|
| 2026-12-15 | Soniox removes `stt-async-v5` and `stt-rt-v5`; requests route to v6 |
| 2026-12-30 | Alibaba stops new purchases of `qwen3-asr-flash`, `-filetrans` and `-realtime`; they go offline 2027-03-01 |
| 2027-01-28 | Gemini 3.6 Flash retires on Google Cloud; its Standard price doubles on 2027-01-01 |
| 2027-02-01 | AssemblyAI's tentative retirement of its deprecated streaming models |
| 2027-02-26 | OpenAI `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe` and `gpt-4o-transcribe-diarize` shut down; the named replacements do not return speaker labels |
| 2027-04-30 | Mistral retires Voxtral Mini Transcribe 2 and the hosted realtime-2602 model (deprecated 2026-10-31) |
| No date | Rev's fusion model is deprecated (2026-08-20); Gemini 2.5 Pro shut down 2026-12-01 and Gemini 2.0 Flash 2026-06-01 are already past |

### B3.6 User-selected configuration

Spec §16 asks for user-controlled selection of both transcription and diarization models. A profile pins engines separately for each stage, so a user can pair any ASR engine with any diarization engine and the capability checker (B3.4) reports what the pairing gives up.

```json
{
  "profile_id": "string",
  "scope": "app-default | workspace | meeting",
  "inherits": "profile_id or null",
  "selection_mode": "manual | recommended | automatic",
  "stages": {
    "asr": {"engine_id": "string", "params": {"language_hint": ["string"], "keyterms": ["string"], "streaming": "off | preview"}},
    "diarization": {"mode": "none | integrated | composite | joint", "engine_id": "string or null", "expected_speakers": "integer or null"},
    "aligner": {"mode": "auto | off", "engine_id": "string or null"},
    "vad": {"engine_id": "string", "threshold": "number", "padding_ms": "integer"},
    "preprocessing": {"aec": "auto | off", "enhancement": "off | mild-remix"}
  },
  "privacy": {"mode": "local-only | cloud-allowed", "cloud_requirements": ["no-training-default", "zero-retention-option", "region:eu"]},
  "egress_policy": {"default": "ask-each-time", "standing_authorisations": [{"engine_id": "string", "valid_until": "date", "scope": "meeting-class"}]},
  "cost": {"cap_usd_per_meeting": "number or null", "cap_usd_per_month": "number or null"},
  "pins": {"registry_snapshot": "string", "engine_versions": {"engine_id": "version or commit"}},
  "resolved_at": "timestamp"
}
```

Rules: a meeting profile inherits workspace and app defaults; the resolved profile and the registry snapshot are written into every transcript layer so the run can be reproduced; changing a pin creates a new layer instead of overwriting the old one; `automatic` mode may choose only within the privacy mode and cost caps, and may never create a standing authorisation. The presentation of the 40-plus options is deliverable 18 (10c).

## B4. Automatic model selection and the consent gate

### B4.1 The six inputs and what the evidence lets each one decide

| Input | How the app obtains it | What the evidence supports | What it does not support |
|---|---|---|---|
| **Device capability** | Device class from OS facts (total and free RAM, SoC family, available accelerator, OS version, free storage, thermal and battery state), mapped to the catalogue's seven classes. A short **timing run** of the candidate on a 30 s clip before it is labelled "recommended for this device" | Catalogue device tags are inclusive (a tag means a runtime exists, not that a test was run); phone speed rows are 100 short utterances or one 7.7 s clip (08 section 8). On a Mandarin test set (AISHELL-100, stock sherpa-onnx, CPU), Whisper small ran at real-time factor 2.21 on a Moto G05 (21 of 100 utterances finished) and at 6.39 to 7.66 on a 2 GB TECNO POP 7 (08 gives both figures), but at 0.27 to 0.47 on flagship and Pixel-class phones (08 sections 1 and 8, Tier C). Planning budgets by class are in 08 section 5 (inference, not tested) | Any battery or sustained-thermal prediction: none exists for phones (08 section 6) |
| **Language** | Languages the user declares for the meeting, plus optional language identification on the first seconds where the engine reports it | Catalogue `languages`, `language_detection` and `code_switching` (documented, claimed, not-supported, unknown); language counts follow W28 (ISO 639-3) | Mixed-language accuracy: clean-language WER can hide accent and code-switch failure (Canary-1B Spanish clean WER 3.2 against accented-Spanish NWERD 699.9, B-WS06-016); the multilingual board rests largely on vendor-run results (06b) |
| **Audio quality** | Measured at capture or import: channel count and per-channel level, clipping, estimated SNR, effective bandwidth (telephone band), codec history (lossy file), silence share, overlap share from a quick pass | Far-field is the default meeting condition: Whisper large-v2 goes from 16.9 WER on AMI close-talk to 36.4 on a single distant mic (B-WS06-031 to 034). Small models are the most fragile on band-limited audio (SRB audio-processing NWERD: Whisper base 88.8, large-v2 12.7, B-WS06-013, -014) | A model-level answer for consumer microphones or for a phone loudspeaker re-recorded by a second device: neither was found (10a A4, A7) |
| **Privacy preference** | A user setting with two hard modes (B4.5) and per-route requirements | The cloud checklist (156 models): no training by default 82 yes, 37 no, 37 unknown; zero-retention option 84, 34, 38; region choice 81, 31, 44 (09b key findings). Under BYOK these controls belong to the user's account (09a A3.4) | A guarantee about any vendor's behaviour: all rows are Tier C documentation and every cloud row is a counsel item |
| **Latency requirement** | A class chosen by the user or the mode: batch (notes after the meeting), live captions (seconds of delay), or interactive | Streaming native or simulated; live-label support by engine; latency measured only within an evaluator (05 section 1.2) | Absolute milliseconds across engines: the same service sits 1.1x to 6.7x apart between AA, Coval and Pipecat (05, key finding 5). No evaluator measures endpointing error or end-to-end microphone-to-screen delay on multi-speaker audio |
| **Cost constraint** | Per-meeting and monthly caps; the estimator in B7.5 | Scored list prices (09a A4) with their conditions | A real invoice. The cheapest rows carry conditions: a China-only region (Paraformer v2), no word timestamps (StepAudio 2.5 batch), or a tier new customers cannot buy (Gemini 2.5 Flash-Lite) (09a A4.3) |

Other hard filters that are not user preferences: lifecycle (no `deprecated` or `retired` engine for new work), licence verdict for the publisher's distribution model, operating-system and runtime availability, route duration and size limits, expected speaker count against the speaker cap, required features (live labels, keyterms), key readiness (a cloud engine with no valid key is not ready), and storage (a local engine that cannot be downloaded within free space is not ready).

### B4.2 Selection procedure

The selector chooses **pipelines**, not models: an integrated service, a composite of an ASR and a diarizer, or a joint model (06b section 1). A board's rank-1 ASR is not automatically the ASR half of a pipeline.

1. **Enumerate** candidate pipelines for the scenario from the registry.
2. **Filter** in a fixed order, recording a reason code for every rejection: privacy mode, lifecycle and licence, required capabilities (B3.4), device and limits, readiness.
3. **Score** survivors. The prior is the engine's position on the matching board in the **no-AA variant** (rank, score, coverage, confidence and the p5 to p95 rank range from `data/scoring/results-noaa.json`). Adjustments, in this order of authority: measured device timing, audio-quality class, language support level, estimated cost, latency class. This programme proposes no numeric weights for the adjustments; they are to be calibrated with the benchmark protocol (07c, suites S2, S3, S6, S7).
4. **Compare** by privacy tier first (privacy is never traded for score), then by completeness of the capability fit, then by score band. Engines whose rank ranges overlap are treated as tied; ties break toward lower cost, then less data movement, then the smaller footprint.
5. **Explain.** Show the top choice and up to two alternates with reason codes, evidence tier, a "proposed, untested" label where the pairing has no speaker-attributed measurement, and where the audio goes.
6. **Never auto-select a provisional engine.** The results files place a model in the provisional group when a required criterion has no evidence, when coverage is below 70%, or when the identity is `leaderboard-only` (not confirmed on an official page); such engines are manual choices with the label and the stated reason.

Boards used as priors (counts read from `results-noaa.json`; the full boards are in deliverables 03 to 07):

| Selector scenario | Board (no-AA variant) | Models ranked | Caution carried into the selector |
|---|---|---|---|
| Cloud batch, good audio | `cloud-batch` (A); `overall-production` for a one-board view | 29; 53 | The score measures suitability under R1 weights, not task fit |
| Live captions, cloud | `cloud-realtime` (C1) | 34 | The top ranks have overlapping rank ranges; 25 of the 48 models ranked in the AA-inclusive run document no live speaker labels (05; AA-inclusive count, internal use), so the capability filter runs before the rank |
| Live captions, on device | `local-realtime` (C2) | 7 (shortfall of 3 against 10) | Every score rests on one vendor-run benchmark (05) |
| Offline on a phone | `local-mobile` | 12 | Speed was measured on a phone for only 2 of the 12 ranked models (04); the timing run is mandatory |
| Offline on a laptop | `local-desktop` | 32 | Low-power laptops and 8 GB machines are not measured (08 section 1) |
| Workstation or server | `local-server` | 30 | NVIDIA-only runtimes narrow the field (04) |
| Best offline overall | `overall-production-local` (B) | 39 | Measures offline suitability, not accuracy (04) |
| Noisy or far-field rooms | `noisy-meetings` (E) | 25 | Measures transcription only, not diarization (06b) |
| Multilingual meetings | `multilingual` (F) | 20 | Largely vendor-run (06b) |
| Diarization component | `diarization` (D) | 21 | Standalone rank does not predict pipeline error (06b section 2.3) |
| Cost-first | `value-cloud` (G1); `value-local` (G2) | 21; 36 | Cloud value reads only the batch price table (09a A4.4) |

**AA rule.** The no-AA variant is the only prior that may feed a preset, a default or a recommendation in the product. The AA-inclusive boards are internal decision material (AA Data Platform Terms s2.4(c), s2.5, s2.6(d)): no AA number is shipped, and no selector, classifier or calibration may be trained on AA data. The no-AA variant still contains vendor-run Tier C evidence, so every recommendation carries its tier. The longer-term source for the prior is the product's own benchmark protocol (07c).

### B4.3 Selection flow

```mermaid
flowchart TD
  A["Inputs: device, language, audio quality, privacy mode, latency class, cost caps"] --> B["Build candidate pipelines: integrated, composite, joint"]
  B --> C{"Privacy mode local-only?"}
  C -- yes --> D["Keep engines with no network path by contract"]
  C -- no --> E["Keep engines meeting cloud requirements: training, retention, region"]
  D --> F["Hard filters: lifecycle, licence, capability, limits, speaker cap"]
  E --> F
  F --> G["Readiness: model installed or downloadable, key valid"]
  G --> H["Prior from the no-AA board for the scenario"]
  H --> I["Adjust: device timing, audio class, language, cost, latency"]
  I --> J["Group ties by overlapping rank ranges"]
  J --> K["Top choice plus up to two alternates with reason codes"]
  K --> L{"Does the choice send audio off the device?"}
  L -- no --> M["Run locally"]
  L -- yes --> N["Egress authorisation prompt"]
  N -- granted --> O["Run on the authorised route"]
  N -- declined --> P["Offer a local option or stop"]
  M --> Q["Store the resolved profile with the transcript"]
  O --> Q
  P --> Q
```

### B4.4 Worked examples (illustrative, proposed, not measured)

Each example shows how the filters act on classes of candidates already named in 05, 06b and 08. None is a benchmark result.

| Situation | What the filters do | Outcome and caveat |
|---|---|---|
| 2 GB entry phone, English, telephone-band audio, local-only | Capability and fit filters remove Whisper small and base.en (RTF 2.2 to 7.7 on entry phones) and any model above about 250 MB (08 sections 5 and 8). The audio-quality filter warns that small models are the most fragile on band-limited audio | Shortlist is the small models with published entry-phone timings (Moonshine Base RTF 0.607 on TECNO POP 7, with a Base-EN v2 lineage that is unverified). No native diarization exists on this class; a composite pipeline is a proposed architecture with no published phone DER (06b scenario 5, Low) |
| Apple-silicon laptop, local-only, 6 speakers, 90 minutes, far-field | Speaker cap passes for 8-speaker diarizers; VAD-chunked long-form plan; far-field routes the prior to the noisy board | Candidates are the 06b scenario 6 and 8 combinations: a faster-whisper plus forced-alignment plus pyannote community-1 recipe (DER and WER measured, Tier B) or an ASR plus Nemotron 3 Diarization pairing (proposed). Telemetry switches (B8.2) apply to both |
| Laptop, cloud allowed with the user's own key, 2 hours, 12 speakers, EU residency required | Speaker-cap filter removes 4-, 8- and 10-speaker engines (Sortformer, Nemotron 3, Gemini 3.5 Transcribe, Mistral). Region and zero-retention requirements remove routes whose checklist is no or, in the strict setting, unknown. Duration filter forces chunking where the route caps requests | Survivors are services with caps of 15 or more (Soniox 15, Amazon 30, ElevenLabs 32, AssemblyAI 10 to 30 by audio length) or clustering diarizers with no cap. No speaker-attributed measurement exists above 8 speakers (06b scenario 11, Low). The estimate shows the BYOK bill and the account-dependent privacy items (09a A3.4) |
| Live captions in a conference room, cloud allowed, speaker labels required | The live-label capability filter removes AirCaps AI Live-1 (rank 1 of 48 with AA rows, internal use, rank 2 of 34 without, but no speaker labels and its API refuses diarization) and every engine documenting no live labels | Candidates carry the 06b scenario 3 pairing (Meta Muse Voice Transcribe 1.0 diarization mode, a vendor-run measurement, Tier C). Muse sessions end at 60 minutes with no resume token, so the plan includes session rotation and label reconciliation |
| Phone-low, local-only, live captions required | No engine passes the capability and fit filters for live on this class | The selector returns "no engine meets these settings" with reasons and three options: record now and transcribe later, accept a smaller engine with lower accuracy, or ask to authorise one named cloud destination for this meeting (B4.5) |

### B4.5 The consent gate: egress authorisation and fallback

Spec §15 requires that any automatic fallback from local to cloud inference has explicit user authorisation. The gate below generalises that rule to every step that sends audio to a party the user has not already authorised.

**Privacy modes.**

| Mode | Behaviour |
|---|---|
| **Local-only** (hard) | The egress gate denies every call to a vendor. No authorisation can be requested in this mode; the interface says that cloud engines are disabled by the privacy mode. Only components with no phone-home by contract are eligible (B8.2). Model downloads are the one explicit, user-started exception |
| **Cloud-allowed** | Cloud engines are candidates, each use needs an authorisation for its destination (below). Requirements such as "no training by default" or "region EU" are hard filters inside the mode |

**The authorisation object** (shown to the user, stored with the meeting as an audit record):

| Field | Content |
|---|---|
| Destination | Vendor, route, region, and whether the call is made under the user's own key or the publisher's account |
| What is sent | Audio tracks or derived chunks, language and speaker-count hints, custom vocabulary |
| What the vendor does | Retention, zero-retention option, training default and residency, each as `yes`, `no` or **`unknown`**, with the verification date and tier. Under the user's key: "depends on your account plan" with the specific items from 09a A3.4 |
| Estimated cost | From the estimator, with its assumptions |
| Scope and expiry | This meeting, this recording, or a named meeting class set in settings; always with an expiry |
| If declined | What happens next: local result, later processing, or stop |

**Rules.**

| # | Rule |
|---|---|
| E1 | The default is **ask each time**. A grant covers only reconnects and retries within that meeting and that destination |
| E2 | A new vendor, a new route or region, a switch between the user's key and the publisher's account, or a change in the stored retention or training status needs a new authorisation |
| E3 | A standing authorisation can be created only in settings by the user, names one destination, expires, and is shown on every meeting that uses it. The `automatic` selection mode can never create one |
| E4 | A route whose retention or training status is `unknown`, or whose terms were not re-verified, can be authorised only with the unknown shown. Strict cloud requirements fail on `unknown` |
| E5 | Declining has a defined outcome. There is no hidden retry on another vendor |
| E6 | Recording consent (10a A3c) and egress authorisation are separate. Whether participants must be told that a named vendor will process the audio depends on jurisdiction and is a counsel item |
| E7 | Cloud to local is not an egress event and may be offered automatically when the engine is installed. Local to a smaller local engine changes accuracy and is allowed only if the user enabled it; the change is recorded |
| E8 | Revoking an authorisation stops future calls. Audio already sent is removed only through the vendor's delete API where one exists, or by the user in their own vendor account |

**Fallback ladder** (each step labelled by what crosses the boundary):

| Trigger | Next steps, in order | Crosses a trust boundary? | Needs authorisation? |
|---|---|---|---|
| Local engine out of memory, too slow for live, or thermally throttled | Defer to batch (for example when charging) → smaller local engine if enabled → a named cloud route | Only the last step | Yes for the cloud step |
| Cloud route outage, rate limit or shutdown | Retry the same route with backoff → same model on another host → another vendor → a local engine if installed | The second and third steps are new parties | Yes for the second and third; no for retry or local |
| Key invalid, revoked or in a plan state that refuses calls (for example Mistral Free returns HTTP 402 until credit exists, 09a K6) | Tell the user which error class; no automatic alternative | No | The user may choose an alternative, which then follows the rules above |
| Live stream drops | Reconnect the same route; keep recording locally; run the end-of-meeting pass over the lossless copy | No | No, if the destination is unchanged |

## B5. Pipelines, sequences and data flow

All diagrams are proposed designs. Names in the diagrams are the modules of B1.3.

### B5.1 Live meeting: local recording authoritative, cloud stream as preview (user's own key)

```mermaid
sequenceDiagram
  participant U as User
  participant C as Capture adapter
  participant A as Raw archive
  participant J as Job orchestrator
  participant G as Policy and egress gate
  participant S as Streaming manager
  participant V as Vendor stream
  participant M as Merger
  U->>C: Start meeting
  C->>U: Consent step and recording indicator
  U->>C: Attest that participants were informed
  C->>A: Append lossless frames per track
  J->>G: Ask to use vendor X for live text
  G->>U: Egress authorisation prompt
  U->>G: Grant for this meeting
  G->>S: Destination X allowed
  S->>V: Open session with key from vault or short-lived token
  loop each frame batch
    C->>S: Frames through a local ring buffer
    S->>V: Audio frames
    V-->>S: Partial and final events
    S->>M: Provisional and committed text
  end
  U->>C: Stop meeting
  C->>A: Close tracks
  J->>S: Close session
  J->>J: Plan end-of-meeting pass over the lossless copy
  J->>M: Replace preview with final layers
```

What the diagram fixes: the archive is written before and independently of the stream; the stream opens only after an authorisation; only committed text reaches downstream summarisation and indexing; and the preview is replaced by a pass over the local copy (rule D1).

### B5.2 Imported file, fully local batch pipeline

```mermaid
sequenceDiagram
  participant U as User
  participant I as Import and ingest
  participant A as Raw archive
  participant V as VAD and segmenter
  participant J as Job orchestrator
  participant R as ASR runtime host
  participant D as Diarization host
  participant F as Aligner
  participant M as Merger
  U->>I: Choose file and attest consent
  I->>A: Store original bytes and lossless working copy
  J->>V: Detect speech regions
  V-->>J: Chunk plan within the engine limits
  par Whole-session diarization
    J->>D: Whole working copy
    D-->>J: Speaker turns and overlap flags
  and Chunked recognition
    loop each chunk
      J->>R: Chunk with 2 to 5 s overlap
      R-->>J: Words and times
    end
  end
  opt ASR gave segment-level times
    J->>F: Segments of 60 s or less plus text
    F-->>J: Word times
  end
  J->>M: ASR, aligner and diarizer layers
  M-->>U: Speaker-attributed transcript with progress and confidence flags
```

### B5.3 Local failure and the consent gate

```mermaid
sequenceDiagram
  participant J as Job orchestrator
  participant L as Local runtime host
  participant G as Policy and egress gate
  participant U as User
  participant K as Cloud adapter
  participant X as Vendor
  J->>L: Run chunk
  L-->>J: Out of memory or too slow for live
  J->>J: Check fallback ladder and privacy mode
  alt Privacy mode is local-only
    J->>U: Offer smaller local engine or later batch run
  else Cloud allowed
    J->>G: Request authorisation for a named route
    G->>U: Show destination, data sent, vendor handling, cost, and what happens if declined
    alt Granted
      U->>G: Grant for this meeting
      G->>K: Destination allowed
      K->>X: Send audio under the user key
      X-->>K: Result
      K-->>J: Normalised layers and usage
    else Declined
      U->>G: Decline
      G-->>J: No egress
      J->>U: Local result later or stop
    end
  end
```

### B5.4 Streaming drop and session rotation

```mermaid
sequenceDiagram
  participant C as Capture and ring buffer
  participant S as Streaming manager
  participant V as Vendor stream
  participant M as Merger
  participant A as Raw archive
  C->>A: Frames keep landing locally
  C->>S: Frames
  S->>V: Frames
  V--xS: Connection drops or session cap reached
  S->>S: Mark gap and keep the committed text
  S->>V: Reconnect same route and replay buffered frames plus overlap
  V-->>S: Partial and final events
  S->>M: Merge on word times in the overlap
  Note over S,M: Speaker labels from the new session are session-local, so labels are reconciled later
  S->>M: Mark the join for the end-of-meeting pass
```

### B5.5 Data flow and trust boundaries

```mermaid
flowchart LR
  subgraph DEV["Device trust zone"]
    MIC["Microphone and system audio"]
    ARC[("Raw archive and tracks")]
    DER["Derived chunks"]
    LCL["Local runtime hosts: no sockets by design"]
    LAY[("Layers and transcript")]
    VAULT["Secrets vault"]
    EMB["Speaker embeddings: scratch only"]
  end
  GATE{"Egress gate"}
  subgraph VND["Vendor zone: user account or publisher account"]
    CLD["Vendor ASR and diarization"]
  end
  subgraph MIR["Model mirror"]
    CDN[("Signed manifest and pinned model files")]
  end
  MIC -->|"raw audio"| ARC
  ARC -->|"derived audio"| DER
  DER --> LCL
  LCL -->|"words and turns"| LAY
  LCL --> EMB
  DER -->|"audio, only after authorisation"| GATE
  VAULT -->|"key or short-lived token"| GATE
  GATE -->|"audio and credentials"| CLD
  CLD -->|"text and speaker labels"| GATE
  GATE --> LAY
  CDN -->|"model files, user-started"| GATE
  GATE -->|"verified files"| LCL
```

| Data class | Created | May leave the device? | Controls |
|---|---|---|---|
| Raw audio and tracks | Capture or import | Only through the gate to an authorised destination | Authorisation (B4.5); consent record; deletion cascade (B8.4) |
| Derived audio (chunks, enhanced tracks) | Segmenter, preprocessor | Same as raw audio | Same |
| Transcript layers | ASR, aligner, diarizer | Not by default. Sending text to any further service is a separate decision outside this part | Same gate applies to any later service |
| Speaker embeddings | Diarizer | No. Kept in memory or per-job scratch, deleted when the job ends, never synced | Voiceprint enrolment is a separate opt-in (B8.4; 09b section 10.3) |
| API keys and tokens | User entry | Only to the vendor they belong to | Vault; never in URLs, logs or backups (B8.1) |
| Model files | Download | Inbound only | Signed manifest, pinned commit, hash check (B8.3) |
| Telemetry | Libraries by default | Must be off in local-only mode | Switches and platform denial (B8.2) |

## B6. Capture, preprocessing, segmentation and transcript assembly in detail

### B6.1 Capture and import

Adapters implement only documented routes. The full platform matrix is 10a A1 and A1a; the architecture consequences are below.

| Requirement | Design | Evidence |
|---|---|---|
| Separate tracks, one clock | Microphone ("local") and system or remote audio ("remote participants") are stored as separate tracks with a shared monotonic clock. The remote track may still hold several speakers | Per-channel input made attribution easier (NOTSOFAR multichannel about 51% relative better); Google advises sending each channel separately (10a A5d, Tier B and C) |
| Platforms with a system-audio route | macOS (Core Audio process tap from 14.2, or ScreenCaptureKit), Windows (WASAPI loopback, process loopback from build 20348), Chromium (`getDisplayMedia`, prompted each time) | 10a A1a (Tier C; browser system-audio test is Tier D) |
| Platforms without one | iOS and Android cannot capture same-device cellular or VoIP call audio in a third-party app. Offer: the platform's own recording with user import, speakerphone with a second device, or a telephony or meeting API | 10a A1, P7 |
| Meeting-platform APIs | Zoom RTMS, Teams Graph transcripts, Twilio. Do not build on the Google Meet Media API (shut down 2027-01-15) | 10a A1, P5, P6 |
| Capture health | Read back the settings the platform actually applied (browser `getSettings()`; browser defaults are user-agent defined), detect clipping and low level, and warn. On iOS read the Voice Isolation mode, which may suppress a loudspeaker voice and cannot be overridden by apps | 10a A1a, A4 (low-quality microphones: no model-level study) |
| Background operation | iOS: record category with a background audio mode, interrupted by calls. Android: microphone foreground service started from the foreground, silenced during a call | 10a P3 |
| Consent service | Pre-recording step that defaults to all-party consent everywhere, optional recorded announcement, user attestation, persistent in-app indicator in addition to OS indicators, consent evidence (time, method, jurisdiction assumption) stored with the recording. Imported files get the same step | 10a A3c, Apple App Review 2.5.14 (Tier C). Not legal advice; California PC 632 text was not retrieved (COM-F12) |
| Speaker identity | Anonymous labels by default. Enrolment or cross-meeting identification is a separate opt-in with its own consent | 09b section 10 |

### B6.2 Format conversion

| Stage | Output | Rule |
|---|---|---|
| Ingest | Original bytes, untouched | Always kept (rule D2) |
| Working copy | Lossless audio per track at the source sample rate | One decode from the original; every later input is derived from this copy and never from a previously lossy file |
| Engine input | Per-engine sample rate, channel layout and container read from the descriptor (for example mono 16 kHz for pyannote community-1) | Derived on demand and cached by a hash of (working copy, input spec) |
| Upload encoding | Chosen from the route's `formats`, `max_file_size` and `max_duration` fields | Prefer splitting a lossless copy over lossy compression. If lossy is unavoidable, prefer AMR-WB then OGG Opus (Google guidance); Opus at 32 kbps or above is a **proposed floor, unmeasured** |
| Channels | Per-channel upload when channel-based attribution matters; mono mix otherwise | Billing differs: AssemblyAI and Google STT V1 bill each channel, Amazon bills two channels once (09a A4.5). Mixing to mono removes the doubling and also removes channel-based speaker separation |

Size arithmetic (this section's own, not a vendor figure): 16 kHz mono 16-bit PCM is 32,000 bytes per second, 115.2 MB per hour. A 25 MB request cap (OpenAI) therefore holds about 13 minutes of uncompressed audio, so a one-hour meeting needs compression or about five requests.

### B6.3 Preprocessing as a plan option

Preprocessing is never a fixed stage. The planner enables a switch only when its precondition is detected.

| Switch | Precondition | Effect measured in the evidence | Default |
|---|---|---|---|
| Echo cancellation | The same device plays far-end audio and a playback reference is available | RNN-T at SER 0 dB: 58.0 to 12.0 WER (B-WS06-098, -099) | On when the precondition holds |
| Spatial processing (MVDR, GSS, beamforming) | True multichannel input from an array | LibriCSS 7-channel MVDR 43.3 to 21.7 at 40% overlap; NOTSOFAR multichannel 10.8 against single-channel 22.2 (B-WS06-076, -077) | On when the precondition holds |
| Separation | Overlap regions taken from the session-level diarization output (pyannote.audio 4.x removed the stand-alone overlap pipeline) | Hurts non-overlapped speech (12.7 against 11.8), helps heavy overlap (35.6 against 43.3) | Only on detected overlap |
| Mild enhancement, remixed with the original | A small or clean-trained on-device model, or human playback | Helps weak models (wav2vec2 17.13 to 10.20); remixing recovers most of the benefit | Off |
| Single-channel denoising | A strong ASR | Worsened semantic WER in 40 of 40 configurations (B-WS06-026) | Never for strong ASR |
| Voice isolation, personalised suppression | Multi-party capture | Removes legitimate speakers by design (10a A5b) | Never |
| AGC on the ASR path | Any | Google advises against; no independent measurement | Off |
| Packet-loss concealment before a strong ASR | Streaming | Large-v2 15.4 to 16.2 (hurts); base 24.0 to 20.4 (helps) | Never for strong ASR |

Evidence tiers are B except the AGC row (C). The single-channel denoising study is authored by a team whose own system was among those tested (RR-07).

### B6.4 Voice activity detection

| Role | Policy |
|---|---|
| Decode gate | VAD chooses where to decode and never deletes audio. Whisper-family decoders emitted words for 61.9% of 42 room-tone clips (B-WS06-060), so regions without speech are not sent to autoregressive and audio-LLM engines. Text emitted inside non-speech regions is flagged |
| Thresholds | Low threshold with 200 to 500 ms padding; rescan rejected regions at session end (the CAST approach). WebRTC VAD missed 64% of speech on a multilingual set in a vendor run (B-WS06-319), so quiet and distant speakers are protected by conservative settings |
| Client endpointing | Needed where the route has client-driven commit (MAI-Transcribe-2-Streaming, GPT-Live-Transcribe, ElevenLabs Scribe v3 Live manual commit, Saidwire) or no end-of-speech detection (Rime STT, 120 s per stream) (05 section 1.4) |
| Idle gating | On session-billed routes (AssemblyAI, Soniox, Cartesia, IBM, Saidwire, Nari) silence is billed, but whether and how much VAD gating saves was not measured. Gate sending only where the route's rules allow it: IBM Watson needs at least 15 s of audio in each 30 s |
| Component choice | Silero (MIT), FireRedVAD (Apache-2.0), NVIDIA MarbleNet v2.0 (NVIDIA Open Model License, last modified 2025-10-24, drift check before shipping), pyannote segmentation-3.0 (MIT, gated; the catalogue marks it deprecated). Avoid TEN VAD unless counsel accepts its additional conditions; Picovoice Cobra validates an AccessKey online, so it is not eligible for local-only mode. Use a vendored, reviewed build rather than `torch.hub.load(..., trust_repo=True)` |
| Evidence limit | Every VAD comparison found is vendor-run and each vendor ranks itself first (contradiction C10); no independent VAD benchmark exists (10a A5c) |

### B6.5 Long-duration segmentation

The segmenter builds a **chunk plan** from the speech regions, the engine's decoder family and the route's limits. The plan is stored, so a failed job resumes from it.

| Decoder or service | Plan | Evidence |
|---|---|---|
| Whisper-family decoders | VAD segments of 30 s or less, 2 to 5 s overlap; monitor repetition (WhisperX VAD cut-and-merge cut repeated 5-grams from 131 to 75 on one long recording, B-WS06-330) | 10a A6a (B) |
| Qwen3-ForcedAligner | Segments of 60 s or less until contradiction WS06 C13 (990.1 ms at 300 s against the vendor's 52.9 ms) is settled | 10a A6b |
| TDT and CTC models (Parakeet TDT v3) | Coarser chunks. The vendor card states 24 min with full attention on an A100 80 GB, or up to 3 h with local attention (Tier C). Device limits are unknown and must come from the timing run | 10a A6a |
| Cloud routes with limits | OpenAI 25 MB per request; Google `Recognize` about 1 min and 10 MB inline, `BatchRecognize` 8 h; AssemblyAI Sync API 20 min and no diarization; Gemini Transcribe 1 up to 8 h but 15 min with diarization; Gladia 135 min per request; Azure batch diarization 240 min per file | 09a A2.4 (C) |
| Services that chunk and keep labels | Where the route's duration limit covers the recording, prefer one request, because the service keeps labels consistent (06b scenario 10, evidence Low) | 06b |

Plan steps: (1) read route and engine limits from the descriptor; (2) cut at VAD pauses nearest the limit, never mid-word where a pause exists; (3) add overlap; (4) record each chunk's offset on the session clock; (5) assign chunk ids as a hash of (recording, range, configuration) so a retry is idempotent. Run diarization on the **whole session**, not per chunk: speaker-counting errors "propagate catastrophically" in chunked diarization (CHiME-7/8 review, S-WS06-003).

### B6.6 Speaker diarization stage

| Pattern | Planner stages | Where speaker labels come from | Timing source | Evidence label |
|---|---|---|---|---|
| Integrated service | One call to a service with speaker labels | The service | Service word times (segment times for Muse and Zoom Live) | `M-service` where a speaker-attributed error rate exists (vendor-run, Tier C); otherwise "proposed" |
| Composite pipeline | VAD, ASR, optional aligner, whole-session diarizer, join | The diarizer, joined on time | ASR word times or aligner | `M-pipeline` only for the exact pair measured (06b section 2.1); otherwise "proposed (untested)" |
| Joint or diarization-conditioned model | One model call (DiCoW v3.3 with Nemotron 3 Diarization, VibeVoice-ASR, Multitalker-Parakeet) | The model's own speaker segments | Segment level | `M-pipeline` or `M-service` where scored; do not re-split with another diarizer |

Rules:

| # | Rule | Reason |
|---|---|---|
| G1 | Diarize the whole session; reconcile chunk or session-local labels afterwards | B6.5 |
| G2 | Compare the expected speaker count with the engine's cap before the run (Sortformer 4; Nemotron 3 and Gemini 3.5 Transcribe 8; Mistral 10; Soniox 15; Amazon 30; ElevenLabs 32; clustering pipelines no documented cap) | Caps are hard product limits (06a) |
| G3 | Choose the pairing by pipeline measurement, not by standalone rank: the same DiCoW v3.3 ASR scores 17.06, 19.32 and 30.11 tcpWER on AMI-SDM with Nemotron 3 (soft), DiariZen and Sortformer v2.1 (B-WS05-166, -154, -158; NVIDIA, 5 s collar, Tier B) | 06b section 2.3 |
| G4 | Label every unmeasured pairing "proposed (untested)" in the interface | Spec §14 |
| G5 | Embeddings are scratch data: in memory or per-job storage, deleted at job end, never synced. Enrolment is a separate opt-in | 09b section 10.3 |
| G6 | Check the licence verdict for the publisher's distribution before offering a diarizer: Nemotron 3 Diarization (OpenMDW-1.1) and pyannote community-1 (CC-BY-4.0, gated) are commercially usable with conditions; DiariZen and Sortformer v1 are CC-BY-NC-4.0; the Sortformer v2.1 licence is contradictory across sources (COM-F07, open); pyannoteAI Precision's commercial-licence item reads "no" under current terms (counsel item) | 06a section 6; 09b |
| G7 | pyannote.audio 4.x sends telemetry by default; set `PYANNOTE_METRICS_ENABLED=0` and apply the offline checklist (B8.2) | 09b section 9.1 |

### B6.7 Forced alignment

Run the aligner only when the ASR returns no word times or coarse ones (segment-level engines: Meta Muse, Whisper small, DiCoW v3.3, Multitalker-Parakeet, VibeVoice-ASR word times not independently verified; Nemotron 3.5 ASR Streaming unknown). Align per VAD segment.

| Aligner | Licence | Segment limit and caveat |
|---|---|---|
| NVIDIA NeMo Forced Aligner | Code Apache-2.0; checkpoint licence varies | Memory-bound on audio of an hour or more; check each checkpoint |
| Qwen3-ForcedAligner-0.6B | Apache-2.0 | 11 languages; 60 s or less in this design because of WS06 C13 |
| Montreal Forced Aligner | Code MIT; models CC BY 4.0 (confirm per model) | Per-language models |
| WhisperX default wav2vec2 aligners | Code BSD-2-Clause; per-language models vary: English MIT; French, German, Spanish, Italian and Vietnamese CC-BY-NC-4.0; Hindi, Croatian, Hebrew and Galician declare no licence | Use only explicitly licensed per-language models; alignment downloads for en, fr, de, es, it ignore `HF_HUB_OFFLINE` (09b section 9.2) |
| MMS_FA (torchaudio), `ctc-forced-aligner` | CC-BY-NC-4.0 | Not for a commercial product |
| whisper-timestamped | AGPL-3.0 | Avoid |

Every word carries `time_source`: `native`, `forced-aligned` or `segment`. Drift figures are vendor-reported and contested (10a A6b); this design does not rely on any of them.

### B6.8 Speaker-attributed transcript generation

The merger applies the six rules of 06b section 5.3 as an interface contract. The word record is in B9.

| Rule | Behaviour |
|---|---|
| Clock | All times in seconds from the start of the local recording; each chunk's offset is added before any join |
| Assignment | Each word goes to the diarization turn with the largest overlap with the word interval; ties by word midpoint; words in gaps go to the nearest turn within a small tolerance and are flagged |
| Overlap | Where the diarizer reports more than one active speaker, mark words `overlap` and treat the speaker as low confidence. Serialised ASR (Whisper, VibeVoice) cannot recover the second speaker |
| Segment-only ASR | Attribute whole segments; interpolate word times only after a forced-alignment pass |
| Layers | ASR words, aligner output and diarizer turns stay separate and versioned; the transcript view is computed on read, so one layer can be re-run alone |
| Labels | Session-local labels become stable speakers only through reconciliation (B6.9). Labels are not identities |

### B6.9 Chunk boundary reconciliation

Proposed procedure (10a A6c; no benchmark of boundary-reconciliation quality exists):

1. Cut with 2 to 5 s overlap and record each chunk's offset.
2. In the overlap, match words from the two chunks by normalised text and time proximity, using a longest common subsequence.
3. Keep the version of a matched word from the chunk in which it lies farther from the chunk edge (a design heuristic, unmeasured), and drop the duplicate.
4. At every join run a repetition check and a non-speech insertion check; a failure marks the region for re-decoding with a different segmentation.
5. Speakers: take session-level diarization as the authority. For session-local labels (Meta Muse sessions of 60 min, Zoom Live, streaming services, rotated sessions) compare speaker embeddings or run a post-meeting diarization pass; never merge by label name.
6. Segment-only ASR joins on time, not text.
7. Mark low-confidence joins in the data (`join_confidence`) so the interface can show them.

## B7. Streaming, progress, failure recovery and cost estimation in detail

### B7.1 Streaming transcription

| Concern | Design | Evidence |
|---|---|---|
| Authoritative copy | The raw archive is written whether or not a stream is open. The stream is a preview and is replaced by an end-of-meeting pass over the lossless copy | Frame loss degrades a strong model by 18% relative at 10% loss and 43% at 20% (Whisper large-v2, FLEURS French, zeroed frames; 10a A4, Tier B) |
| Frame delivery | Frames pass through a local ring buffer so a dropped connection can be replayed with overlap. Pace frames as the route recommends (the benchmark protocol replays at 20 ms frames, 07c P7) | 07c; 09a A2.4 |
| Partial and final text | Partial text is **provisional** and is never summarised, indexed or exported. Only committed text feeds downstream steps. Show the state in the interface | 05 section 1.3: first-partial text is much less accurate than final text for some models and close to it for others; no benchmark publishes revision counts (AA-derived proxy, internal use; see the note below the table) |
| Stability setting | Where the vendor offers a stability level (Amazon Transcribe low, medium, high), expose it as a profile parameter, because it trades speed for accuracy | 05 section 1.3 (Tier C documentation) |
| Commit semantics | Per-route flag in the descriptor: `server-vad`, `client-commit`, `pause-or-speaker-change`, `none`. Client-commit and no-endpointing routes need the app's own VAD and turn logic | 05 section 1.4 |
| Endpointing thresholds | Treat vendor defaults as tuned for one speaker waiting for a reply (Alibaba 800 ms silence, Lokutor about 0.7 s). Expose the threshold and test it on meeting audio before shipping defaults | 05 section 1.4; no evaluator measures endpointing error on multi-speaker audio |
| Live speaker labels | Show a speaker id on partial text only as a draft. Labels are final when the route says so (AssemblyAI at turn end; Modulate at finalisation; Krisp committed segments). Labels are session-scoped, so a rotated session starts a new label space that is reconciled later | 05 sections 1.3 and 1.5 |
| Routes that cannot label live | Show captions without labels and add labels from a batch pass after the meeting (B3.4) | 05 section 1.5: 25 of 48 ranked cloud models document no live labels |
| Session rotation | Rotate before the cap, with overlap, and treat the join like a chunk boundary (B6.9) | Caps in B7.2 |
| Latency display | Measure microphone-to-screen delay on the device and show it. No evaluator measures it, and the figures across evaluators differ by 1.1x to 6.7x for the same service | 05 section 1.2 |
| Unsuited engines | Do not default to engines built for voice-agent turns. Krisp's agents model finalises about 2.4 s after speech except at turn ends | 05 section 1.4 |
| Local streaming | Native streaming local options are Nemotron streaming, Moonshine streaming, Parakeet EOU 120M, Zipformer and Voxtral Realtime. None of the seven ranked local models emits speaker labels, so live labels need an add-on diarizer, which is a proposed architecture. Moonshine Voice's opt-in speaker identification re-clusters in 120 s windows, so spans can move, merge, split or change speaker | 05 sections 1.5 and 3; 08 section 3 |
| Simulated streaming | Whisper-style models re-decode on a sliding window. The interface labels them "simulated live" | 08 section 3 |

The partial-versus-final proxy and the cross-evaluator latency spread come from Artificial Analysis rows quoted in 05 sections 1.2 and 1.3. Source: Artificial Analysis (artificialanalysis.ai); internal use only. No number from them sets a default or a preset here.

### B7.2 Cloud adapter requirements

Each adapter publishes the following in its descriptor and the planner reads them; the adapter hides the vendor's wire details.

| Concern | Requirement | Evidence |
|---|---|---|
| Authentication | Scheme per route (API key, Bearer, SigV4, IAM, Entra, token exchange). A native client may call the vendor directly; a browser client must use a vendor short-lived token | 09a A2.5 |
| Short-lived tokens | Documented for OpenAI (ephemeral client secrets), AssemblyAI (temporary tokens), Speechmatics (JWT), Soniox (temporary keys), Cartesia, Reson8, RTZR (6-hour JWT), AWS (STS, presigned URLs) and Azure (Entra). **Not documented** on the pages read for Alibaba, the Gemini live page, or the Voxtral 3 realtime guide (Bearer only, which a browser cannot set on a WebSocket). ElevenLabs single-use tokens are in the checklist note but the route field says the client-side mechanism was not verified | 09a A2.5, K4 |
| Key location | A long-lived key must exist somewhere to mint a token; under BYOK that is the device vault | 09a A2.5 |
| Transport | REST, SDK, WebSocket and gRPC are the common types (counts in B2 row 6). Do not put a key in a URL: Modulate takes the streaming key as a query parameter and warns that proxy logs can capture it | 09a K3 |
| Job model | `sync`, `async-upload-poll` or `stream-*`, declared per route | Catalogue `api_types`, `streaming` |
| Limits and rotation | Declared per route (table below) | 09a A2.4 |
| Concurrency | Amazon: 25 concurrent streams per region (adjustable); Speechmatics Free: 2 concurrent real-time sessions; AssemblyAI free: 5 new streams per minute. Under BYOK each user's own account limits apply, so onboarding must show them | 09a A2.4 |
| Error normalisation | Map vendor errors to `auth`, `plan-state`, `quota`, `rate-limit`, `limit-exceeded`, `unsupported-capability`, `transient`, `model-retired`, `region-denied` | 09a K6 (Mistral Free returns HTTP 402 until credit exists) |
| Version handling | Pin the model identifier where documented (49 of 156 cloud models); store the served version; see B3.5 | 09a A6 |
| Remote data | Implement `Delete` where the vendor has an API; record the remote object ids with the job | 09b section 9.4 |
| Usage and billing | Return billed seconds and channels so the estimator can reconcile | 09a A4.5 |
| Conformance | Each adapter passes the streaming latency harness (07c P7) and the batch harness (07c P8) before release | 07c |

Streaming session limits that force rotation in a two-hour meeting (09a A2.4, Tier C; read 2026-12-12 to 2026-12-14):

| Route | Documented limit | Two-hour meeting |
|---|---|---|
| Google Cloud Speech-to-Text V2 `StreamingRecognize` | 5 min per stream | Rotate about 24 times |
| Gemini live models | 10 min per session | Rotate about 12 times |
| Meta Muse Voice Transcribe | 60 min, no resume token | Rotate once; labels restart |
| Zoom Scribe live | 120 min | At the cap; plan a rotation |
| AssemblyAI, Gladia | 3 h | One session |
| Soniox v6 (v5: 300 min per stream, removed 2026-12-15) | 5 h | One session |
| Speechmatics real-time | 48 h | One session |

### B7.3 Progress and job states

```mermaid
stateDiagram-v2
  [*] --> Queued
  Queued --> Planning: profile resolved
  Planning --> AwaitingAuthorisation: route leaves the device
  Planning --> Running: local route
  AwaitingAuthorisation --> Running: granted
  AwaitingAuthorisation --> Declined: declined
  Running --> Paused: user, battery or thermal
  Paused --> Running: resume
  Running --> Recovering: failure
  Recovering --> Running: retry inside the authorised destination
  Recovering --> AwaitingUser: destination or model would change
  AwaitingUser --> Planning: user picks an alternative
  AwaitingUser --> Failed: user stops
  Running --> Assembling: all chunks done
  Assembling --> Complete
  Declined --> [*]
  Failed --> [*]
  Complete --> [*]
```

| Stage | Progress signal | ETA source |
|---|---|---|
| Ingest and conversion | Bytes processed of bytes total | Measured on this device |
| VAD and chunk plan | Audio seconds scanned | Measured |
| Chunked recognition | Completed audio seconds of total audio seconds | Real-time factor of the first completed chunks on this device or route. Catalogue figures are never used as an ETA: phone speed rows come from 100 short utterances or one 7.7 s clip (08 section 8) |
| Whole-session diarization | Often none from the engine; show an indeterminate state until it returns | Unknown until measured |
| Alignment | Segments done of segments total | Measured |
| Merge and reconciliation | Joins done of joins total | Measured |
| Cloud async job | Vendor job state, polled | Vendor state only |

Every progress event also carries the text state (`provisional` or `final`), the running cost for metered routes, and any join or flag counts. Background execution while the screen is off was not researched beyond the capture rules in B6.1 (see Limitations).

### B7.4 Failure recovery

Principle: recovery inside the authorised destination is automatic; any recovery that would change the destination, the model or the privacy status asks first (rules E1 to E8).

| Failure | Detection | Recovery | Asks the user? |
|---|---|---|---|
| Network drop in a live stream | Socket close or missed events | Reconnect to the same route, replay buffered frames with overlap, mark the join, keep recording locally | No |
| Session cap reached | Documented cap or vendor close code | Rotate with overlap; reconcile labels later | No |
| Rate limit or concurrency limit | 429 or vendor error | Back off and queue on the same route | No, unless the wait exceeds a user-set limit |
| Plan-state error (for example HTTP 402) or exhausted credit | `plan-state` | Stop, name the error class, show where to fix it in the user's own account | Yes |
| Invalid or revoked key | `auth` | Stop; offer re-entry. Never retry in a loop | Yes |
| Route outage | Health check and repeated `transient` errors | Retry the same route; then offer the same model on another host or another vendor (a new party), or a local engine if installed | Yes for any new party |
| Model retired or shutdown within the warning window | `model-retired` or lifecycle date from the registry | Offer the successor from the registry with its terms; for auto-routing vendors record the served version | Yes if the terms or destination differ |
| Request too large or too long | `limit-exceeded` | Re-plan chunks; never re-send the same oversize request | No |
| Local out of memory | Runtime host report | Unload, retry with a smaller chunk; then follow the fallback ladder (B4.5) | Yes for a smaller model unless pre-enabled; yes for cloud |
| Thermal or battery pressure | OS state | Pause, then resume when allowed; offer batch later. The only thermal evidence for budget phones is a vendor's 150 to 240 s decode cap (08 section 6) | No for pause; yes for any model change |
| App killed or crash during capture | Incomplete recording found at start | The raw archive is committed in small segments, so recover what was written and ask whether to continue | Yes |
| App killed during processing | Jobs in `Running` at start | Resume from the last committed chunk. Chunk ids are hashes of (recording, range, configuration), so retries are idempotent; vendor job ids are persisted so polling resumes | No |
| Disk full | Write failure | Stop derived work first; protect the raw archive; ask the user to free space | Yes |
| Model file corrupt or tampered | Hash mismatch | Quarantine and re-download from the pinned source | No for re-download; the download is a user-started network event in local-only mode |
| Hallucination or repetition loop | Non-speech insertion or repeated n-gram monitor | Re-decode the region with a different segmentation; flag if it persists | No |

Checkpoints are written after each chunk to the layer store before the next chunk starts, so a failure never discards completed work.

### B7.5 Cost estimation

The estimator multiplies the **scored** list price by a billed quantity and shows a range with its assumptions. It is a list-price estimate (Tier C), not a quote and not an invoice.

| Input | Source |
|---|---|
| Price per audio hour, batch or streaming, with diarization surcharge where sold separately | Scored price tables (09a A4.1). Use these, not the catalogue route fields: 38 of 109 priced models differ (W24) |
| Billing granularity | Per second with no minimum (Amazon, Azure, ElevenLabs, Speechmatics, Alibaba), rounded (Google STT V1 to 1 s; Naver 15 s units), per-request minimum (RTZR 10 s, Voicegain 6 s, Rev 15 s), silence billed (AssemblyAI and Soniox streaming, Cartesia, IBM, Saidwire, Nari), speech only (AmiVoice), per minute (OpenAI) (09a A4.5) |
| Channel handling | Per-channel billing on AssemblyAI and Google STT V1; Amazon bills two channels once |
| Add-ons and uplifts | Keyterms, medical modes, language detection; residency uplifts of 10% at OpenAI and Google regional endpoints (09a A4.7). These are **not** in the scored price and are added from route fields where known, otherwise shown as "not included" |
| Fixed fees | Cartesia Pro USD 5 a month, Reson8 Launch EUR 20 a month, iFLYTEK prepaid packages, Cloudflare Workers Paid USD 5 a month (09a A5.4). Shown as a separate line, never folded into the hourly rate |
| Duration | Known for files; a running meter for live sessions |

Range rule: the low end is the billed audio duration; the high end is the whole connected session for session-billed routes, the per-channel multiple where applicable, and add-ons the user has switched on.

Illustrations (arithmetic on scored list prices, 09a A4.4; not measurements):

- On Amazon Transcribe (batch 0.36, streaming 0.60 USD per audio hour, both with diarization), a one-hour meeting that is streamed live and then re-processed from the local copy on the same route costs 0.60 + 0.36 = 0.96 USD, not 0.60. The estimator therefore shows the preview and the final pass as two lines whenever both go to the cloud.
- A two-channel upload to a route that bills each channel doubles the billed hours for a one-hour meeting; mixing to mono removes that charge and also the channel-based attribution.

Controls: a per-meeting cap and a monthly cap; any action that would pass the cap needs explicit confirmation; local engines show "no per-hour fee; device cost unmeasured" because hardware, energy and engineering cost were not measured; every estimate states the price date and tier; stale or restricted price rows (a tier new customers cannot buy, a promotion with an end date, a China-only region) are marked and excluded from "cheapest" suggestions. Under the user's key the estimate is the user's bill; under the publisher's account it is a cost floor to which retention, support, failed-request and abuse costs must be added (09a A5.1).

## B8. Keys, offline enforcement, model storage and deletion in detail

### B8.1 Secure API-key management (device plane)

Requirements K1 to K8 come from 09a A3.3. This section maps them to the secrets vault (M17) and records what the platform documents say. The platform pages were re-read on 2026-12-14 for this section; no store was tested.

| Platform | What the documentation says (re-read 2026-12-14) | Proposed use |
|---|---|---|
| Android | The Android Keystore keeps key material from entering the application process, and key material can be bound to secure hardware (the Trusted Execution Environment or StrongBox), so it cannot be extracted from the device. Google cautions that StrongBox is slower and "for most apps" not necessary. The documented use is cryptographic keys, not arbitrary secret strings | Generate a non-exportable Keystore key, use it to encrypt the vendor key, and keep only the ciphertext in app-private storage that is excluded from backup. Check the key's security level and record it. This wrapping pattern is a proposal built on the documented behaviour |
| Apple platforms | Keychain items whose accessibility attribute ends in `ThisDeviceOnly` can be restored to the same device from a backup but are not migrated when another device's backup is restored. Apple names `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly` for "extremely sensitive data that you never want stored in iCloud" | Store each vendor key as a Keychain item with a `ThisDeviceOnly` accessibility level, with iCloud synchronisation off. Apple documents four levels (When Passcode Set, When Unlocked, After First Unlock, Always); pick the level that matches when background processing needs the key. That choice, and the behaviour on macOS specifically, were not verified |
| Windows | `CryptProtectData` encrypts data so that, typically, only a user with the same logon credential on the same computer can decrypt it; the `CRYPTPROTECT_LOCAL_MACHINE` flag lets any user on the machine decrypt; roaming-profile users can decrypt from another computer. The prompt-structure flow is deprecated and will be removed in April 2027 | Use per-user protection with no local-machine flag, pass no prompt structure, and store the protected blob in the user's app data. Windows Credential Manager and enterprise key stores were not researched |
| Browser | No platform vault was researched. Vendors document short-lived tokens for browser use (B7.2) | Use short-lived vendor tokens. Do not persist a long-lived key in the browser by default; where BYOK is offered in a browser, hold the key in memory for the session |
| Linux desktop, server-side vault for the managed plane | Not researched | Open (see Limitations) |

| Req. | Requirement | Where it is enforced |
|---|---|---|
| K1 | Key stays in the operating system's credential store on the user's device; never in settings files, synced or backed-up documents, exports, logs, crash reports or analytics | Vault API returns an opaque handle; the logger redacts by pattern; backups exclude the vault blobs |
| K2 | Call the vendor directly from the device with the user's key; no relay through the publisher's servers, no pooling | Egress gate allows a BYOK route only from the device plane |
| K3 | Never put a key in a URL or log line | Adapters forbid query-string keys unless the vendor has no alternative (Modulate), and then log only the host and path |
| K4 | Browser and web-view clients use vendor short-lived tokens | Adapter descriptor `short_lived_token`; native clients may call directly |
| K5 | Scope the credential: scoped API tokens (Cloudflare), least-privilege IAM and temporary STS credentials (AWS), Entra tokens (Azure), per-project keys (Soniox, Gemini API) | Onboarding explains the scope to create for each vendor |
| K6 | Validate on entry with one cheap call; show vendor, plan and error class; handle plan-state failures | `Prepare` contract (B3.3) |
| K7 | Provide replace and delete-local-key actions; log only a short fingerprint | Settings; revocation itself happens in the vendor console, which this programme did not check per vendor |
| K8 | Tell the user what the vendor does with their audio under their own plan | Authorisation prompt (B4.5) and 09a A3.4 |

### B8.2 Offline privacy enforcement

"Local" is not "offline" (09b section 9). Enforcement is layered, and a library flag is never the only layer.

| Layer | Control | Status of the evidence |
|---|---|---|
| L0 Policy | Privacy mode `local-only` is a hard filter in selection and in the egress gate | Design |
| L1 Egress gate | A single choke point for every outbound call (cloud adapters, streaming manager, model manager, registry sync, update checks, crash upload, analytics). Deny by default in local-only mode. The model download is the one explicit, user-started exception | Design |
| L2 Library hardening | Set before any library initialises: `HF_HUB_OFFLINE=1`, `HF_HUB_DISABLE_TELEMETRY=1`, `DO_NOT_TRACK=1`, `HF_HUB_DISABLE_IMPLICIT_TOKEN=1`, `HF_HUB_DISABLE_UPDATE_CHECK=1`, `PYANNOTE_METRICS_ENABLED=0`, `ORT_DISABLE_TELEMETRY=1`, `VLLM_NO_USAGE_STATS=1`, `CACTUS_TELEMETRY=0`; FluidAudio `ModelHub.offlineMode = true`; OpenVINO tooling `opt_in_out --opt_out`. Ship every model file pinned to a commit, plus NLTK `punkt_tab` and any WhisperX aligner files; run WhisperX with `--model_cache_only True`; never use `torch.hub.load` or `trust_remote_code` | 09b section 9.2 (B for code reading, C for documentation). The WhisperX torchaudio aligner downloads for en, fr, de, es and it ignore `HF_HUB_OFFLINE` |
| L3 Platform denial | Remove the permission to open sockets where the platform has one, for the inference worker or the whole build | See table below |
| L4 Verification | A network-disabled end-to-end run and a traffic capture on each shipping build, repeated on every runtime or library upgrade (sherpa-onnx pins ONNX Runtime 1.28.2, which predates ORT's telemetry; re-check on upgrade) | **Not performed by this programme** |
| L5 Claims | Make "audio never leaves your device" only for a build that passed L4 with every component local. Otherwise say what is true: processing runs on this device; model downloads and updates use the network | 09b section 9.3 |

Platform-level denial, as documented (re-read 2026-12-14):

| Platform | Mechanism | What the documentation says | Consequence |
|---|---|---|---|
| macOS | App Sandbox entitlement `com.apple.security.network.client` | "A Boolean value indicating whether your app may open outgoing network connections"; introduced in macOS 10.7 | A sandboxed build or helper without it is not allowed outgoing connections. Whether to split inference into a separate helper was not researched |
| Android | `INTERNET` permission | "Allows applications to open network sockets"; a normal permission | The permission belongs to the application, so an app that also calls cloud engines holds it. A build that is verifiably unable to reach the network would be a separate app or build flavour (design inference) |
| Windows | `internetClient` capability | Applies only to AppContainer apps; a medium-integrity (full-trust) packaged app "can already perform those operations without requiring those capabilities" | Omitting the capability does not stop a full-trust desktop app. Use an AppContainer trust level or an outbound firewall rule (firewall rules were not researched) |
| iOS and iPadOS | No per-app network-denial entitlement was established | Not researched | Rely on the egress gate and on L4 verification |
| Browser | Not applicable | Transformers.js loads models and WASM from a CDN by default; ORT telemetry is on by default only on Node | Self-host model and WASM files |

Components that cannot support local-only mode, or only with disclosure:

| Component | Behaviour found | Treatment |
|---|---|---|
| Picovoice SDKs (Falcon, Cobra, Leopard, Cheetah) | AccessKey validated online; usage pushed when online | Not eligible for local-only mode |
| pyannoteAI on-premises | The Terms require the customer to allow telemetry requests | Not eligible |
| Moondream Kestrel runtime (for `moondream/parakeet-ultra`) | Telemetry about every 60 s, no opt-out documented | Not eligible |
| TheStage SDKs | Token validation and engine downloads need network access (04) | Not eligible |
| Argmax Pro SDK | Licence checked online every 30 days; Enterprise can be fully offline | Eligible only with the Enterprise licence |
| ML Kit GenAI Speech Recognition | SDK sends performance and usage metrics to Google; beta; 18+ only | Disclose; not documented as disableable |
| Android `SpeechRecognizer` | The default recognizer is documented as likely to stream audio to remote servers; the on-device factory is shown as deprecated for a future API level | Use only the on-device factory, with a note on its lifecycle |
| Apple SpeechAnalyzer and DictationTranscriber | Assets come from Apple servers; models are system-updated; revision not pinned | Eligible after assets are installed; store the OS version with each transcript |
| Qualcomm AI Hub assets and QNN | Windows QNN execution-provider plugin "may collect usage data" (Not Independently Verified); QAIRT terms unverified (COM-F18) | Open item |
| AMD Ryzen AI and VitisAI path | FlexML runtime and `.rai` caches have unverified licences (COM-F17) | Open item |
| ONNX Runtime official builds from v1.29.0, Hugging Face libraries, vLLM, Cactus, OpenVINO tooling, pyannote.audio 4.x | Telemetry on by default | Eligible once the L2 switches are set |

### B8.3 Local execution, model download and storage

**Runtime hosts by platform** (documented coverage from 08 section 2; none tested here):

| Platform | Candidate hosts | Cautions from the evidence |
|---|---|---|
| iOS and iPadOS | Core ML on the Apple Neural Engine through FluidAudio (Parakeet v3, Phonon-2, Parakeet EOU 120M) and WhisperKit; OS engines SpeechAnalyzer and DictationTranscriber; ExecuTorch (`.pte`, no device numbers published) | The ANE is not automatically faster on iPhone (B-100, B-101); FluidAudio's Parakeet int8 encoder fails to load on A16; Nemotron's encoder needs sharding and about 130 s to load; WhisperKit Pro is commercial with an online licence renewal |
| Android | sherpa-onnx with ONNX Runtime (Moonshine, Whisper, Paraformer, SenseVoice); ExecuTorch (XNNPACK, Vulkan); Qualcomm AI Hub with QNN | Do not target NNAPI (deprecated in Android 15). Qualcomm cards give latency only, with no WER or real-time factor for quantised builds. Classic LiteRT ASR is unverified. ML Kit GenAI Speech is beta |
| macOS | WhisperKit, FluidAudio, MLX (maintainer claims, Tier C), whisper.cpp | First-load compile on each SoC generation; private-API ANE tooling is not shippable through the App Store |
| Windows and Linux laptops | whisper.cpp, faster-whisper with CTranslate2, onnx-asr with ONNX Runtime execution providers, OpenVINO GenAI (static INT8) | DirectML is in sustained engineering; several execution providers are preview. Low-power laptops are not measured |
| GPU workstation and server | faster-whisper, NeMo, TensorRT-LLM, vLLM | vLLM default limits (600 s, 25 MB, 256 MiB decoded) must be raised for meetings and its usage stats switched off. NVIDIA-only runtimes narrow the field |
| Browser | Transformers.js and ONNX Runtime Web, self-hosted | No browser throughput or memory figures were found |

Host rules: each host runs in its own process or worker with no network permission where the platform allows it; a model is admitted only if its peak memory fits the free-RAM budget (planning budgets in 08 section 5, inference not tested: phone-low about 250 MB of model and 0.5 GB peak); telemetry switches are set before the runtime initialises; a model is warmed on a short clip and its real-time factor recorded (B4.1); and a thermal watchdog pauses or asks, never silently switches. Cold starts are real costs: 23.2 s init for a stock sherpa-onnx INT8 model on a 2 GB phone (the same model as an 8-bit MNN build starts in 720.6 ms), 3.36 s first load for Parakeet v3 Core ML on an iPhone 16 Pro Max, about 130 s for the Nemotron encoder (08 section 6.2, Tier C). Show "Preparing model" with progress and cache compiled artefacts.

**Download and storage rules:**

| Step | Rule | Evidence |
|---|---|---|
| Manifest | Signed by the publisher. Per engine: files with SHA-256 and source commit, format, size, licence id, verdict and verification date, minimum RAM and disk, runtime, telemetry switches, `network_capable`, gated flag, attribution text | 09b section 11 |
| Source | A publisher-controlled mirror serves the bytes. Run-time use of Hugging Face libraries is avoided: they send telemetry and revalidate even cached files unless offline mode is set | 09b section 9.1 |
| Formats | Accept safetensors, ONNX, ggml or gguf, CTranslate2, Core ML and ExecuTorch. Do not load pickle formats on a device (`.nemo`, `pytorch_model.bin`, `.ckpt`, `.pt`, `.pth`); convert them offline in a sandbox. pyannote.audio loads checkpoints with `weights_only=False`, so pyannote files must be hash-pinned and trusted. Do not use `trust_remote_code` repositories (for example `BUT-FIT/DiCoW_v3_3`, `CohereLabs/cohere-transcribe-03-2026`); vendor reviewed code instead | 09b section 11 (Tier B and C) |
| Licence gate | Mirror and offer only artefacts whose licence verdict allows it: MIT, Apache, BSD, OpenMDW, CC BY and the NVIDIA Open Model License; not non-commercial or proprietary weights. Ship attribution notices. Re-read each licence before a registry release; two publishers changed a licence in 2026. CC BY 4.0 bars added technological restrictions, so whether encrypting stored weights is one is a counsel item | 09b sections 4 and 11 |
| Gated weights | pyannote community-1 is gated (it needs a Hugging Face token and an accepted user agreement). Whether the publisher may mirror it, or must send each user to accept the gate, is a counsel item | 06b diarizer table; 09b section 5 |
| Pins | Pin each artefact to a commit; never a floating `main`. Some default paths now redirect (the faster-whisper `turbo` default moved to a different repository) | 09b section 11 |
| Download behaviour | User-started, size shown first, resumable, free-space check that includes first-load expansion, hash check before install, atomic install | Design |
| Storage | Model files in app-private storage, excluded from backups because they can be re-downloaded. Recordings and transcripts are user data with their own backup policy. At-rest encryption of recordings was not researched | Design |
| Updates | User-approved. Keep the old version until the new one verifies. Transcript layers keep the version that produced them | D9 |
| Removal | Per-engine removal with space shown; deleting a model never deletes transcripts | Design |

### B8.4 Deletion and retention

One "delete meeting" action removes: audio and tracks, derived chunks, transcripts and layers, speaker embeddings and labels, summaries and any derived index, provider-side copies where a delete API exists (AssemblyAI, AWS, Azure batch, Gemini Files, Soniox async, pyannoteAI delete-media), and any crash or telemetry log that may hold content. Under BYOK the provider copies are in the user's own account, so the interface lists where they are and how to remove them (09b section 9.4). Consent evidence is kept or deleted by an explicit rule shown to the user, not by default.

Speaker embeddings are scratch data (rule G5). If voiceprint enrolment is ever offered, it is a separate opt-in per enrolled person with a written release, a published retention schedule and, in the EU, a data-protection impact assessment. The state laws read in 09b section 10.1 set destruction deadlines (Illinois: when the purpose ends or within three years of the last interaction; Texas: within a reasonable time and at most one year after the purpose ends); this is a research reading, not legal advice.

## B9. Data model

Interface sketch; it extends the merged word record of 06b section 5.3.

| Entity | Holds | Retention and deletion |
|---|---|---|
| `Recording` | Id, start time, capture route, consent record id, jurisdiction assumption, device class | Deleted by the meeting cascade (B8.4) |
| `Track` | Original bytes, lossless working copy, role (`local`, `remote`, `channel-n`), shared clock offset | Same |
| `ChunkPlan` | Speech regions, chunk ranges, overlaps, limits used | Rebuilt on demand; deleted with the recording |
| `Layer` | One run of one engine over a range: header below, plus its output | Versioned, never overwritten; older layers kept until the user prunes them |
| `Transcript` | A view computed on read from selected layers | Not stored as truth |
| `SpeakerRef` | Session-local label and, after reconciliation, a stable speaker number within the recording | No identity, no cross-meeting link unless the user enrolls |
| `ConsentRecord` | Time, method, announcement recorded or not, attestation, jurisdiction assumption | Kept under a visible rule |
| `EgressAuthorisation` | The object of B4.5, with scope, expiry and the meetings it covered | Kept as the audit trail of where audio went |
| `Job` | State (B7.3), checkpoints, vendor job ids, chunk ids, retries | Pruned after completion; vendor job ids kept while remote data exists |
| `EngineInstall` | Engine id, artefact hashes, source commit, installed version, licence verdict and notice | Removed with the engine |
| `KeyRecord` | Vendor, label, fingerprint, plan state, last validation, vault handle. The key itself is only in the vault | Deleted on user action |
| `RegistrySnapshot` | Signed engine descriptors, price tables, lifecycle dates, licence verdicts | Replaced on user-approved update; old snapshot id stays referenced by layers |
| `CostRecord` | Estimate, billed seconds and channels reported by the vendor, price date and tier | Kept with the job |

Layer header (JSON Schema sketch):

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "LayerHeader",
  "type": "object",
  "required": ["layer_id", "recording_id", "type", "engine", "input", "status", "created_at"],
  "properties": {
    "layer_id": {"type": "string"},
    "recording_id": {"type": "string"},
    "type": {"enum": ["preprocess", "vad", "asr", "aligner", "diarization", "joint"]},
    "engine": {"type": "object", "required": ["engine_id", "registry_snapshot", "params_hash"], "properties": {
      "engine_id": {"type": "string"}, "requested_id": {"type": "string"}, "served_id": {"type": ["string", "null"]},
      "registry_snapshot": {"type": "string"}, "params_hash": {"type": "string"},
      "revision": {"enum": ["pinned", "unpinned", "unknown"], "description": "unpinned for system-updated engines; store the OS version in os_version"},
      "os_version": {"type": ["string", "null"]}}},
    "input": {"type": "object", "properties": {
      "track_ids": {"type": "array", "items": {"type": "string"}}, "range_s": {"type": "array", "items": {"type": "number"}, "minItems": 2, "maxItems": 2},
      "derived_from_layer": {"type": ["string", "null"]}, "input_spec": {"type": "object"}}},
    "egress": {"type": "object", "properties": {
      "destination": {"type": "string", "description": "'device' or vendor/route/region"}, "authorisation_id": {"type": ["string", "null"]},
      "key_owner": {"enum": ["user", "publisher", "none"]}}},
    "status": {"enum": ["complete", "partial", "failed", "superseded-preview"]},
    "usage": {"type": "object", "properties": {"billed_seconds": {"type": ["number", "null"]}, "channels_billed": {"type": ["integer", "null"]}, "estimated_usd": {"type": ["number", "null"]}}},
    "evidence_label": {"enum": ["measured-pipeline", "measured-service", "proposed-untested", "not-applicable"], "description": "copied from the registry pairing label"},
    "created_at": {"type": "string", "format": "date-time"}
  }
}
```

Merged word record (extends the 06b table):

```json
{
  "start": "seconds from the start of the local recording",
  "end": "seconds",
  "text": "word as returned by the ASR",
  "track": "track id, or 'mixed'",
  "speaker": "stable speaker number, session-local label, or 'unknown'",
  "speaker_confidence": "number or null (only if the diarizer provides one)",
  "overlap": "true when more than one speaker is active",
  "time_source": "native | forced-aligned | segment",
  "text_state": "provisional | final",
  "language": "ISO code or null",
  "join_confidence": "high | low | null (set at chunk or session joins)",
  "flags": ["non-speech-insertion", "repetition", "gap-assigned"],
  "layer_versions": {"asr": "layer_id", "aligner": "layer_id or null", "diarization": "layer_id or null"}
}
```

Rules: a field the engine did not provide is `null`, never a default; the transcript view never mixes layers from engines whose `evidence_label` the user has not accepted; a re-run adds layers and a new view and never changes an earlier layer.

## B10. What must be validated before the architecture is relied on

Nothing in this part was built or tested. The table lists what must be shown before a claim or a default depends on the design. Suite names refer to the benchmark protocol (07c).

| # | Claim or default | Why it is unproven now | How to test it | Gate |
|---|---|---|---|---|
| V1 | "Audio never leaves your device" for the local-only build | No traffic was captured and no network-disabled run was made for any stack (09b section 9) | Network-disabled end-to-end run plus a traffic capture on every shipping build and every runtime upgrade | No claim before it passes |
| V2 | The timing run predicts real-time factor on phones | Phone speed evidence is 100 short utterances or one 7.7 s clip; no long-form phone RTF, battery or thermal data (08) | Compare the 30 s probe with a one-hour run on the three phone classes of 07c P9, with energy and thermal logging (P8) | Before "recommended for this device" is shown |
| V3 | Chunk-boundary reconciliation keeps accuracy | No benchmark of boundary quality; alignment drift is contested (WS06 C13) | Suite S6 (60, 120, 180 to 240 min) with WER per 10-minute window and join checks | Before long-form defaults |
| V4 | The word-to-speaker join is as accurate as an integrated service | The join is where labels drift; no benchmark isolates it (06b section 5) | Composite against integrated on suites S1, S2 and S5 with one fixed ASR, scored by cpWER and tcpWER | Before a composite pipeline is a default |
| V5 | Diarizer ordering (Nemotron 3, community-1, Precision-3) | No protocol-matched test with one fixed ASR (06b open question) | Same audio, same ASR, three diarizers | Before any pairing is labelled recommended |
| V6 | Phone loudspeaker capture is usable | The largest evidence gap: no study of a modern ASR on a phone loudspeaker re-recorded by a second device (10a A7) | Suite S3 and the capture procedure P3 | Before this capture mode is offered as supported |
| V7 | Endpointing defaults suit meetings | Vendor defaults are tuned for voice agents; no endpointing error is measured on multi-speaker audio (05) | Suite S5 with the streaming harness (P7) | Before live defaults |
| V8 | Cloud adapters behave as documented | Limits, token mechanisms and error codes were read from documentation only | Conformance run per route with the P7 and P8 harnesses, including 429 and plan-state cases | Per adapter, before release |
| V9 | Key storage behaves as proposed | Platform documents were read; no store was tested for backup exclusion, migration or background access | Platform tests on each OS: backup and restore, device migration, locked-device access, uninstall | Before BYOK ships |
| V10 | Capture, upload and polling survive in the background | Not researched beyond the capture rules in 10a | Background tests on iOS and Android | Before long unattended jobs are offered |
| V11 | The egress gate is complete | A design property, not a tested one | Static review for socket use outside the gate, plus the V1 capture | Before local-only mode |
| V12 | Consent and notice flows meet local law | Legal texts partly unread (California PC 632, India DPDP Rules text, UK ICO guidance); not legal advice | Counsel review per launch jurisdiction | Before launch in that jurisdiction |
| V13 | Registry contents are current | Prices, limits, lifecycles and licences change on vendor dates (09a A6) | Automated re-read of vendor pages and licence files before each registry release; licence drift check | Per registry release |

Sequencing of the integration work is in the roadmap (deliverable 20).

## Limitations and open questions

| ID | Item | Effect on this part | Status |
|---|---|---|---|
| Method | All approaches are proposed architecture. No module was built; no key store, runtime, adapter, traffic capture or device was tested | Every design rule is a constraint from published evidence, not a measured result | Stated |
| WS08 COM-F07 | Sortformer weight licence is contradictory across sources (the FluidAudio Core ML copy carries conflicting tags; v2 was CC-BY-4.0, v2.1 is the NVIDIA Open Model License) | The licence gate (B6.6 G6, B8.3) treats Sortformer v2.1 as unresolved and does not offer it by default | **Open** |
| WS08 COM-F17 | AMD FlexML runtime and `.rai` cache licences are Not Independently Verified; Linux support conflicts between AMD's docs and the upstream README | The AMD Ryzen AI path is not offered as a supported host | **Open** |
| WS08 COM-F18 | Qualcomm QAIRT runtime terms unverified; the Windows QNN execution-provider plugin "may collect usage data" (Not Independently Verified) | Qualcomm paths are listed with the open item (B8.2) | **Open** |
| WS07 C13 | CHiME-6 licence conflict | Models trained on CHiME-6 (for example Phonon-2, whose training audio includes CC-BY-SA CHiME-6, 04) keep an open licence flag in the registry | **Open** |
| WS06 C13 | Forced-alignment drift contested (vendor 52.9 ms against third party 990.1 ms at 300 s, 10a A6b) | Aligner segments are capped at 60 s; no drift figure is relied on | **Open**, unexplained |
| WS05 NUM-09 | The ETH 11.2% DER aggregation is unstated | That figure is not used here | **Open** |
| WS06 COM-F12, COM-F16 | California PC 632 text not retrieved (HTTP 403, then a bot challenge); Picovoice Cobra engine terms not retrieved | Consent defaults to all-party everywhere; Cobra is not eligible for local-only mode | **Open** |
| NVIDIA licence drift | Licence labelling for Nemotron records has drifted between pages (the NIM page footer names OpenMDW-1.1); MarbleNet's licence was last modified 2025-10-24 | The registry release process re-reads every licence and pins commits (V13) | **Open** |
| pyannote 4.x telemetry | On by default; not verified for the Moonshine Voice path | `PYANNOTE_METRICS_ENABLED=0` in the L2 switches; still part of V1 | **Open** |
| Mistral Voxtral 3 Public Preview | No zero retention, no training opt-out; preview data may be used for training | Fails strict cloud requirements; the authorisation prompt must show it | Stated |
| Alibaba hosted qwen3-asr | Purchases stop 2026-12-30; offline 2027-03-01 (Open Qwen3-ASR weights are separate) | Lifecycle watcher entry (B3.5) | Stated |
| ElevenLabs Scribe version ambiguity | Some rows do not state the version; the family label record is not a distinct model | Not selectable as a pinned version; adapters record the served version | **Open** |
| Reson8 price conflict | An Artificial Analysis figure conflicts with the vendor's published EUR 0.16 and 0.24 per hour (09a A7). Source: Artificial Analysis (artificialanalysis.ai); internal use only | The estimator uses the vendor price; AA never sets a price | **Open** |
| Lifecycle dates | OpenAI whisper-1 and gpt-4o transcribe family 2027-02-26; Mistral Transcribe 2 deprecated 2026-10-31, retires 2027-04-30; Gemini 2.5 Pro shut down 2026-12-01; Gemini 2.0 Flash shut down 2026-06-01; Gemini 3.6 Flash retires 2027-01-28; Soniox v5 removed 2026-12-15 (to v6); Rev fusion deprecated 2026-08-20 | Seeded in the lifecycle watcher (B3.5); none is offered for new work | Stated |
| WhisperX record (10a RR-01) | The catalogue shows `asr+diarization-service` with native diarization yes (a WS12 decision); WS06 records no (diarization comes from pyannote community-1) | Modelled as a recipe, which is correct under either reading | **Open** (coordinator decision) |
| Catalogue lifecycle | pyannote segmentation-3.0 is marked `deprecated` in the catalogue, while 06b scenario 5 (Android) uses it and B6.4 lists it as a VAD option | The registry would hide it for new work; 06b's scenario needs a replacement or a note | **Open** |
| Catalogue route counts | The counts used here (271 routes on 173 records; 55 records with two or more routes) are read from `data/model-catalog.json` as merged on 2026-12-14. The file still holds one router route, on the retired record `soniox/stt-rt-v4`, from a vendor removed by the 2026-12-14 scope decision. Without it the counts are 270 routes and 54 multi-route records | None for the design: retired records are never offered for new work. The counts should be refreshed if the coordinator re-merges the catalogue | **Open** (coordinator) |
| 08 internal figures | 08 gives two Whisper small figures for the TECNO POP 7 (6.39 on one 7.7 s clip in section 1; 7.66 with 8 of 100 utterances finished in the key findings) | B4.1 quotes both | **Open** (08 text) |
| Not re-verified | Vendor terms pages that could not be read from the research network (for example Mistral's legal terms, Groq's legal pages) rest on recorded evidence, so the BYOK and training rows for them are not re-verified | Authorisation prompts show these rows as `unknown` where the status is not established | Stated |
| Not researched | Background execution while the screen is off (capture, upload, polling); resumable-upload support per vendor; a server-side vault for the managed plane; Windows Credential Manager; Linux desktop key storage; browser persistence of keys; macOS-specific Keychain behaviour; an iOS network-denial mechanism; outbound firewall rules on Windows; at-rest encryption of recordings; whether inference can be split into a separate sandboxed helper on macOS | The design states the requirement and marks the mechanism as open | Open |
| Selection weights | No numeric weights are proposed for the device, language, audio, cost and latency adjustments | They must be calibrated with the benchmark protocol (07c) | Open |
| Boards as priors | The boards measure suitability under R1 weights and still contain vendor-run Tier C evidence even without AA | Recommendations carry their tier; the long-term prior is the product's own benchmark | Stated |
| Managed plane | Publisher-owned vendor accounts are listed as a plane but not designed; every cloud row is a counsel item and the competing-use and "internal business purposes" clauses are unsettled (W26) | Device plane with the user's key is the default | Open |
| Open table decisions | Unfinished price conventions (Gradium, iFLYTEK), Gemini restricted-access and promotional prices, AssemblyAI and Naver surcharges, the BYOK and commercial-licence splits (W19 to W22, W25 to W27) | The estimator marks rows that depend on them; effect on scores is small (`data/scoring/tables/decisions-applied.md`) | Open |
| Spec review stage | The two-stage review of the written report (spec §17) has not been run | Stated in the verification report (12) | Open |

## Sources used

Source ids are from `data/source-registry.csv`; the full bibliography with URLs is `13-bibliography.md`. Tier in brackets.

**Re-opened on 2026-12-14 for this part** (read directly; none is in the registry yet):

| Page | What was read |
|---|---|
| https://developer.android.com/privacy-and-security/keystore [C] | Key material is non-exportable and never enters the application process; it can be bound to secure hardware (TEE, StrongBox); StrongBox is "not necessary" for most apps; documented use is cryptographic keys |
| https://developer.apple.com/documentation/security/restricting-keychain-item-accessibility [C] (read through https://developer.apple.com/tutorials/data/documentation/security/restricting-keychain-item-accessibility.json, because the rendered page returned only its title) | `ThisDeviceOnly` behaviour on backup restore; the iCloud sentence naming `kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly`; four accessibility levels |
| https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.security.network.client [C] (read through the corresponding `.../tutorials/data/...json` endpoint) | Entitlement text and macOS 10.7 availability |
| https://developer.android.com/reference/android/Manifest.permission [C] | `INTERNET`: "Allows applications to open network sockets"; normal permission |
| https://learn.microsoft.com/en-us/windows/win32/api/dpapi/nf-dpapi-cryptprotectdata [C] | Who can decrypt; `CRYPTPROTECT_LOCAL_MACHINE`; roaming profiles; deprecation of the prompt-structure flow (April 2027) |
| https://learn.microsoft.com/en-us/windows/apps/package-and-deploy/app-capability-declarations [C] | `internetClient` applies to AppContainer apps only; full-trust packaged apps are not restricted by omitting it |

The Apple Keychain Services overview page (https://developer.apple.com/documentation/security/keychain-services) returned only its title and is not relied on.

**Evidence carried from the wave-1 sections** (grouped; ids as cited there):

| Group | Source ids |
|---|---|
| Capture, platforms, consent | S-WS06-200 to 255, 259 to 271, 382 to 393 [C]; S-WS06-051 Google Cloud best practices [C]; S-WS06-264 Google Meet artifacts [C] |
| Acoustics, preprocessing, VAD, alignment, long-form | S-WS06-001 to 008, 011, 014 to 025, 034, 037, 041 to 048, 300 to 371 [B, C]; S-WS06-003 CHiME-7/8 review [B]; S-WS06-004 NOTSOFAR-1 summary [B] |
| Streaming | 05 sections 1 to 4: S-WS03-009 Artificial Analysis streaming [B, internal use]; S-WS03-026 Coval [A]; S-WS03-027 Pipecat [B]; S-WS03-012 Picovoice [C]; S-WS05-028 AssemblyAI real-time benchmark [C, competitor-run] |
| Diarization and pairing | S-WS05-016, S-WS05-021, S-WS05-024, S-WS05-028, S-WS05-031, S-WS05-032 [B, C]; S-WS13TABT09-001 NVIDIA pairing guide [C]; S-WS12CONFA-014, -015 [C] |
| Devices and runtimes | S-WS08-046, -047, -057, -064, -070, -072, -073, -076, -077, -083, -085 [C]; S-WS02-070, -094, -096, -097, -098 [C] |
| Pricing, BYOK, lifecycle | `data/scoring/tables/price-cloud-batch.d/`, `price-cloud-stream.d/`, `integration-cloud.d/` [C]; S-WS11CLOUD2A-001, S-WS11CLOUD2B-001, -004, -007, S-WS11CLOUD4-035, S-WS11CLOUD5A-001, S-WS11CLOUD5B-017, S-WS11CLOUD8-022, S-WS12CONFA-016, -023, S-WS01A-004, S-WS01B-031, -158, -159 [C] |
| Licences, privacy, security | S-WS09-009 to 011, 013 to 015, 017 to 022, 308, 322, 400 to 405, 414 to 417, 420, 421, 424 to 429 [B, C]; S-WS13TABT26-014 Moondream Kestrel [C] |
| AA data terms | S-WS03-040 Data Platform Terms, S-WS03-041 Terms of Use [C] |

**Data files:** `data/model-catalog.json` (counts), `data/scoring/results-noaa.json` (board names and ranked counts), `data/scoring/wiring-decisions.md` (W1, W5, W14, W16, W19 to W28), `data/merge-report.md`, `data/reconcile/identity-and-conflicts-summary.md` section 5, `data/partials/WS09-licenses.csv`.

**Upstream sections:** 05-streaming-asr, 06a-diarization, 06b-combinations, 08-device-compatibility, 09a-pricing-byok-tco, 09b-licensing-security-privacy, 10a-meeting-audio, 07c-benchmark-protocol.
