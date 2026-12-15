# 10 — Real-World Meeting Audio, Recommended Architecture and Model-Selection Experience

> Assembled from section files by `scripts/assemble_docs.py`; each part was written by a separate synthesis agent and reviewed in the verification stages (see [12-verification-report.md](12-verification-report.md)).

**Parts:** Part A: Real-world meeting audio considerations (deliverable 16) · Part B: Proposed application architecture (deliverable 17) · Part C — Model selection experience recommendations (deliverable 18)


## Part A: Real-world meeting audio considerations (deliverable 16)

**Date:** 2026-12-14 · **Basis:** WS06 report and its WS10 audit corrections (2026-12-13), plus one re-check of the Qwen3-ForcedAligner model card on 2026-12-14 (RR-02, section A6b). **Status:** published evidence only. This programme did not run a benchmark, test a device, install a tool or audit a security property. Legal content is not legal advice.

### Key findings

1. **Clean-speech benchmarks do not reliably predict meeting performance.** Whisper large-v2 and `facebook/wav2vec2-large-960h` both score 2.7 WER on LibriSpeech test-clean (greedy), yet the Whisper paper reports about 2x more errors for the wav2vec2 model on CHiME-6, AMI SDM1 and CallHome [S-WS06-005]. Speech Robust Bench shows a rank inversion: Whisper large-v2 has the worst clean WER of the three models compared but the best average robustness [S-WS06-001].
2. **Distance is the largest measured error source.** Whisper large-v2 goes from 16.9 WER on AMI close-talk (IHM) to 36.4 on a single distant microphone (SDM1) for the same meetings [S-WS06-005]. Treat far-field as the default meeting condition and do not rank meeting models on close-talk data.
3. **Raw audio is the right default for a strong ASR model.** Generic single-channel denoising worsened semantic WER in 40 of 40 configurations in an EkaCare-authored study (Tier B, vendor-authored caveat) [S-WS06-002]. Google Cloud advises that noise reduction "typically reduces recognition accuracy" and that AGC be disabled [S-WS06-051]. Enhancement helps weak or small models and multichannel or reference-based processing.
4. **Echo cancellation and multichannel processing help, when they have the right inputs.** Neural AEC with a playback reference cut WER from 58.0 to 12.0 at SER 0 dB, the source's echo condition [S-WS06-034]. Multichannel front-ends cut WER from 60.7 to 19.1 on speech re-recorded and mixed with 0 dB pink noise [S-WS06-034]. Voice isolation that removes a co-located second voice is not a meeting-safe default; the only evidence for it is vendor-run [S-WS06-364].
5. **Platform rules decide which capture paths exist.** Third-party apps cannot capture same-device cellular or VoIP call audio on iOS or Android. macOS (Core Audio process taps from 14.2, or ScreenCaptureKit) and Windows (WASAPI loopback, or per-process loopback from build 20348) allow a separate system-audio track. Browser system-audio capture is Chromium-only [S-WS06-200 to 255].
6. **Consent is a product decision, not a platform default.** Platform notices differ (Apple's Phone app notifies both parties; Apple Local Capture documents no notice; Teams compliance recording is for certified partners and gives no participant consent). The proposed default is an all-party consent step everywhere [S-WS06-216, 217, 261, 268].
7. **Long recordings need VAD-gated chunking.** Whisper-family decoders hallucinate on silence (61.9% of 42 room-tone clips in one study) [S-WS06-011]. Short-form rank is a weak guide to long-form rank, and alignment drift on 300 s audio is contested between the vendor (52.9 ms) and a third party (990.1 ms) [S-WS06-328, 048].
8. **The benchmark evidence is thin where the product is most exposed.** No study found measures a modern ASR model on a phone loudspeaker re-recorded by a second device, codec bitrate curves, or an independent VAD benchmark. Of 166 WS06 benchmark rows, 6 distinct ids reach the scored robustness criteria, and none reaches the far-field or long-form criteria [data/scoring/derived].

### Scope and evidence base

- **Inputs:** `workstreams/WS06-real-world-audio-platforms.md` with its audit corrections in `workstreams/WS10-audit/WS06.md`. The data are 166 benchmark rows (112 Tier B, 54 Tier C), 245 sources and 34 tool records (`data/partials/WS06-*`).
- **Platform and legal sources** were read from official pages on 2026-12-12 and 2026-12-13. Discovery used the arXiv API and direct official URLs, because the search tool was unavailable to WS06.
- **Scoring check:** `data/scoring/derived/*.csv` was searched for WS06 ids to establish which WS06 rows reach ranked criteria (section A7).

---

## A1. Capture paths

| # | Capture path | What is captured | How it is captured (documented route) | Platforms with a documented route | WS06 evidence | Notes for the product |
|---|---|---|---|---|---|---|
| P1 | Desktop microphone (own voice and the room) | Local speakers, room acoustics | Mic capture with processing off or on | macOS (TCC mic), Windows (privacy toggle), Web (`getUserMedia` with `echoCancellation`, `noiseSuppression`, `autoGainControl` set explicitly) | Far-field evidence (A4) | Read back settings with `getSettings()`: browser defaults are UA-defined [S-WS06-251, 252] |
| P2 | Desktop system audio (remote participants) | Meeting app output | macOS Core Audio process tap (14.2+) or ScreenCaptureKit; Windows WASAPI loopback or process loopback (build 20348+); Web `getDisplayMedia` with audio | macOS, Windows, Web (Chromium only) | Process-level capture is not benchmarked | Keep as a separate track from P1 [S-WS06-201, 224, 227, 247, 248] |
| P3 | Mobile microphone (in-person meeting) | Room audio | iOS: `AVAudioSession` record category with a background audio mode. Android: `RECORD_AUDIO` with a microphone foreground service started from the foreground | iOS, Android | A4 applies | iOS interrupts on calls; Android silences non-call apps during a call [S-WS06-205, 206, 237] |
| P4 | Speakerphone or room with a second device | Loudspeaker audio re-recorded in a room | External acoustic recording (mode a) | All | Partial: LibriCSS replay and Google re-recording only | **Largest evidence gap** (A7). The highest-priority item for the protocol in §3.6 |
| P5 | Conferencing app (Zoom, Teams, Google Meet) | Meeting audio, per participant or merged | Platform API only: Zoom RTMS; Teams Graph transcripts or Teams compliance recording (certified partners); Google Meet REST artifacts after the meeting | Any (API) | None of the platform APIs was benchmarked | Google Meet's Media API is discontinued and its endpoints shut down 2027-01-15, so do not build on it [S-WS06-264] |
| P6 | Telephony bridge | Two-party or conference call | Twilio recording: per-party channels for two-party calls; for conferences, one channel for the first recorded participant and one mixed channel for everyone else | Server-side | Not benchmarked | Conferences do not give per-participant channels [S-WS06-265] |
| P7 | Same-device cellular call | Call audio on the phone | iOS: no third-party API; Apple's Phone app recording (both parties notified; not in the EU and about 18 other countries). Android: no third-party access; OEM or Google Phone recording with disclosure | Apple and Google only | Not applicable to third-party apps | **Not a documented capture path for third-party apps** [S-WS06-213, 214, 216, 234, 235, 242] |
| P8 | iOS Local Capture file (imported) | Video-call audio and video recorded to Files | Control Center Local Capture, exported and imported by the user | iOS | Not benchmarked | Apple documents **no notice to other participants**, so imported files need the app's own all-party consent step [S-WS06-217] |
| P9 | Generic file import | Any recorded file | User upload | All | Format guidance only | Google Cloud: lossy codecs "may reduce accuracy"; if lossy, prefer AMR-WB then OGG Opus; send each channel separately [S-WS06-051] |

### A1a. Capture-mode matrix by platform

Modes: (a) external acoustic recording of a room or speakerphone; (b) same-device call recording; (c) telephony or meeting API.

| Platform | (a) External acoustic | (b) Same-device call | (c) Telephony or meeting API |
|---|---|---|---|
| iOS | Allowed (microphone permission and audio background mode). Calls interrupt. A user-selected Voice Isolation mode may suppress the loudspeaker voice, so read the mode and warn | **Not possible for third-party apps**. Only Apple's Phone-app recording, saved to Notes | Twilio dual-channel (two-party calls); Zoom RTMS; Teams post-meeting transcripts via Graph |
| Android | Allowed (`RECORD_AUDIO` and a microphone foreground service started from the foreground). Silenced if a call or VoIP session is active | **Not possible**: call-audio sources are system-only, playback capture excludes voice communication, and Play bans accessibility workarounds | As iOS |
| macOS | Allowed (TCC microphone) | **Possible for VoIP and meeting apps**: Core Audio process tap of the meeting app (14.2+, system-audio permission), or ScreenCaptureKit, plus the microphone as a separate track | As iOS |
| Windows | Allowed (privacy toggle) | **Possible**: WASAPI loopback (system mix) or process loopback (build 20348+), plus the microphone. No OS consent prompt, so in-app consent is essential | As iOS |
| Web (Chromium) | Allowed (`getUserMedia` with processing off) | **Chromium only**: tab audio on all desktop OS, system audio on Windows and ChromeOS, and macOS 14.2+ in recent Chrome (Tier C source gate; Tier D test). Prompted every time | Not applicable |
| Server-side | Not applicable | Not applicable | Twilio, Zoom RTMS, Teams and Meet as in P5 and P6 |

Sources: [S-WS06-200 to 255, 259 to 266, 382 to 389]. The matrix summarises WS06 §3.3.6.

```mermaid
flowchart TD
  A[Meeting audio source] --> B{Same device plays the far end?}
  B -- No --> C[Microphone capture: room or speakerphone]
  B -- Yes --> D{Platform route to meeting audio?}
  D -- macOS 14.2 or later, or Windows --> E[Separate system-audio track plus microphone track]
  D -- Chromium browser --> F[getDisplayMedia audio, prompted each time]
  D -- iOS or Android --> G[Platform API or native OS recording with notice]
  C --> H[Raw-first archive: lossless or high bitrate]
  E --> H
  F --> H
  G --> H
  H --> I[Consent step and visible recording indicator]
```

## A2. Platform capture rules and restrictions

Documented as of December 2026. Apple's guides are for iOS 27 and macOS 27; Android 17 (API 37) is documented.

### A2a. Apple (iOS, iPadOS, macOS)

| Topic | Rule (official) | Source |
|---|---|---|
| Microphone permission | `NSMicrophoneUsageDescription` is required, or the app exits. Without permission the app "captures only silence (zeroed out audio samples)" | [S-WS06-200, 202] |
| Background recording | Record and play-and-record categories need the audio background mode | [S-WS06-203 to 206] |
| Interruptions | Phone calls, alarms and non-mixable sessions interrupt recording. `setPrefersNoInterruptionsFromSystemAlerts` (iOS 14.5+) limits interruption from banner-style calls | [S-WS06-212, 219] |
| Processing modes | `.measurement` minimises system processing (best for ASR fidelity). `.voiceChat` alone adds no AEC or AGC. `setVoiceProcessingEnabled` gives Apple AEC and AGC. `setPrefersEchoCancelledInput` is iOS 18.2+ on certain iPhones | [S-WS06-207 to 210] |
| Microphone modes | Voice Isolation, Wide Spectrum and Standard are chosen by the user; `preferredMicrophoneMode` is read-only to apps | [S-WS06-211, 217] |
| iOS 26 to 27 additions | `bluetoothHighQualityRecording` (iOS 26, not in the EU); `farFieldInput` (iOS 26.2, Bluetooth); ScreenCaptureKit on iOS 27 with `capturesAudio`. Whether iOS 27 ScreenCaptureKit audio includes other apps' or call audio is **not documented** | [S-WS06-218, 221, 223 to 226] |
| Cellular call audio | No public API to capture cellular call audio. CallKit is for an app's own VoIP calls; `CXCallObserver` exposes call state only. This absence is from the API documentation, not an explicit Apple statement | [S-WS06-213, 214] |
| Native call recording | Phone app: "Both call participants hear an audio notice that the call is being recorded". Not available in the EU and about 18 other countries | [S-WS06-216] |
| Local Capture | Records video calls to Files with no documented notice to other participants | [S-WS06-217] |
| App Review | Guideline 2.5.14 requires explicit user consent and a clear visual or audible recording indicator. Whether recording-only background audio is accepted under 2.5.4 is **Not Verified** | [S-WS06-222] |
| macOS screen capture | Screen Recording permission for ScreenCaptureKit; system-audio permission for process taps ("Screen & System Audio Recording" pane). MDM can deny access and, from macOS 15.1, bypass the screen-capture alert (`forceBypassScreenCaptureAlert`). The alert's re-prompt cadence is **not documented** by Apple (community reports only) | [S-WS06-223 to 230, 390, 391] |
| macOS voice processing | Ducks other audio by default (configurable from macOS 14). Avoid for pure capture | [S-WS06-231] |

### A2b. Android

| Topic | Rule (official) | Source |
|---|---|---|
| Permission | `RECORD_AUDIO` is a runtime permission. Apps without a foreground UI or foreground service receive silence (Android 9 and later) | [S-WS06-234, 237] |
| Microphone foreground service | Android 14 and later: `foregroundServiceType="microphone"` and `FOREGROUND_SERVICE_MICROPHONE`. Cannot be started from the background or from `BOOT_COMPLETED` (listed exemptions) | [S-WS06-232, 233] |
| Android 15 to 17 | Android 15 (target API 35+): `dataSync` and `mediaProcessing` foreground services are capped at 6 h per 24 h. No documented cap for microphone services. Android 16: JobScheduler quotas also apply. Android 17: background audio hardening | [S-WS06-238 to 241] |
| Concurrent capture | Ordinary apps do not capture at the same time. During `MODE_IN_CALL` or `MODE_IN_COMMUNICATION` (includes VoIP meeting apps) "The call always receives audio". Detect silencing with `AudioRecordingCallback` and `isClientSilenced()` | [S-WS06-237] |
| Call audio sources | `VOICE_CALL`, `VOICE_UPLINK`, `VOICE_DOWNLINK` and `REMOTE_SUBMIX` need `CAPTURE_AUDIO_OUTPUT`, which is "not available to third-party applications" | [S-WS06-234, 235] |
| Playback capture | `AudioPlaybackCapture` (Android 10+) needs a MediaProjection consent prompt. It captures only media, game and unknown usage, and apps can opt out. Voice-communication audio is not capturable | [S-WS06-236] |
| Microphone sources | `VOICE_COMMUNICATION` (AEC and AGC), `VOICE_RECOGNITION`, `UNPROCESSED` (raw where supported). The highest-priority app's processing wins | [S-WS06-235, 237] |
| Indicators | Status-bar microphone indicator (Android 12+) | [S-WS06-245] |
| Play policy | The Accessibility API "cannot be requested for… remote call audio recording" | [S-WS06-243, 244] |

### A2c. Windows

| Topic | Rule (official) | Source |
|---|---|---|
| Microphone privacy | Per-app toggles for packaged apps, plus one switch for desktop apps ("Desktop apps cannot be individually toggled") | [S-WS06-249] |
| System audio | WASAPI loopback on a render endpoint (shared mode). DRM-protected content is blocked by trusted drivers. **No OS consent prompt is described**, so the app's own consent UI is the only gate (inference) | [S-WS06-247] |
| Per-process audio | Process loopback includes or excludes a process tree (Windows 10 build 20348+) | [S-WS06-248] |
| Processing | RAW mode has no AEC, AGC or NS where the driver supports it. A Deep Noise Suppression effect type exists from 24H2. The Voice Clarity page returned 404 and is **Not Verified** | [S-WS06-250] |

### A2d. Web browsers (Chromium focus)

| Topic | Rule (official) | Source |
|---|---|---|
| Processing constraints | `echoCancellation` (boolean, or "all" or "remote-only" where supported), `autoGainControl`, `noiseSuppression`. The spec and MDN give **no defaults**, so set all three to false for room capture and read back with `getSettings()`. `voiceIsolation` is not documented on MDN | [S-WS06-251 to 253, 052] |
| `getDisplayMedia` audio | Needs user activation and prompts every time. Audio capture is Chromium-only. Windows and ChromeOS: system audio on screen share. macOS 14.2+: system audio in Chrome about version 141+ (Chromium source gate, Tier C; independent test, Tier D). Linux: tab audio only by default. Firefox and Safari list no audio capture. Not available in Chrome on Android | [S-WS06-254, 255, 382 to 384] |
| Background tabs | Chrome intensive throttling (hidden over 5 min, silent for 30 s or more, no WebRTC, chain count 5 or more) runs chained timers once a minute. Pages that played audio in the last 30 s, or use WebRTC, are exempt. Drive uploads from `MediaRecorder` or AudioWorklet events, not timers | [S-WS06-256] |
| Safari and iOS | "WebKit only allows one tab to capture video or audio at a time". Background behaviour on iOS Safari is **Not Verified**; prefer a native app for long iPhone recordings | [S-WS06-258] |
| Permissions Policy | `microphone` defaults to `self`; iframes need `allow="microphone"`; secure context required | [S-WS06-257] |

### A2e. Conferencing and telephony platforms (server-side capture)

| Platform | Route | Rule (official) | Source |
|---|---|---|---|
| Zoom | RTMS | Per-participant and merged audio, no bot. Credit-metered (Developer Pack credits). The per-minute rate is not on a Zoom page; a forum post gives 0.01 to 0.02 credits per minute (Tier D). In-meeting disclosure and per-app indicators; participant-started streams need host approval | [S-WS06-259, 260, 388, 389] |
| Microsoft Teams | Graph transcripts | `callTranscript` (`OnlineMeetingTranscript.Read.All`), with tenant admin consent and an application access policy. Post-meeting only | [S-WS06-386] |
| Microsoft Teams | Policy-based (compliance) recording | Supported only for compliance use by certified partners; needs eligible licences and Azure Windows bots. Gives notification but **no participant consent**. The compliance page states that any other use "isn't supported" | [S-WS06-261, 262, 263, 385] |
| Google Meet | REST artifacts | Recording and transcript artifacts saved to the organiser's Drive. Must be configured before the meeting ends. Transcript entries are deleted after 30 days. No live audio | [S-WS06-264, 398] |
| Twilio | Recordings | Two-party calls: one channel per party. Conferences: first recorded participant plus one mixed channel for the rest. Metadata kept 40 days after deletion. Consent duties sit with the customer | [S-WS06-265] |

**Where the platform route stops:** iOS and Android third-party apps have no documented route to same-device call audio. Use P1 to P6 and P8 instead, and show the user which route is in use.


## A3. Consent and notification requirements (not legal advice)

### A3a. Statutes and regulations

| Jurisdiction or source | Rule (as read from the primary text where available) | Status | Source |
|---|---|---|---|
| US federal (18 U.S.C. 2511(2)(d)) | One-party consent: a party, or someone acting with one party's prior consent, may record, unless the purpose is criminal or tortious | Primary text read | [S-WS06-266] |
| US states (RCFP guide) | About 11 states are mainly all-party: CA, DE, FL, IL, MD, MA, MI (at least for third-party recorders), MT, NH, PA and WA. Some states split by setting (in person or by phone). For interstate calls, assume the stricter law applies | Secondary guide | [S-WS06-267] |
| Washington (RCW 9.73.030) | All-party consent. Consent can be given by an announcement "in any reasonably effective manner". The proviso: "if the conversation is to be recorded that said announcement shall also be recorded" | Primary text read | [S-WS06-268] |
| California (PC 632) | Treated as all-party on the RCFP basis. **Primary text not retrieved**: leginfo returned HTTP 403 and a Cloudflare challenge on 2026-12-13 | **Open (COM-F12)**, Not Independently Verified | [S-WS06-267] |
| 47 CFR 64.501 | Applies to telephone common carriers recording their own interstate or foreign calls. Requires all-party consent, a recorded notice, or a tone device. Not a general rule for meeting apps; a useful pattern for audible notice | Primary text read (govinfo) | [S-WS06-392] |
| India DPDP Act 2023 and Rules 2025 | Rules notified 2025-11-14, with an 18-month phase-in. Separate consent notice; breach notice; rights requests answered within 90 days; India-based Consent Managers; penalties up to ₹250 crore | **Government summary only** (PIB backgrounder). Rules text not read | [S-WS06-393] |
| EU GDPR | Art. 6(1) lawful basis and Art. 13 notice at collection. Speaker identification or voiceprints that "uniquely identify" a person are Art. 9 biometric data and need an Art. 9(2) condition, typically explicit consent. Anonymous per-file diarization labels are arguably not identification (Recital 51); counsel must confirm. A DPIA (Art. 35) is likely for systematic recording | Primary text | [S-WS06-269] |
| EU ePrivacy Directive, Art. 5(1) | Member States must prohibit listening, tapping, storage or other interception of communications by persons other than users, without the users' consent, except where legally authorised. Whether a participant's own recording is caught depends on national transposition. GDPR applies regardless | Primary text | [S-WS06-270] |
| UK ICO | Biometric recognition guidance is "under review" after the Data (Use and Access) Act. The body was not retrievable | **Not retrieved** | [S-WS06-271] |

### A3b. Platform notices and consent state

| Surface | Notice to participants | Participant consent | Source |
|---|---|---|---|
| Apple Phone app recording | Both parties hear an audio notice | Not described beyond notice | [S-WS06-216] |
| Apple Local Capture (iOS) | None documented | None documented: the app must add its own step | [S-WS06-217] |
| Apple App Review 2.5.14 | Clear visual or audible indicator while recording | Explicit user consent required | [S-WS06-222] |
| Google Phone app | Both parties hear a disclosure; "Many jurisdictions require consent by all parties" | Not described | [S-WS06-242] |
| Google Play | Accessibility API may not be used for remote call audio recording | Not applicable | [S-WS06-243, 244] |
| Zoom RTMS | In-meeting disclosure, app names in tiles, host approval for participant-started streams | Legal consent remains the customer's duty | [S-WS06-388] |
| Teams compliance recording | Notification enforced | **No participant consent** (compliance use only) | [S-WS06-261, 385] |
| Teams convenience recording | Notification | Participant consent offered for convenience recording only | [S-WS06-261] |
| Twilio | None built in | Consent duty sits with the customer | [S-WS06-265] |
| macOS screen-capture alert | Alert on 15.1+; MDM can bypass it | Cadence **not documented** by Apple | [S-WS06-390, 391] |

### A3c. Proposed consent workflow (proposed, not legal advice)

1. **Use documented capture paths only.** Never use accessibility services, root or jailbreak, private APIs or undocumented loopback to obtain call audio. For cellular calls, offer (i) native OS recording with user-initiated import, (ii) speakerphone with a second device, or (iii) a telephony or meeting API.
2. **Show a pre-recording consent step** that defaults to all-party consent everywhere. Offer a short spoken announcement that is itself recorded, and require the user to attest that participants were informed.
3. **Show a persistent in-app recording indicator** in addition to the OS indicators (App Review 2.5.14).
4. **Keep speaker identity separate from diarization.** Diarization is anonymous by default. Voiceprint enrolment or cross-meeting identification needs its own explicit opt-in, an EU DPIA and biometric handling.
5. **Prefer platform APIs with platform-native notices** (RTMS, Graph transcripts). Use Teams compliance recording only for enterprise compliance customers.
6. **Store consent evidence** (time, method, jurisdiction assumption) with each recording, support deletion requests, and offer a local-only mode.

## A4. Acoustic conditions and their measured effect on ASR

Tier C rows are vendor-reported. The conditions and the benchmark ids are those in `data/partials/WS06-benchmarks.csv`.

| Condition | Strongest evidence (benchmark ids) | Measured magnitude (conditions in brackets) | Tier | Product implication |
|---|---|---|---|---|
| Far-field / conference room | Whisper large-v2, same meetings (B-WS06-031 to 034) | AMI IHM 16.9 → SDM1 36.4 WER (close-talk headset vs single distant mic, greedy). About 2x | B | Far-field is the dominant error source. Prefer close mics, per-participant streams or arrays. Do not rank on close-talk data |
| Loudspeaker playback in a room (phone or speakerphone) | LibriCSS replay (B-WS06-071, 072) | 4.9 anechoic → 11.8 replayed in a meeting room (no overlap, 2020 hybrid ASR): about 2.4x. Google Rerecorded v2 "Reverb" (B-WS06-106): 6.4 WER on played-and-re-recorded speech, vs 7.2 on simulated reverb (frozen 2022 RNN-T) | B | Replay plus room alone hurt the 2020 model but barely moved Google's large RNN-T. **No study measures a modern ASR on a phone loudspeaker recorded by a second device** (gap; see A7) |
| Telephone band and µ-law (G.711-like) | Parakeet-TDT-0.6B-v2 card (B-WS06-092): average 6.05 → 6.32 (+4.5% relative, greedy, no LM); AMI 11.16 → 11.98 under µ-law. Whisper large-v2 CallHome 17.6 and Switchboard 13.8 (B-WS06-036, 038). SRB audio processing: Whisper base NWERD 88.8 vs large-v2 12.7 (B-WS06-013, 014) | Small penalty for large modern models; large penalty for small models | C (Parakeet), B (SRB, Whisper) | Small on-device models are the most fragile on band-limited phone audio. Test before offering tiny or base models for phone capture |
| Codec compression (Opus, AMR, MP3) | Google Cloud guidance (S-WS06-051). Drude et al.: Opus multichannel coding gives a 37.5% bitrate reduction or 5.1% relative WER reduction at fixed bitrate (S-WS06-025) | No independent study found of WER against bitrate for MP3, Opus, AMR-NB or AMR-WB on current ASR models | C / B | Store lossless or high-bitrate audio. Avoid transcoding chains. If lossy, Opus at or above 32 kbps is a **proposed** floor, unmeasured |
| Environmental and traffic noise | Parakeet v2 with MUSAN, vendor card (B-WS06-088 to 091): average 6.05 → 11.88 at 0 dB; AMI 11.16 → 25.43. SRB environmental noise NWERD: Parakeet-RNNT 4.2, Canary 4.4, Whisper large-v2 3.1 (B-WS06-002, 006, 010) | Large modern models tolerate stationary noise; meeting audio loses far more absolute accuracy at the same SNR | B / C | Do not add a denoiser to fix noise for strong models (A5) |
| Background conversations and babble | NOTSOFAR-1: "Transient noise and laughter have the most significant impact" (S-WS06-004). Google re-recorded babble: 61.3 → 31.9 and 28.5 with multichannel front-ends (S-WS06-034). Krisp (vendor): 23.2 → 6.2 pooled WER on 265 own recordings with 11 STT configurations; 31.8 → 6.3 where colleagues share the room (B-WS06-358, 359) | Setting-dependent | B / C | In meetings, background voices are often participants. Voice-isolation features that remove them delete legitimate speech (A5) |
| Reverberation and echo | SRB spatial NWERD: Whisper large-v2 4.5; Parakeet-RNNT-1.1B 11.8; Canary-1B 15.3, "particularly sensitive to echo, real RIR" (B-WS06-003, 007, 011). Own-playback echo: frozen RNN-T at SER 0 dB, 58.0 WER with no AEC and 12.0 with neural AEC (B-WS06-098, 099) | Architecture-dependent; echo from own playback is severe without AEC | B | Use AEC only when the same device plays far-end audio. Benchmark reverberant rooms per model |
| Low-quality or mismatched microphones | CHiME-8 (S-WS06-003): Mixer 6 has a channel-quality gap of about 10 dB between devices; "Systems optimized for CHiME-6 often performed worse on Mixer 6 and vice versa" | Qualitative plus channel spread | B | No model-level consumer-microphone study found (gap). Detect clipping and low SNR at capture and warn the user |
| Different speaker volumes and distances | LibriCSS covers 33 to 409 cm loudspeaker distance (aggregate only). Google: "Do not use automatic gain control (AGC)" (S-WS06-051). WebRTC VAD misses 64% of speech on FLEURS-VAD-102 (vendor run, B-WS06-319) | Unquantified for ASR | C / B | Quiet or distant speakers are lost mainly to VAD gating and over-suppression. Use neural VAD with conservative thresholds and keep the raw audio |
| Overlapping speakers | LibriCSS replayed utterance-wise, no separation: 11.8 (0% overlap) → 18.8 / 27.2 / 35.6 / 43.3 (10, 20, 30, 40%). 7-channel MVDR at 40%: 21.7 (B-WS06-075, 077). CHiME-9 MCoRec dev: best WER about 32 to 34% with over 90% overlap (B-WS06-101, 102) | About 3.7x from 0% to 40% overlap for a single stream | B | Overlap needs multichannel input or separation, plus target-speaker ASR. Report cpWER or tcpWER, not WER |
| Interruptions and rapid turns | CHiME-7/8: tcpWER vs JER Pearson 0.93 (Spearman 0.89) for the top system per team, over CHiME-6, DiPCo and Mixer 6 (B-WS06-058). NOTSOFAR: "lower DER does not necessarily translate to lower tcpWER" (S-WS06-004) | Diarization quality is tightly coupled to speaker-attributed WER | B | Evaluate ASR and diarization together. No study isolates backchannel deletions (gap) |
| Poor connectivity (streaming packet loss) | Whisper large-v2, FLEURS-fr, frame zeroing: 7.2 (0%) → 8.5 (10%) → 10.3 (20%) → 16.0 (30%) → 48.3 (50%). Whisper base 24.7 → 48.6 at 20%. Interspeech 2022 PLC blind set: large-v2 15.4 with zero-fill vs 16.2 with tPLCnet concealment (B-WS06-041 to 051) | Large model: +18% relative at 10% loss, +43% at 20%. Small model doubles at 20% | B | Make the local recording authoritative. Treat streaming as a live preview and re-transcribe from the lossless copy. Do not put packet-loss concealment before a strong ASR |
| Technical jargon | PROFASR-Bench: "lightweight textual context produces little to no change in average WER, even with oracle prompts" (S-WS06-037). German medical benchmark, 29 models (S-WS06-046): terminology errors much higher for most models than WER suggests | Prompting is not a reliable fix for open models | B | Track term recall and precision separately from WER. Verify vendor keyword features independently |
| Mixed language and accents | SRB Spanish: Canary-1B clean WER 3.2, but accented-Spanish NWERD 699.9 (B-WS06-016). CAFE code-switching (Algerian, French, English): best reported Whisper-based pipeline WER 53.8% (B-WS06-105). Multilingual detail is in WS07 | Clean-language WER can hide accent and code-switch failure | B | Rank multilingual models on accented and code-switched sets only |
| Long silences (hallucination) | Room-tone clips (n = 42): words emitted for 61.9% of clips with whisper-large-v3 (B-WS06-060). Non-speech set: 86.88% hallucination rate on another model set (B-WS06-061). Careless Whisper: about 1% of API transcripts had hallucinated phrases, 38% of them harmful (B-WS06-062). AssemblyAI's research model gave blank output for about 90% of non-speech clips, where Whisper large-v3 and Canary-1B almost always emitted text (B-WS06-070) | Very high on non-speech for Whisper-family decoders | B / C | Always gate autoregressive and audio-LLM models with VAD. Flag text emitted in non-speech regions |
| Multi-hour recordings | See A6 | See A6 | B / C | See A6 |

## A5. Preprocessing: when it helps and when it hurts

### A5a. Tool inventory (selected; all 34 records in `data/partials/WS06-models.json`)

| Category | Tool (model_id) | Version as recorded | Licence (code / weights) | Commercial use | Notes |
|---|---|---|---|---|---|
| VAD | `snakers4/silero-vad` | 6.3 (2026-11-23) | MIT / MIT | Yes | Badge alt text still says CC BY-NC; the LICENSE file says MIT. Under 1 ms per 30 ms chunk on one CPU thread (vendor) |
| VAD | `fireredteam/fireredvad` | 0.0.2 | Apache-2.0 | Yes | Vendor FLEURS-VAD-102: F1 97.57, false alarms 2.69% |
| VAD | `nvidia/frame_vad_multilingual_marblenet_v2.0` | 2.0 (HF 2025-05) | Apache-2.0 / NVIDIA Open Model License | Yes, with OML conditions | Ship the licence and notice. Rights end on guardrail bypass or IP litigation |
| VAD | `webrtc/webrtc-vad` (py-webrtcvad) | 2.0.10 (2017-01-07) | MIT and BSD-3-Clause | Yes | Wrapper unmaintained. Last in every vendor comparison |
| VAD | `ten-framework/ten-vad` | 1.0 | Apache-2.0 **with additional conditions** | **Restricted** | Not for deployments competing with Agora; own-benefit and direct end users only |
| VAD | `picovoice/cobra` | 3.0 (2025-12-15) | SDK Apache-2.0; engine proprietary (AccessKey) | Restricted | **Open (COM-F16)**: see A7. The general terms are readable; no Cobra-specific clause |
| VAD / segmentation | `pyannote/segmentation-3.0` | 3.0, **deprecated** (vendor "Legacy") | MIT (gated) | Yes | Overlap-detection pipeline exists only in pyannote.audio 3.4.x and was removed in 4.0.0. Listed by pyannote as compatible with 3.4.x; loading on 4.x **not verified** (RR-05) |
| Noise suppression | `xiph/rnnoise` | 0.2 (2024-04-15) | BSD-3-Clause | Yes | 48 kHz; very small |
| Noise suppression | `rikorose/deepfilternet` | 0.5.6 (2023-08-31) | MIT or Apache-2.0 | Yes | Maintenance risk |
| Noise suppression | `xiaobin-rong/gtcrn` | ICASSP 2024 | MIT | Yes | 48.2K parameters. DNSMOS SIG falls 3.20 → 3.00 vs noisy (speech distortion) |
| Noise suppression | `resemble-ai/resemble-enhance` | 0.0.1 (2023-12-14) | MIT | Yes | Generative; hallucination risk not documented; research grade, unmaintained |
| Noise suppression | `facebookresearch/denoiser` | 0.1.5 (2022-06-28), archived | **CC-BY-NC-4.0** | **No** | Deprecated; still installable |
| Music separation | `facebookresearch/demucs` | 4.1.0 (2026-07-11, maintained fork) | MIT | Yes | Music separator, not a speech denoiser |
| Proprietary | `nvidia/afx-sdk` (Maxine Audio Effects) | User guide 2026-09-22 | Proprietary; EULA **not read** (developer page HTTP 503) | Unknown | **Open (COM-F15)**. The NGC download is gated as premium content |
| Proprietary | `krisp/voice-sdk` (VIVA and RTC SDKs) | Voice Isolation 2.5 | Proprietary | Restricted | Vendor benchmark only (Tier C). See A4 and A5b |
| AEC | `webrtc/aec3` | main | BSD-3-Clause | Yes | Includes a neural residual echo estimator |
| AEC | `xiph/speexdsp` | Not versioned | BSD-3-Clause (Xiph variant) | Yes; legal to confirm | Licence read from the GitHub mirror (COPYING) |
| Dereverberation | `fgnt/nara_wpe` | 0.0.11 (2024-09-10) | MIT | Yes | Offline and block-online WPE |
| Separation | `pyannote/speech-separation-ami-1.0` | 1.0, **deprecated** (pinned to pyannote.audio 3.3.2) | MIT (gated) | Yes | Joint diarization and separation trained on AMI SDM. The only record in WS06 that claims native diarization (its own card) |
| Separation | `speechbrain/sepformer-whamr`, `-wham16k-enhancement` | 2021 / 2022 | Apache-2.0 | Yes | Synthetic WSJ0-mix training data |
| Separation | `desh2608/gss` (GPU GSS) | Not versioned | MIT | Yes | CHiME workhorse; needs multichannel audio and RTTM |
| Separation | `asteroid-team/asteroid` | 0.7.0 (2023-10-12) | MIT | Yes | No release since 2023 |
| Alignment | `montrealcorpustools/montreal-forced-aligner` | 3.4.5 (2026-11-25) | MIT code / CC-BY-4.0 models | Yes, with attribution | Kaldi-based |
| Alignment | `nvidia/nemo-forced-aligner` | NeMo Speech 3.0.0 (2026-08-07) | Apache-2.0 / per checkpoint | Yes | Repository moved to NVIDIA-NeMo/Speech |
| Alignment | `qwen/qwen3-forcedaligner-0.6b` | Initial (2026-01) | Apache-2.0 | Yes | 11 languages; at most 5 min per call. Vendor-only accuracy evaluation; third-party contradiction (A6) |
| Alignment | `m-bain/whisperx` | 3.8.6 (2026-05-25) | BSD-2-Clause code; default aligners mixed | **Restricted** | No diarization model of its own; integrates pyannote community-1 (gated). Default aligners for fr, de, es, it and vi are CC-BY-NC-4.0; en is MIT; da is a custom licence; hi, hr, he and gl declare no licence; uk now resolved (apache-2.0) |
| Alignment | `torchaudio/mms_fa` and `mahmoudashraf97/ctc-forced-aligner` | torchaudio 2.11.1 current | BSD-2-Clause code / **CC-BY-NC-4.0** default model | **Restricted** | Count the MMS checkpoint once. `forced_align` is usable commercially with a permissive CTC model |
| Alignment | `linto-ai/whisper-timestamped` | 1.15.9 (2025-09-09) | **AGPL-3.0** (PyPI metadata says GPLv3) | Restricted | Copyleft |
| Alignment | `jianfch/stable-ts` | 2.19.1, archived | MIT | Yes | Deprecated; still installable |
| Alignment | `lowerquality/gentle` (canonical strob/gentle) | Not versioned | MIT | Unknown (as recorded) | Minimal maintenance (last commit 2025-02-16) |

The records are recorded in `data/partials/WS06-models.json` (34 records: 27 GA, 4 deprecated, 3 research). The merged catalogue (`data/model-catalog.json`) was built before the WS10 fixes and still carries some pre-fix values; use the WS06 partial for these tools until a re-merge.

### A5b. When enhancement improves ASR and when it hurts

| Situation | Effect on ASR | Evidence (benchmark ids) | Tier |
|---|---|---|---|
| Single-channel generic denoising in front of a strong, noise-trained ASR (Whisper large-v3, Parakeet; Gemini 2.0 Flash, now shut down) | **Hurts** | MetricGAN+ raised semWER in 40 of 40 configurations: mean +7.83 points, median +3.32, range +1.11 to +46.57 (B-WS06-026). Whisper large-v3 at 10 dB: 8.82 → 25.83 (B-WS06-017, 018); with Gaussian noise (amplitude 0.017): 16.19 → 51.11 (B-WS06-023, 024). Study authored by EkaCare on in-house mock consultations with synthetic noise, kept at Tier B with a vendor caveat. SAM-Audio separation raised Whisper WER in the reported configurations (Bengali: whisper-large-v3 65.83 → 77.35; English: whisper-base 10.53 → 21.66) (B-WS06-067, 068) | B |
| Full-strength suppression vs partial | **Full strength erases the gain** | Whisper on VoiceBank+DEMAND: 6.44 noisy → 5.57 with weak correction → 6.46 with full correction (B-WS06-063 to 065). Google Cleanformer at alpha 1.0 is worse than alpha 0.5 to 0.75 (B-WS06-097). Artefacts, not residual noise, are the main cause (S-WS06-017, 019, 022) | B |
| Packet-loss concealment before a strong ASR | **Hurts the strong model, helps the weak one** | tPLCnet: large-v2 15.4 → 16.2; base 24.0 → 20.4 (B-WS06-049 to 051) | B |
| Weak, small or clean-trained ASR (wav2vec2 LibriSpeech, Whisper base) | **Helps** | wav2vec2 17.13 → 10.20 with strong enhancement (B-WS06-066) | B |
| Personalised or target-speaker suppression and "voice isolation" in multi-party audio | **Removes legitimate speakers** | By design these suppress every voice except the enrolled or primary one. DNS-2022 reports target-speech distortion: "WAcc is 2% worse than noisy" (track not named; B-WS06-100). Krisp's benchmark scores a co-located second voice against an empty reference (B-WS06-358; S-WS06-381). iOS Voice Isolation is user-selected and cannot be overridden by apps (S-WS06-211, 217) | B / C |
| Reference-based AEC (the device also plays far-end audio) | **Helps strongly** | RNN-T at SER 0 dB: 58.0 → 12.0 WER (B-WS06-098, 099). WebRTC AEC3 and OS voice processing address this case | B |
| Multichannel spatial processing (MVDR, GSS, beamforming) | **Helps** | LibriCSS 7-channel MVDR: 11.8 → 8.4 with no overlap; 43.3 → 21.7 at 40% overlap. NOTSOFAR multichannel 10.8 vs single-channel 22.2 (eval). Google multichannel front-end 60.7 → 19.1 on re-recorded speech mixed with pink noise at 0 dB (17.5 with mask scalar prediction) (B-WS06-076, 077, 055, 095, 096) | B |
| Single-channel separation | **Hurts non-overlapped speech; helps heavy overlap** | LibriCSS replay at 0% overlap: 12.7 with 1-channel mask vs 11.8 without. At 40% overlap: 35.6 vs 43.3 (B-WS06-076) | B |
| Remix, observation adding or switching (enhanced plus original) | **Recovers most of the benefit** | Speaker reinforcement: about 23% and 25% relative gains on CHiME-4 simulated and real (S-WS06-020). SNR or SIR switching (S-WS06-021) | B |
| Dereverberation (WPE) with Whisper-class models | **Unknown** | Used in CHiME-8 baselines (S-WS06-369). No study found on Whisper-class models | n/a |
| AGC on the ASR path | **Avoid** | Google guidance (S-WS06-051). No independent measurement found | C |
| Vendor voice isolation (Krisp, NVIDIA) | **Not independently verified** | Krisp's benchmark data are public (CC-BY-NC-4.0), but the run is vendor-only on its own recordings and counts removing a co-located voice as a gain (B-WS06-348, 358, 359). NVIDIA publishes no ASR numbers | C |

**Rule derived from the evidence (proposed architecture, not a measured winner):**
1. Feed strong ASR unprocessed or minimally processed audio.
2. Use AEC only when the same device plays far-end audio.
3. Use spatial processing only with true multichannel input.
4. Apply separation only to detected overlap regions. On pyannote.audio 4.x, take overlap regions from the session-level diarization output, because 4.0.0 removed the stand-alone overlap-detection pipeline.
5. Never use personalised or voice-isolation suppression for multi-party capture.
6. If enhancement is offered (for human playback or small on-device models), keep it mild, remix it with the original, and keep the raw audio so the user can re-transcribe without it.

### A5c. Voice activity detection

| Aspect | Finding | Source |
|---|---|---|
| Helps | Chunking for long-form decoding; suppression of hallucinated text in silence. WhisperX VAD cut-and-merge reduced repeated 5-grams on a long recording from 131 to 75 (B-WS06-330). CAST's hierarchical VAD re-check improved deletions by 11% on public datasets (B-WS06-103) | [S-WS06-014, 045, 324] |
| Risks | Drops quiet or distant speech (WebRTC VAD misses 64% on a multilingual test, vendor run). False alarms (Silero 9.41% vs FireRed 2.69% in one vendor test). Version regressions: whisper-timestamped maintainers report false alarms with newer Silero versions | [S-WS06-320, 341] |
| Evidence quality | Every VAD comparison found is vendor-run and each vendor ranks itself first (contradiction C10). **No independent VAD benchmark was found** | [B-WS06-300 to 319] |
| Proposed policy | Neural VAD (Silero, MarbleNet v2.0, FireRedVAD, or pyannote segmentation-3.0 where its licence and version suit) with a low threshold and 200 to 500 ms padding. Use VAD only to choose where to decode; never delete the audio. Rescan rejected regions at session end, as CAST does. Avoid TEN VAD in a commercial product unless legal accepts its extra conditions | Proposed |

### A5d. Channel preservation

| Fact | Evidence | Source |
|---|---|---|
| Per-participant or per-channel streams make attribution and overlap handling easier | NOTSOFAR: multichannel beat single-channel by about 51% relative | [S-WS06-004] |
| Google: "send each channel separately to get the best recognition results" | Platform guidance | [S-WS06-051] |
| Platforms that expose separate tracks | Zoom RTMS (individual and merged tracks); macOS process taps or ScreenCaptureKit plus microphone; Windows process loopback plus microphone; Twilio two-party dual channel only | [S-WS06-259, 260, 224, 227, 248, 265] |

**Recommendation (proposed):** store local microphone and remote or system audio as separate tracks with a shared clock. Never downmix before ASR or diarization. Label the remote track "remote participants", because it may still hold several speakers.


## A6. Long recordings and segmentation

### A6a. Long-form evidence

| Issue | Evidence (ids) | Tier | Implication |
|---|---|---|---|
| 30-second windows | Whisper paper: average WER over 7 long-form sets 11.0 (greedy) → 10.0 with heuristics (beam 5, temperature fallback and related settings). Failure modes: repeat loops and complete hallucination (B-WS06-039, 040; S-WS06-005) | B | Chunk Whisper-family decoders with VAD and reconcile boundaries |
| Repetition | WhisperX VAD cut-and-merge reduced repeated 5-grams on a long recording from 131 to 75 (B-WS06-330) | B | VAD chunking reduces but does not remove loops; monitor repetition |
| Short-form rank vs long-form rank (Open ASR Leaderboard paper, four full-recording sets) | Canary-Qwen-2.5B 5.63 short → 11.2 long; Whisper large-v3 7.44 → 11.2; Parakeet-CTC-1.1B 7.40 → 12.9; ElevenLabs Scribe v2 5.83 → 7.32 (Scribe v2 is the previous generation; Scribe v3 is current); Cohere Labs Transcribe 5.42 → 9.73, the best open long-form model in the paper (B-WS06-081 to 087) | B | Short-form rank is a weak guide to long-form rank. Short- and long-form averages use different datasets |
| Single-pass limits | Parakeet-TDT-0.6B-v3: 24 minutes with full attention on an A100 80 GB, or up to 3 hours with local attention (vendor card, S-WS06-042) | C | TDT and CTC models can take coarser chunks than Whisper-family models |
| Session-level diarization | CHiME-7/8 review: speaker-counting errors "propagate catastrophically" (S-WS06-003). NOTSOFAR: lower DER does not guarantee lower tcpWER (S-WS06-004) | B | Run diarization on the whole session, then assign words by time overlap |
| Long silences and loops | See A4 (hallucination on non-speech). CAST's full cascade cut normalised WER from 6.99 to 5.36 against WhisperX on 100 in-house TV assets (not public; B-WS06-103) | B | Gate with VAD; repair hallucinations; evaluate on long sets |

### A6b. Forced alignment: evidence and contradiction C13

| Aligner | Vendor figure (Tier C) | Third-party figure (Tier B) | Note |
|---|---|---|---|
| Qwen3-ForcedAligner-0.6B | MFA-labelled Concat-300s average AAS 52.9 ms over the card's language rows (English 58.6 ms); raw English 37.5 ms (B-WS06-333, 334, 352, 355). **Human-labelled Concat-300s 24.8 ms** (found in the WS10 re-review as RR-02; re-opened and confirmed on 2026-12-14) | 37.9 ms mean word-boundary error at 60 s; **990.1 ms at 300 s**, with 13.03% of boundaries beyond 500 ms (64 recordings, B-WS06-351) | The 300 s third-party recordings join human-labelled items with 0.1 to 0.6 s digital silence, so they are not natural meetings. The third party builds a rival aligner |
| NVIDIA NeMo Forced Aligner | MFA-labelled Concat-300s average 246.7 ms; human-labelled Concat-300s 140.0 ms (S-WS06-328) | n/a | Permissive code (Apache-2.0); checkpoint licence varies |
| WhisperX (alignment stage) | MFA-labelled Concat-300s average **2708.4 ms**, driven by non-English audio: Italian 5719.4, Spanish 4549.9, French 2052.2, German 993.4 ms; English 227.2 ms (B-WS06-334, 352 to 354). No human-labelled value | n/a | The 2708 ms average is a language-mix effect, not an English result |
| Raw English audio (no concatenation) | Qwen 37.5 ms; WhisperX 92.1 ms; NFA 107.5 ms (vendor, B-WS06-355 to 357) | n/a | Short audio is not the stress test |
| Switchboard word boundaries (ICSI subset, 3.75 h, manual boundaries) | MFA (arpa) 36.5 ms; MFA (mfa) 40.5 ms; Qwen3-FA 42.3 ms (B-WS06-104, corrected in WS10) | Author's two models 16.0 and 16.7 ms (same author as the third-party test above) | Single author who builds one of the systems compared. Treat as one opinion |
| WhisperX word segmentation on AMI | Precision and recall 84.1 and 60.3 (200 ms collar), vs 78.9 and 52.1 for raw Whisper (B-WS06-326, 327) | n/a | Tier B: independent paper. Shows the stage helps segmentation, not that it is accurate on long files |

**Contradiction C13 (unexplained).** The vendor's 52.9 ms (MFA-labelled, 300 s) and 990.1 ms (third party, 300 s) differ about 19-fold. The re-check found the vendor's own human-labelled 300 s figure is 24.8 ms, which removes the label-source explanation: both sides used human-labelled items, yet the gap is about 40-fold. Other causes remain open: metric (AAS vs mean absolute boundary error), recording join method, language mix and inference settings. Until §3.6 P8 runs, align on segments of 60 s or less.

### A6c. Proposed segmentation and alignment approach (proposed architecture, not measured)

1. Segment by VAD. Keep segments at 30 s or less for Whisper-family models, and at 60 s or less for Qwen3-ForcedAligner.
2. Use overlapping windows of 2 to 5 s. Reconcile boundaries by matching word timestamps and text (longest common subsequence) in the overlap.
3. Run diarization on the whole session, then assign words to speakers by time overlap.
4. Align each segment with a permissively licensed aligner. Candidates are NeMo Forced Aligner (check each checkpoint) and Qwen3-ForcedAligner (Apache-2.0, 11 languages). Avoid the MMS-based defaults (CC-BY-NC-4.0), whisper-timestamped (AGPL-3.0), and WhisperX default aligners for fr, de, es, it and vi unless a permissive per-language model is set explicitly.
5. Mark any untested combination as a proposed architecture (spec §14).

## A7. What the benchmark evidence covers and does not cover

### A7a. Coverage map

| Condition (spec list) | Published evidence in WS06 | Models measured | Languages and data | Coverage rating |
|---|---|---|---|---|
| Far-field and conference-room acoustics | AMI SDM1 (Whisper paper), NOTSOFAR-1 (challenge and USTC system), CHiME-6, -7 and -8 (arrays with diarization) | Whisper large-v2, challenge systems | English | Partial: older systems, not current cloud APIs |
| Loudspeaker playback in a room | LibriCSS replay (2020); Google re-recorded sets (2022) | 2020 hybrid ASR; frozen 2022 RNN-T | English | **None** for a modern ASR on a phone loudspeaker recorded by a second device |
| Telephone band and µ-law | Parakeet v2 card; Whisper CallHome and Switchboard; SRB audio processing | Parakeet v2, Whisper large-v2 and base | English | Partial |
| Codec compression | Google guidance; Drude et al. (Opus, multichannel) | Not measured against ASR at bitrate | n/a | **None** for WER against bitrate curves |
| Environmental noise | SRB; Parakeet v2 card; Whisper paper | Parakeet, Canary, Whisper | English, synthetic and real noise corpora | Partial |
| Background conversations | NOTSOFAR transients; Google babble; Krisp (vendor) | Challenge systems; Google RNN-T; Krisp pipeline | English | Partial; vendor-run for the strongest number |
| Reverberation and echo | SRB spatial (echo, simulated and real RIR); Google AEC | Whisper, Parakeet, Canary; frozen RNN-T | English | Partial |
| Low-quality microphones | Qualitative (CHiME-8 channel gap) | None | n/a | **None** quantitative |
| Different speaker volumes and distances | Aggregate LibriCSS distance; VAD miss rate (vendor) | VAD only | Mixed | **None** for ASR |
| Overlapping speakers | LibriCSS (utterance-wise and continuous); CHiME-9 MCoRec dev | Challenge systems | English, dev sets | Partial |
| Interruptions and rapid turns | CHiME-7/8 tcpWER vs JER correlation; NOTSOFAR | Challenge systems | English and mixed | Partial; **no backchannel evidence** |
| Poor connectivity | Whisper large-v2 and base, frame zeroing; PLC challenge blind set | Whisper large-v2 and base | French, English | Partial; two model sizes only |
| Technical jargon | PROFASR-Bench; German medical benchmark | Whisper and Qwen-Omni families; 29 models | English; German | Partial |
| Mixed language | SRB Spanish; CAFE code-switching | Canary-1B; Whisper-based pipeline | Spanish; Algerian, French, English | Partial |
| Long silences | Room-tone clips (n = 42); non-speech sets | Whisper large-v3 and others | Non-speech | Partial; small sets |
| Recordings of several hours | Open ASR long-form (four sets); Whisper long-form; vendor 300 s alignment | Several | Broadcast and call-centre audio | Partial; **no multi-hour meeting set with speaker labels and ASR together** in the WS06 evidence |

### A7b. Do clean-speech benchmarks predict meeting performance?

**Verdict: not reliably.** Clean benchmarks are a sanity check, not a predictor. Confidence is medium-high on the direction. No study found publishes a correlation coefficient between clean and meeting WER across many current models.

| Evidence | What it shows | Tier |
|---|---|---|
| Whisper paper Table 2 (B-WS06-027 to 038) | wav2vec2-large-960h and Whisper large-v2 both score 2.7 on LibriSpeech test-clean (greedy). Whisper makes about half as many errors elsewhere: CHiME-6 (worn binaural mics) 65.8 → 25.5; AMI SDM1 67.6 → 36.4; CallHome 34.8 → 17.6 | B |
| Speech Robust Bench (B-WS06-001 to 014) | Whisper large-v2 has a worse clean WER (8.0) than Parakeet-RNNT-1.1B (5.9) and Canary-1B (6.0), but the best average robustness (NWERD 13.0 vs 15.0 and 17.5) and the best spatial robustness (4.5 vs 11.8 and 15.3). A rank inversion. No coefficients published | B |
| Open ASR Leaderboard paper (S-WS06-030) | Mixed. Canary-Qwen-2.5B (4th short-form) ties Whisper large-v3 on long-form; the short-form leader, Cohere Labs Transcribe, is the best open long-form model. The paper's short-form and long-form averages use different datasets | B |
| Open ASR private-data track (S-WS06-031 to 033) | Private conversational sets (about 29.7 hours in total: 10.3 h scripted, 19.4 h conversational) were added "to address risks of overfitting to public datasets". Rank-change numbers are in the UI and were not extracted | A (platform), B (blogs) |
| CHiME-7/8 review (S-WS06-003) | Systems tuned for one far-field scenario often underperform on another. Meeting-summary quality vs tcpWER is a Pearson r of −0.51, so LLM summaries can partly mask ASR errors | B |

**Recommendation to the coordinator (derived analysis, not done here):** compute Spearman correlations between the LibriSpeech-clean, AMI, Earnings-22 and long-form columns of the Open ASR data held by WS03. WS06 could not fetch the gated CSVs.

### A7c. How the scoring pipeline uses WS06 evidence

Checked against `data/scoring/derived/*.csv` on 2026-12-14.

| Use | Result | Consequence |
|---|---|---|
| Ranked robustness criteria | **6 distinct WS06 ids** reach scored criteria: B-WS06-002, 003, 010, 011, 013, 014. All are SRB NWERD rows (Tier B) for three ASR models: Parakeet-RNNT-1.1B, Whisper base and Whisper large-v2. They feed the robustness criterion on the cloud, local and overall boards, and the telephony-robustness criterion on the noisy-meetings board (B-WS06-013, 014) | Robustness scores for these three models draw on WS06 |
| Far-field criterion (noisy-meetings `farfield_accuracy`) | **No WS06 evidence.** The criterion uses Coval WildASR rows from WS03 | WS06's far-field results (AMI, NOTSOFAR, CHiME) do not change any far-field rank |
| Long-form criterion (`longform_stability`) | No WS06 evidence | WS06's long-form results do not change any long-form rank |
| Evidence not mapped to a criterion (`uncovered.csv`) | Four groups: FireRed VAD false alarms and miss rate (B-WS06-315 to 318); SRB average and clean sets (B-WS06-001, 004, 005, 008, 009, 012); Open ASR English short-form (B-WS06-081, 083, 085) | Recorded, not scored |
| Inventory (`benchmark-inventory.csv`) | 160 of 166 WS06 ids are listed | Inventory only |

Where a criterion has no evidence for a model, the score is **unknown**, not zero. The far-field and long-form gaps in the leaderboards are therefore gaps in evidence, not low scores.

### A7d. Contradictions that bear on this section

| # | Contradiction | Verdict | Status |
|---|---|---|---|
| C1 | Enhancement helps (multichannel, AEC, CHiME-4 remix) and hurts (medical study, SAM-Audio, PLC on large-v2) | **Explained**: helps in multichannel, AEC or remix settings and for weak back-ends; hurts when single-channel generic processing is placed before a strong model | Closed |
| C2 | Krisp's −46% and −70% claims vs academic evidence that enhancement hurts strong ASR | **Explained**: its benchmark counts removing a co-located second voice as a gain, so the gain does not transfer to multi-party meetings. The developers-page 46% has no stated dataset or averaging (RR-06) | Closed for this section; RR-03 and RR-06 open (text) |
| C7 | Medical study calls Gemini both "most robust" and "catastrophic", and cites Gemini 1.5 while testing 2.0 Flash | **Unexplained**; Gemini 2.0 Flash was shut down on 2026-06-01, so these rows are historical evidence only | Open |
| C10 | VAD comparisons each rank their own model first | **Explained as bias**: no VAD ranking is made | Closed |
| C13 | Qwen3-ForcedAligner 52.9 ms vs 990.1 ms at 300 s | **Unexplained**; the label-source hypothesis is weakened by the 24.8 ms human-labelled figure (A6b) | Open |
| C14 | MDN compatibility data say `getDisplayMedia` captures tab audio only on macOS. Chromium source gates system loopback on macOS 14.2+ | **Explained** as a stale compatibility note. The exact shipping version rests on a Tier D test | Open for the version |

## Limitations and open questions

| ID | Item | Effect on this section | Status |
|---|---|---|---|
| COM-F12 | California PC 632 primary text not retrieved (leginfo HTTP 403 and Cloudflare challenge, 2026-12-13) | California is treated as all-party on the RCFP basis only | **Open**: retrieve the text in a browser before quoting terms |
| COM-F16 | Picovoice Cobra engine terms. The general Terms of Use are readable (last updated 2026-03-18; effective 2026-03-30). §6.2 limits the free trial; §6.3 makes the right to use the services "revocable" and subject to fees; §7.1 prohibits competing products; §3.2 and §6.4 let an Additional Agreement prevail. There is no Cobra-specific clause | Cobra's commercial status stays "restricted" | **Open**: engine-specific terms come through an Additional Agreement |
| COM-F15 | NVIDIA Maxine and AFX EULA not read (developer page HTTP 503; NGC download gated as premium content) | Commercial use of `nvidia/afx-sdk` is unknown | **Open** |
| COM-F02 (residual) | WhisperX default aligners: hi, hr, he and gl declare no licence; da has a custom licence not read. uk resolved (apache-2.0) | Use only explicitly licensed per-language aligners | **Open** |
| RR-01 | WhisperX record conflict across WS05 and WS06. The merged catalogue currently shows `asr+diarization-service` with native diarization "yes"; WS06 records native diarization "no" (its diarization comes from third-party pyannote community-1) | This section does not claim native diarization for WhisperX | **Open** (coordinator decision) |
| RR-02 | Qwen3-FA human-labelled 300 s figure (24.8 ms) was not in the WS06 benchmark table | Added here (A6b) after re-opening the card on 2026-12-14. The WS06 table still needs the row | **Partly closed**: the datapoint is verified; the WS06 table and C13 text need updating |
| RR-03 | Krisp dataset-card quote truncated in the WS06 source note | Quoted in full: "The secondary voice is a colleague, a family member, or someone sharing the space" | Open (WS06 text) |
| RR-05 | pyannote wording ("runs on pyannote.audio 3.4.x only") went beyond the evidence | This section uses "listed by pyannote as compatible with 3.4.x; 4.x not verified" | Closed here; WS06 text open |
| RR-06 | Krisp 46% has no stated dataset or averaging | Presented as a developers-page claim with the benchmark pooled figure (23.2 → 6.2) separately | Open (WS06 text) |
| RR-07 | EkaCare study (B-WS06-017 to 026) is authored by a team whose own system is among the four tested. Kept at Tier B under the arXiv rule | The MetricGAN+ result is cited with that caveat | Open (WS06 table) |
| Platform | iOS 27 ScreenCaptureKit audio scope; cadence of the macOS screen-capture alert and whether it covers audio-only taps; App Review stance on recording-only background audio; browser AEC, NS and AGC defaults; iOS Safari background capture; Windows Voice Clarity (page 404); OEM dialer recording rules; year iOS Local Capture was introduced | Not stated as facts. Listed as Not Verified | Open |
| Platform | Zoom RTMS per-minute credit rate: Tier D forum post only | Not quoted as a price | Open |
| Legal | India DPDP Rules: government summary only. ICO biometric guidance: not retrieved | Stated as summaries | Open |
| Tools | NVIDIA Open Model License (MarbleNet): last modified 2025-10-24. Licence drift check before shipping | MarbleNet commercial use stated with its conditions | Open (WS09 drift item) |
| Tools | pyannote 4.x default telemetry | Not assessed here | Open (diarization owner) |
| Dataset | CHiME-6 licence conflict (WS07 C13). CHiME-6 numbers are cited in A4, A7b | Use CHiME-6 numbers for context only until resolved | Open (WS07) |
| Blocked | NVIDIA Maxine developer page (HTTP 503); leginfo challenge; Picovoice pricing redirect | Not re-verified | Stated |
| Method | WebSearch was unavailable to WS06. Discovery used the arXiv API and direct official URLs. Non-arXiv venues were under-sampled. Several key robustness studies date from 2020 to 2024 | Recency and completeness are partial | Stated |
| Scope | Nothing in this section was executed. The protocol in WS06 §3.6 (P1 to P10) is a methodology proposal | No new measurement is claimed | Stated |

Items from other workstreams that do not apply to this section and are not resolved here: Sortformer licence conflict (WS08 COM-F07), FlexML and `.rai` licences (WS08 COM-F17), and WS05 NUM-09.

## Sources used

Source ids are from `data/partials/WS06-sources.csv` (full bibliography with URLs in `13-bibliography.md`). Tier in brackets.

| Group | Source ids (representative, cited here) | Primary URLs (examples) |
|---|---|---|
| Apple platform rules | S-WS06-200 to 231 (e.g. 205, 207, 210, 211, 212, 216, 217, 222, 223, 227, 390, 391) | https://developer.apple.com/documentation/avfaudio/avaudiosession/mode-swift.struct/voicechat ; https://support.apple.com/guide/iphone/improve-audio-and-record-video-calls-iph8dc8a5c3c/ios |
| Android platform rules | S-WS06-232 to 245 (e.g. 233, 234, 235, 236, 237, 238, 241, 242, 243, 244) | https://developer.android.com/media/platform/sharing-audio-input ; https://developer.android.com/about/versions/15/behavior-changes-15 |
| Windows platform rules | S-WS06-247 to 250 | https://learn.microsoft.com/en-us/windows/win32/coreaudio/loopback-recording |
| Web and browsers | S-WS06-251 to 258, 382 to 384 (Chromium: 382, 383 [Tier C]; addpipe test: 384 [Tier D]) | https://chromium.googlesource.com/chromium/src/+/refs/heads/main/chrome/browser/media/webrtc/desktop_media_picker_controller.cc |
| Conferencing and telephony APIs | S-WS06-259, 260, 261, 262, 263, 264, 265, 385, 386, 388, 389 (Tier D), 398 | https://developers.zoom.us/docs/rtms/meetings/ ; https://learn.microsoft.com/en-us/microsoftteams/teams-recording-compliance ; https://www.twilio.com/docs/voice/api/recording |
| Consent and legal | S-WS06-266, 267, 268, 269, 270, 271, 392, 393 | https://app.leg.wa.gov/RCW/default.aspx?cite=9.73.030 ; https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32002L0058 ; https://www.govinfo.gov/link/cfr/47/64?sectionnum=501&year=mostrecent&link-type=xml |
| Papers: robustness, noise, echo, packet loss | S-WS06-001 to 008, 011, 012, 014 to 022, 025, 029, 030, 034, 035, 037, 041, 043, 046, 047, 048 | https://arxiv.org/abs/2403.07937 ; https://ar5iv.labs.arxiv.org/html/2212.04356 ; https://arxiv.org/abs/2512.17562 ; https://arxiv.org/abs/2510.06961 ; https://ar5iv.labs.arxiv.org/html/2204.12092 ; https://arxiv.org/abs/2610.17782 |
| Papers: multi-party and overlap | S-WS06-003, 004, 007, 024, 040 | https://arxiv.org/abs/2507.18161 ; https://arxiv.org/abs/2501.17304 |
| Papers: long-form and CAST | S-WS06-014, 045, 324 | https://arxiv.org/abs/2611.31055 ; https://arxiv.org/html/2303.00747v2 |
| Vendor model cards and tool sources | S-WS06-042, 043, 051 (Google Cloud guidance), 300 to 371 (selected: 300 to 307 Silero and TEN; 309 to 312 RNNoise and DeepFilterNet; 314 to 320 pyannote and FireRedVAD; 319 MarbleNet; 322 to 328 WhisperX, ctc-forced-aligner and Qwen; 332 to 336 torchaudio; 337 to 340 NFA; 341 to 348 whisper-timestamped, stable-ts, Gentle, Demucs, denoiser; 355 to 357 WebRTC VAD; 358 to 364 Picovoice and Krisp; 365 to 369 SpeechBrain, GSS, CHiME-8) | https://huggingface.co/Qwen/Qwen3-ForcedAligner-0.6B ; https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3 ; https://krisp.ai/benchmarks/voice-isolation-benchmark/ |
| WS10 audit additions | S-WS06-363, 364, 381 (Krisp), 387 (MFA licence), 388 to 391 (Zoom, Apple alerts), 392, 393 (legal), 398 (Google Meet artifacts), 399 to 402 (WhisperX aligner licences), 371 (GTCRN RTF) | https://huggingface.co/datasets/Krisp-AI/VoiceIsolation-Benchmark-Dataset ; https://developers.google.com/workspace/meet/api/guides/artifacts |

**Re-opened on 2026-12-14 for this section:** Qwen3-ForcedAligner-0.6B model card (https://huggingface.co/Qwen/Qwen3-ForcedAligner-0.6B), Human-Labeled Concat-300s row, to settle RR-02. Recorded: Monotonic-Aligner 410.8, NFA 140.0, WhisperX not reported, Qwen3-FA 24.8 ms.

Upstream data files: `workstreams/WS06-real-world-audio-platforms.md`, `workstreams/WS10-audit/WS06.md`, `data/partials/WS06-benchmarks.csv`, `data/partials/WS06-sources.csv`, `data/partials/WS06-models.json`, `data/scoring/derived/*.csv`.


## Part B: Proposed application architecture (deliverable 17)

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


## Part C — Model selection experience recommendations (deliverable 18)

### Key findings

1. **Lead with a decision, not a catalogue.** Of the 291 distinct speech-to-text models, 92 (32%) rank on at least one board once Artificial Analysis (AA) rows are removed (130, or 45%, with AA). The other 199 can be shown only as "not ranked". The recommended screen asks two questions (where may audio go; live or recorded), offers ten presets, shows at most three cards per lane, and keeps everything else behind "Browse all" with a stated reason for each unranked model (C1, C5).
2. **Presets and in-product indicators run on the no-AA results only.** AA's terms bar AA numbers and AA-derived rankings in a model-selection product without AA's written consent. Without AA, cloud batch falls from 60 to 29 ranked models (one short of the spec's 30), cloud real-time from 48 to 34, diarization from 38 to 21, cloud value from 47 to 21 and the cloud overall board from 82 to 53. Local boards lose at most one model each. The cloud batch leader changes (MAI-Transcribe-2.5 becomes provisional; AssemblyAI-STT-3.7 leads) and so does the cloud real-time leader (AirCaps AI Live-1 → Gemini Transcribe Live 1) (C4.4).
3. **"No AA" does not mean "independent".** The no-AA top two on cloud batch, AssemblyAI-STT-3.7 and ElevenLabs Scribe v2, rest on a benchmark run by AssemblyAI (Tier C); for AssemblyAI-STT-3.7 it is the only evaluator family. Every card therefore shows the evidence tier, who ran the test and how many evaluator families stand behind the number, and the preset header says "vendor-run" where that applies (C3, C6).
4. **Fastest Transcription cannot be answered for cloud APIs without AA.** The speed criterion exists for 0 of 29 no-AA cloud-batch models (51 of 60 with AA). The preset can be offered on device only (a speed score exists for 4 of 12 phone-board, 7 of 32 desktop-board and 27 of 30 server-board models); the cloud lane stays "not measured" until the app times its own jobs, the protocol in 07c is run, or AA consents (C4.3, C8).
5. **Four presets are limited by evidence, not by ranking.** Maximum Accuracy (accuracy sub-scores are not comparable across different test sets, so the preset uses the accuracy-heavy composite and shows its basis), Best for Noisy Audio (one simulated far-field condition; 25 cloud streaming APIs; no local model), Best for Multiple Languages (13 of 20 ranked models rest on one vendor's harness) and Best Speaker Diarization (live speaker labels weak; ASR plus diarizer pairings are proposed architectures) ship with a caveat label (C4.5).
6. **Ties are the normal case, so the UI shows groups, not ranks.** Rank ranges (5th to 95th percentile over 2,000 weight draws) overlap for the leaders on most lanes: the cloud overall lane has a top group of 6, live meetings with speaker labels 6, live captions only 9, on-device live 4. The UI never prints a rank or a 0–10 score; it shows the group, a position band and the evidence behind it, and breaks ties by evidence tier (C5).
7. **Device fit cannot rest on RAM.** RAM is recorded for 8 of the 44 locally ranked models, disk size for 41 and GPU memory for 7. "Recommended for My Device" gates on device class and disk, marks everything else "unverified fit", and confirms it with an on-device self-test the app runs itself (C4.2, C8). The mobile board also ranks two models whose catalogue entry lists only server or GPU devices.
8. **Staleness and lifecycle are first-class fields.** Every route fact was verified between 2026-12-12 and 2026-12-14, and seven dated shutdown or price events fall within 137 days of that date. Cards show the as-of date, a countdown, and a replacement with its capability and privacy delta; deprecated models are never picked. The catalogue's free-text fields carry AA-derived statements in 51 records (22 of the 103 models ranked on any no-AA board), so the UI must be built from structured fields with a build-time scrub, not from the catalogue text verbatim (C6, C9).

### Scope and evidence base

This part answers spec section 16 (deliverable 18): how to present 40 or more transcription models without overwhelming users, which catalogue fields to show, and ten presets, each tied to a scoring board and an eligibility filter. Inputs: `data/model-catalog.json` (358 records), `data/scoring/results-noaa.json` (the only results the presets use) and `results.json` (used only to show what AA changes), the derived evidence files `data/scoring/derived-noaa/<board>--<criterion>.csv`, the scored tables in `data/scoring/tables/`, `data/scoring/boards.json`, `data/scoring/wiring-decisions.md`, and the wave-1 sections 03a to 10a. Tables C4.3, C4.4 and the counts in C2 and C5 were generated by a scratch script that reads those files; every rank, range, tier and confidence label is copied, none computed here. Research dates 2026-12-12 to 2026-12-14.

**What this part is not.** The programme ran no benchmark, installation, device test, security audit or usability test. The layouts, thresholds and wording below are proposals derived from the evidence; none was tested with users. Rank ranges express sensitivity to the weights, not measurement error. No source was re-opened for this part.

**Artificial Analysis data terms.** AA rows are internal decision material (AA Data Platform Terms v1.1 [S-WS03-040]: internal research and decision-making only, §1.7; consent needed for products whose purpose is benchmarking, ranking, comparison or provider selection guidance, §2.5; no raw data in customer-facing products, §2.4(c)). AA's website terms bar scraping [S-WS03-041, §3.3], which conflicts with how the rows were collected; that is a counsel item carried in 12. Every preset, indicator and card below is defined on `results-noaa.json` or on non-AA fields. Table C4.4 shows AA-based figures once, to show what changes. *Source: Artificial Analysis (artificialanalysis.ai), internal use only.* The `derived-noaa` evidence files contain no AA comparison group.

## C1. Design principles and the disclosure model

### C1.1 Principles

| # | Principle | Consequence for the screen | Evidence reason |
|---|---|---|---|
| 1 | Ask a question before showing a list | Two entry questions, then presets, then at most three cards per lane | 92 models rank without AA; 199 do not (C5) |
| 2 | One model, many routes | The card is the underlying model; hosts are a sub-selector with their own price and privacy rows | Whisper large-v3 has 14 routes on 11 organisations (03a); a host changes the result |
| 3 | No universal score | Cloud and local lanes are never merged into one ordered list; each preset names its board | Spec §09; the boards use incompatible comparison groups |
| 4 | Show positions and groups, not decimals | A "top group" or position band replaces rank numbers and 0–10 scores | Rank ranges overlap for most leaders (C4.3) |
| 5 | Every claim carries its evidence | Tier chip, evaluator, date and a link to the evidence sheet on every indicator | Spec §16: validated capabilities, not marketing descriptions |
| 6 | Unknown is a state, not a zero | "Not measured", "not documented" and "unverified fit" are explicit and never sorted as worst | Spec §09; scoring brief |
| 7 | Deprecated and preview models are never picked | They stay visible in Browse with a date and a replacement | Brief §4; 03b, 09a |
| 8 | Privacy changes are consent events | Moving audio off the device is always a user action naming the provider | Spec §15 |

### C1.2 Four layers

| Layer | The user sees | How many items | Source |
|---|---|---:|---|
| 0. Auto | One recommended route for the stated privacy mode, with a one-line reason | 1 | Best Overall lane for the chosen privacy mode |
| 1. Presets | Ten presets; each opens up to three cards per lane, the top group first | ≤ 3 per lane | C4 |
| 2. Browse all | Filterable list grouped by where it runs, then by family; unranked models in their own collapsed group with the reason | 59 cloud and 44 local ranked models, plus unranked | Catalogue plus `results-noaa.json` |
| 3. Detail and compare | Evidence sheet, price and route table, privacy and licence, device and runtime, lifecycle history; compare up to three models | 1–3 | Catalogue, derived-noaa files |

Counts of ranked models without AA, computed from `results-noaa.json` (with AA for contrast):

| Population | With AA | Without AA |
|---|---:|---:|
| Distinct speech-to-text models ranked on at least one board (of 291) | 130 (45%) | 92 (32%) |
| of which on a cloud board (A, C1, G1, overall cloud) | 95 | 59 |
| of which on a local board (B, C2, mobile, desktop, server, G2) | 45 | 44 |
| on both a cloud and a local board (hosted open-weight models) | 16 | 14 |

### C1.3 Selection flow

```mermaid
flowchart TD
  S([New meeting or first run]) --> Q1{Where may audio go?}
  Q1 -->|Only this device| LOC[On-device lane]
  Q1 -->|My own cloud account, BYOK| CLD[Cloud lane]
  Q1 -->|Decide per meeting| BOTH[Both lanes side by side]
  LOC --> Q2{Live or recorded?}
  CLD --> Q2
  BOTH --> Q2
  Q2 -->|Live| LIVE[Best for Live Meetings]
  Q2 -->|Recorded| REC[Pick what matters: Best Overall, Maximum Accuracy, Lowest Cost, Noisy, Languages, Diarization]
  LOC --> DEV[Fully Offline and Recommended for My Device]
  LIVE --> GRP[Top group, up to 3 cards]
  REC --> GRP
  DEV --> GRP
  GRP --> DET[Detail sheet: evidence, price, privacy, lifecycle]
  DET --> OK{Enough evidence and no tie?}
  OK -->|Yes| USE[Use this model]
  OK -->|No or tie| TEST[Test on my audio]
  TEST --> USE
  USE --> CONS{Cloud route?}
  CONS -->|Yes| CONSENT[Price estimate and consent screen]
  CONS -->|No| DONE([Start])
  CONSENT --> DONE
```

## C2. Catalogue fields shown to users (spec §16 mapped to the data)

Spec §16 lists 14 field groups. The table maps each to the catalogue field and scoring output that supply it, how it is displayed, and how many of the models ranked without AA have it (cloud boards 59 models, local boards 44; counts computed from the files).

| Spec §16 field | Source field or table | Shown as | Known for cloud / local ranked models | Rule when unknown or restricted |
|---|---|---|---|---|
| Model name and provider | `name`, `developer`, `version`, `openness`, `routes[].provider` | Title line; host picker for multi-route models | lifecycle known for cloud 57 of 59; local 43 of 44 (other identity fields not counted) | Never hide a model for a missing name; show `model_id` |
| Supported deployment mode | `deployment`, `streaming`, `batch`, `routes[].api_types` | "On this device", "Cloud (BYOK)", "Live", "Recorded" chips | `streaming` known for cloud 58 of 59; local 40 of 44 (deployment and batch not counted) | `streaming: unknown` → no Live chip, "live support not documented" |
| Accuracy indicators | `results-noaa.json` → `ranked[].criteria.accuracy` (tier, evidence ids), rank range; benchmark rows in `model-benchmarks.csv` | Position band plus evidence chip; measured figures on the detail sheet with dataset, metric, evaluator and date | Every ranked model by definition (92 of 291 speech-to-text models); none for the rest | Provisional or unranked → "Not ranked: <reason>", no band. Never show AA figures |
| Speed indicators | `criteria.speed` (batch RTFx, device) or `criteria.latency` (live, per evaluator) | "Faster / similar / slower than the group" within one evaluator, absolute figure on the detail sheet | see C4.3 (speed exists for 0 of 29 no-AA cloud-batch models) | "Not measured"; never sorted as slowest |
| Pricing estimates | `data/scoring/tables/price-cloud-{batch,stream}.d` (scored price), not the route fields (W24) | "USD per audio hour, list price, as of {date}" and an estimate for the user's hours | cloud 47 of 59 | "Price not established" for the rest; local models show "no usage fee" and the hardware note |
| Diarization capability | `native_diarization`, `diarization_notes`, `max_speakers`, `attribution-stream` (live labels 0–6), `diar-overlap` | "Speaker labels: built in / live / batch only / none (pair with a diarizer)"; speaker cap | yes/no known: cloud 58 of 59, local 44 of 44; speaker cap: cloud 11 of 59, local 0 of 44 | Overlap handling is documented, not measured (W13); say so |
| Language support | `languages`, `language_detection`, `code_switching`, `language-coverage.d` (ISO 639-3 count, W28) | Count, first three languages, "search languages" filter | cloud 56 of 59; local 43 of 44 | Documented-only vs measured shown separately |
| Device compatibility | `local.devices` (phone-low … server), `local.runtimes` | Device-fit chip against the detected class | local 43 of 44 | Unknown class → ask the user; never infer from `deployment` alone |
| Model download size | `local.disk_size_mb` | "246 MB"-style figure with the variant named | local 41 of 44 | Multi-variant records show the range, not one number |
| Hardware requirements | `local.ram_gb`, `local.vram_gb`, `local.quantizations` | RAM, GPU memory, quantisation | RAM local 8 of 44 / GPU memory local 7 of 44 | RAM unknown for most models: "unverified fit", self-test (C8) |
| Privacy characteristics | Cloud: `integration-cloud.d` items (`zero_retention_option`, `no_training_default`, `data_residency`, `byok_feasible`), `routes[].data_retention`, `training_use`; local: `offline_inference_verified`, `internet_dependencies` | Privacy line and a traffic-light row per item | retention and training known for cloud 42 of 59, BYOK status known for 46 of 59; offline documented for 41 of 44 local models | `unknown` is shown as "not established", never "yes" |
| Strengths and weaknesses | `strengths`, `weaknesses`, `hallucination_notes` | Two to three short items each, each with a source link | cloud 55 of 59; local 44 of 44 | Drop any item that mentions AA; no superlatives without a benchmark id |
| Benchmark sources | `benchmark_refs`, `source_ids`, `derived-noaa/<board>--<criterion>.csv` | "Evidence" sheet: evaluator, dataset, metric, tier, date, link | cloud 59 of 59; local 44 of 44 | Rows from AA are removed at build time (C9) |
| Availability and lifecycle | `lifecycle`, `deprecation_notes`, `release_date`, `verification_status`, `license_weights`, `commercial_use`, `routes[].verified_on` | Lifecycle chip, shutdown countdown, replacement, licence chip, as-of date | cloud 57 of 59; local 43 of 44 | `unknown` lifecycle → "lifecycle not stated", not a pick |

## C3. Indicators, badges and the model card

### C3.1 Indicator vocabulary

| Indicator | Computed from | Display | Never |
|---|---|---|---|
| Position band | Rank range and rank median on the preset's board (no-AA), after the gates in C4.1 | **Top group** (C5), **Upper half** (median in the better half of ranked models), **Lower half**, **Not ranked** with the reason | A rank number, a 0–10 score, stars or a percentage |
| Evidence chip | `criteria.<primary>.tier` of the board's primary criterion | A = independent, reproducible; B = academic or independently documented; C = vendor or documentation; D = community; "–" = none | A single chip hiding a mixture: the detail sheet lists the mix |
| Source class | Evidence families in `derived-noaa/<board>--<criterion>.csv` | "Run by the vendor" (the model's own developer), "Run by a competitor" (a vendor harness that tests other vendors' models), "Independent leaderboard", "Documentation only" | Presenting a vendor harness as independent |
| Single-evaluator flag | Number of evidence families behind the primary criterion | "One evaluator" when 1 | Treating High confidence as corroboration |
| Speed or latency | Speed criterion (RTFx on named hardware) or latency criterion (evaluator named) | Relative to the group within one evaluator; absolute figure with the hardware or probe on the sheet | Comparing latencies from different evaluators (W5) |
| Lifecycle chip | `lifecycle`, `deprecation_notes` | GA, Preview, Beta, Research, Deprecated (date, countdown), Retired (hidden) | Recommending Deprecated, Retired, Preview, Beta, Research or unknown-lifecycle models as a preset pick |
| Licence chip | `license_weights`, `commercial_use`, `license_verification` | Licence name; "Restricted" and "Review needed" states | Calling restricted or non-commercial weights "open" without the qualifier (W16) |
| Privacy row | Checklist items and route fields (cloud); offline and network fields (local) | Yes / No / Not established per item | Collapsing a cloud route into "private" |
| Device-fit chip | Detected class vs `local.devices`; `disk_size_mb`; RAM if known; self-test result | Fits (measured on this device), Likely fits (class and disk), Unverified fit, Does not fit | Hiding models with unknown RAM |
| Price chip | Scored price and `verified_on` | "List price, per audio hour, as of {date}"; conditions chip (host, region, surcharge included, no word timestamps) | A price without its date or conditions |

### C3.2 The card (layer 1)

```text
+----------------------------------------------------------------------------+
| {name} {version}                                        [{lifecycle chip}] |
| {developer} · {openness} ({licence chip})               [{where it runs}]  |
|----------------------------------------------------------------------------|
| Accuracy  {position band} on "{board label}"                               |
|           Evidence {tier} · {n} evaluator(s) · run by {source class}       |
| Speed     {relative band or "not measured"} · {evaluator or hardware}      |
| Speakers  {built in | live | batch only | pair with a diarizer} · cap {n}   |
| Languages {count} · {three names} · code-switching {documented | unknown}  |
| Needs     {disk_mb} MB · RAM {ram_gb | unknown} · {device-fit chip}         |
| Cost      {price per audio hour} as of {verified_on} ≈ {your hours} / month |
| Privacy   {on device | cloud: retention, training default, region}          |
| Watch     {first weakness} [source]                                        |
| [Why this?]   [Compare]   [Test on my audio]   [Use]                       |
+----------------------------------------------------------------------------+
```

Braces are catalogue fields or computed states (C9); nothing on the card is typed by hand.

### C3.3 The detail sheet (layer 3)

| Section | Contents | Source |
|---|---|---|
| Evidence | One row per comparison group: evaluator, dataset, metric, value, condition, tier, date, benchmark id and link; a note when evidence is vendor-run or from one evaluator | `derived-noaa` CSV, `model-benchmarks.csv` |
| Price and route | One row per host: model identifier, batch and streaming price, conditions, retention, training use, residency, BYOK status, verified date | scored price tables, `routes[]`, `integration-cloud.d` |
| Privacy and licence | Item-by-item status, licence text name, version, open items (C4.6) | checklist, `license_verification` |
| Device and runtime | Device classes, runtimes, disk, RAM, GPU memory, quantisations, offline status, network dependencies, telemetry defaults | `local.*` |
| Lifecycle | Release date, status, deprecation and shutdown dates, replacement and what it changes, catalogue as-of date | `lifecycle`, `deprecation_notes` |

## C4. Presets

### C4.1 Gates that apply to every preset

A model is a **pick** (can fill a preset card by default) only if it passes every gate. A model that fails stays in Browse with the reason shown.

| Gate | Rule | Field | Why |
|---|---|---|---|
| G1 Identity | `verification_status = official-verified`; leaderboard-only identities are never picks | `verification_status` | Brief §4 |
| G2 Ranked | Ranked on the preset's board in `results-noaa.json` (coverage ≥ 70% and evidence for the board's required criteria) | `ranked[]` | Provisional models have no comparable evidence |
| G3 Lifecycle | `lifecycle = GA`. Deprecated and retired are never picks; preview, beta, research and unknown are shown with a badge but are not defaults | `lifecycle` | Brief §4; replacement of a deprecated model may itself be a preview (C7) |
| G4 Licence | `commercial_use = yes`. Restricted, no and unknown are shown with the condition and are not picks | `commercial_use` | Non-commercial weights cannot ship in a commercial app (counsel item) |
| G5 Data terms | Built only from `results-noaa.json` and non-AA fields; a build check fails if an AA evaluator row or id reaches the UI file | C9 | AA terms |
| G6 Privacy lane | "Only this device" → local models only. "My cloud account" → cloud routes whose `byok_feasible` is not "no"; "unknown" is shown as "not established" | `integration-cloud.d` | Spec §15 |
| G7 Device fit | Local models: `local.devices` names the detected class; `disk_size_mb` fits the free-storage budget; RAM checked when known | `local.*` | RAM is mostly unknown (C2) |
| G8 Open items | A model with an unresolved licence or privacy item (C4.6) carries a "Review needed" chip and is not the default card | open-item list | Evidence rules |

Effect of G3 and G4 on the ranked lists (from the snapshot below): of 53 cloud overall-lane models, 40 pass; of 29 cloud-batch models, 22; of 39 on-device overall-lane models, 34.

### C4.2 The ten presets

All boards are the no-AA results. "Order" is the ordering inside the eligible set before the top-group rule of C5 is applied.

| # | Preset | Question the user is asking | Board (lane) | Preset-specific filter | Order | What limits it |
|---|---|---|---|---|---|---|
| 1 | **Best Overall** | What should I use without thinking about it? | `overall-production` (cloud); `overall-production-local` (on device; Leaderboard B) | None beyond the gates; the lane follows the privacy mode, or both are shown | R1 composite rank | Cloud board mixes batch and streaming products; its leader rests on a vendor harness |
| 2 | **Maximum Accuracy** | Lowest error rate, cost no object | `cloud-batch` (cloud, recorded); `local-mobile`, `local-desktop`, `local-server` by device class | None | `accuracy-heavy` stress rank (accuracy 43% of the weight on cloud batch) | Accuracy sub-scores are not comparable across test sets (table below); cloud leader is vendor-run |
| 3 | **Fastest Transcription** | Finished transcript soonest for a recorded file | Local boards only, by device class | Must have a speed score; a model without one is unranked for this preset, not slowest | `speed-heavy` stress rank | No cloud speed evidence without AA; local speed is vendor- or paper-run on named hardware, one phone |
| 4 | **Best for Live Meetings** | Live captions with who-said-what | `cloud-realtime`; `local-realtime` | Native streaming; default: live speaker labels documented (`attribution-stream` ≥ 4 of 6); switch "captions only" removes this filter | R1 composite rank; latency shown per evaluator | The on-device board has no model with live labels; latency is not comparable across evaluators (W5); leader benchmark uses Gemini-generated references and judge (W10) |
| 5 | **Best for Noisy Audio** | Bad room, far from the microphone | `noisy-meetings` | None | R1 composite rank | One simulated far-field condition on read English speech; cloud streaming APIs only; local models unknown |
| 6 | **Best Speaker Diarization** | Who spoke when | `diarization`, two lanes: separate diarizer, or built into the ASR service | `max_speakers` ≥ the user's expected speakers; device or cloud; live needs the streaming criterion | R1 composite rank | Pairing an ASR model with a diarizer is a proposed architecture (06b); overlap is documented, not measured (W13) |
| 7 | **Best for Multiple Languages** | My meetings are in these languages | `multilingual` | The user names languages; the model must document every one (`languages`, `language-coverage.d`); others appear as "partial coverage" | R1 composite rank within the filter | 13 of 20 ranked models rest on one vendor harness; code-switching evidence is sparse (07b) |
| 8 | **Lowest Cost** | Cheapest option that still works | `value-cloud` (cost 50, accuracy 35, integration 15); `value-local` (footprint 30, speed 20, accuracy 35, integration 15) | Accuracy evidence required by the board | R1 composite rank | Cheapest rows carry conditions (host, region, no word timestamps); price missing for 12 of 59 cloud-ranked models |
| 9 | **Fully Offline** | Audio never leaves this device | `overall-production-local` | `offline_inference_verified = documented`; local deployment; components with default telemetry flagged "switch off in this build"; components that need an online licence check at inference (Picovoice AccessKey, pyannoteAI on-premises) are not offline (06a, 09b) | R1 composite rank | "Documented", not tested by this programme; vendor tokens and licence checks exclude some builds (G4) |
| 10 | **Recommended for My Device** | What runs well on this phone or laptop? | `local-mobile`, `local-desktop` or `local-server` by detected class | G7: device class, disk, RAM when known | R1 composite rank | RAM unknown for most; device evidence is vendor-run; no phone battery or thermal data (08) |

Why Maximum Accuracy is not the highest accuracy sub-score. The sub-score is a ratio to the best model within each comparison group, averaged over the groups a model appears in. A model measured on one easy group can top the list. On no-AA cloud batch:

| Accuracy sub-score order (no-AA cloud batch) | Sub-score (0–10) | Comparison groups | Tier | Composite rank | Lifecycle |
|---|---:|---:|---|---:|---|
| 1. Granite Speech 3.3 8B | 9.50 | 1 | A | 8 | GA |
| 2. AssemblyAI-STT-3.7 | 8.86 | 13 | C | 1 | GA |
| 3. Universal-3 Pro | 8.79 | 2 | A | 7 | deprecated |
| 4. GPT-4o mini Transcribe | 8.60 | 1 | C | 15 | deprecated |
| 5. Qwen3-ASR-1.7B | 8.54 | 10 | C | 12 | GA |
| 6. Chirp 2 | 8.52 | 1 | A | 20 | GA |

The first row has one comparison group; the second has 13 from one vendor's harness. Sorting on the sub-score alone would put a single-group result first. The preset uses the accuracy-heavy composite, shows the comparison-group count, and offers "Test on my audio" (C8).

### C4.3 What the rules return on the 2026-12-14 data (no-AA)

Generated from `results-noaa.json`, the catalogue and the `derived-noaa` files. "Ranked / eligible" is the board's ranked count and the number passing G3, G4 and the preset filter. "Top group" is the size of the group defined in C5. The cards column lists up to three models in display order (evidence tier first, then rank), each with its rank range on the board, the tier of the primary criterion, the evidence source and the confidence label. This is what the rules return, not an endorsed recommendation; the decision framework is in 02b.

Primary criterion per preset: accuracy (P1, P2, P4, P8, P9, P10), speed (P3), far-field accuracy (P5), meeting DER (P6), multilingual accuracy (P7).

| Preset | Lane | Board (no-AA) | Ranked / eligible | Top group | Cards in display order: name (rank range; tier of primary evidence; evidence source; confidence label) |
|---|---|---|---:|---:|---|
| P1 Best Overall | cloud lane | overall-production | 53 / 40 | 6 | [Zoom Scribe Pro v2.1](https://www.zoom.ai/products/scribe) (3–9; A; Coval; High)<br>[Whisper large-v3-turbo](https://huggingface.co/openai/whisper-large-v3-turbo) (2–12; A; HF Open ASR Leaderboard; Medium)<br>[Gemini Transcribe Live 1](https://aistudio.google.com/docs/models/gemini-transcribe-live-1) (1–12; B; Pipecat; Medium) |
| P1 Best Overall | on-device lane | overall-production-local | 39 / 34 | 1 | [Moonshine Base](https://huggingface.co/moonshine-ai/moonshine-base) (1–1; B; papers and vendor reports; Medium) |
| P2 Maximum Accuracy | cloud, recorded | cloud-batch | 29 / 22 | 1 | [AssemblyAI-STT-3.7](https://www.assemblyai.com/docs/getting-started/models) (1–1; C; AssemblyAI-run harness; Medium) |
| P2 Maximum Accuracy | phone | local-mobile | 12 / 10 | 1 | [Moonshine Base](https://huggingface.co/moonshine-ai/moonshine-base) (1–1; B; papers and vendor reports; Medium) |
| P2 Maximum Accuracy | laptop or desktop | local-desktop | 32 / 25 | 2 | [Moonshine Base](https://huggingface.co/moonshine-ai/moonshine-base) (1–2; B; papers and vendor reports; Medium)<br>[Phonon-2](https://huggingface.co/FermionResearch/Phonon-2) (1–2; C; papers and vendor reports; Medium) |
| P2 Maximum Accuracy | workstation or server | local-server | 30 / 25 | 2 | [Whisper medium](https://huggingface.co/openai/whisper-medium) (1–2; C; papers and vendor reports; Medium)<br>[Granite Speech 5.0 470M TurboCTC](https://huggingface.co/ibm-granite/granite-speech-5.0-470m-turboctc) (1–3; C; HF Open ASR Leaderboard; Medium) |
| P3 Fastest Transcription | cloud, recorded | cloud-batch | 29 / 0 | — | No ranked model has speed evidence without AA |
| P3 Fastest Transcription | phone | local-mobile | 12 / 4 | 1 | [Moonshine Base](https://huggingface.co/moonshine-ai/moonshine-base) (1–1; C; papers and vendor reports; Medium) |
| P3 Fastest Transcription | laptop or desktop | local-desktop | 32 / 7 | 1 | [Phonon-2](https://huggingface.co/FermionResearch/Phonon-2) (1–2; C; papers and vendor reports; Medium) |
| P3 Fastest Transcription | workstation or server | local-server | 30 / 24 | 2 | [Parakeet TDT 0.6B v2](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v2) (3–5; A; HF Open ASR Leaderboard; High)<br>[Granite Speech 5.0 470M TurboCTC](https://huggingface.co/ibm-granite/granite-speech-5.0-470m-turboctc) (1–3; C; HF Open ASR Leaderboard; Medium) |
| P4 Best for Live Meetings | cloud, with live speaker labels | cloud-realtime | 34 / 14 | 6 | [Rumble-2](https://docs.reson8.dev/speech-to-text/models/) (2–5; A; Coval; High)<br>[Zoom Scribe Pro v2.1](https://www.zoom.ai/products/scribe) (3–12; A; Coval; High)<br>[Zoom Scribe API Pro High-Accuracy](https://developers.zoom.us/docs/ai-services/scribe/speech-configuration.md) (2–5; B; Pipecat; High) |
| P4 Best for Live Meetings | cloud, captions only | cloud-realtime | 34 / 28 | 9 | [AirCaps AI Live-1](https://aircaps.ai/docs/models) (1–7; A; Coval; High)<br>[Rumble-2](https://docs.reson8.dev/speech-to-text/models/) (2–5; A; Coval; High)<br>[Zoom Scribe Pro v2.1](https://www.zoom.ai/products/scribe) (3–12; A; Coval; High) |
| P4 Best for Live Meetings | on-device (no live speaker labels) | local-realtime | 7 / 7 | 4 | [NVIDIA Nemotron 3.5 ASR Streaming 0.6B](https://huggingface.co/nvidia/nemotron-3.5-asr-streaming-0.6b) (1–2; C; papers and vendor reports; Medium)<br>[Moonshine Streaming Medium](https://huggingface.co/moonshine-ai/moonshine-streaming-medium) (2–4; C; papers and vendor reports; Medium)<br>[Moonshine Streaming Small](https://huggingface.co/moonshine-ai/moonshine-streaming-small) (2–3; C; papers and vendor reports; Medium) |
| P5 Best for Noisy Audio | cloud streaming only | noisy-meetings | 25 / 19 | 1 | [Zoom Scribe Pro v2.1](https://www.zoom.ai/products/scribe) (1–1; A; Coval; High) |
| P6 Best Speaker Diarization | separate diarizer | diarization | 21 / 7 | 1 | [Nemotron 3 Diarization](https://huggingface.co/nvidia/Nemotron-3-Diarization) (1–1; C; diarization evaluators; Medium) |
| P6 Best Speaker Diarization | built into the ASR service | diarization | 21 / 7 | 3 | [Speechmatics Enhanced](https://docs.speechmatics.com/speech-to-text/models.md) (3–12; C; AssemblyAI-run harness; Medium)<br>[AssemblyAI-STT-3.7](https://www.assemblyai.com/docs/getting-started/models) (5–13; C; AssemblyAI-run harness; Medium)<br>[Amazon Transcribe](https://docs.aws.amazon.com/transcribe/latest/dg/doc-history.html) (8–15; C; AssemblyAI-run harness, diarization evaluators, papers and vendor reports; Medium) |
| P7 Best for Multiple Languages | no language filter applied | multilingual | 20 / 14 | 1 | [Scribe v2](https://elevenlabs.io/docs/models) (1–1; C; AssemblyAI-run harness, HF Open ASR Leaderboard; Medium) |
| P8 Lowest Cost | cloud | value-cloud | 21 / 15 | 1 | [Whisper large-v3-turbo](https://huggingface.co/openai/whisper-large-v3-turbo) (1–1; A; HF Open ASR Leaderboard; High) |
| P8 Lowest Cost | on-device (hardware cost, no fee) | value-local | 36 / 32 | 1 | [Moonshine Base](https://huggingface.co/moonshine-ai/moonshine-base) (1–1; B; papers and vendor reports; High) |
| P9 Fully Offline | on-device | overall-production-local | 39 / 32 | 1 | [Moonshine Base](https://huggingface.co/moonshine-ai/moonshine-base) (1–1; B; papers and vendor reports; Medium) |
| P10 Recommended for My Device | phone | local-mobile | 12 / 10 | 1 | [Moonshine Base](https://huggingface.co/moonshine-ai/moonshine-base) (1–1; B; papers and vendor reports; Medium) |
| P10 Recommended for My Device | laptop or desktop | local-desktop | 32 / 25 | 2 | [Moonshine Base](https://huggingface.co/moonshine-ai/moonshine-base) (1–2; B; papers and vendor reports; Medium)<br>[Phonon-2](https://huggingface.co/FermionResearch/Phonon-2) (1–2; C; papers and vendor reports; Medium) |
| P10 Recommended for My Device | workstation or server | local-server | 30 / 25 | 2 | [Whisper medium](https://huggingface.co/openai/whisper-medium) (1–2; C; papers and vendor reports; Medium)<br>[Granite Speech 5.0 470M TurboCTC](https://huggingface.co/ibm-granite/granite-speech-5.0-470m-turboctc) (1–3; C; HF Open ASR Leaderboard; Medium) |

Reading notes:

- The UI also lists every other member of a top group as a name chip, so the board leader is never hidden behind a tie-break. In the cloud overall lane the leader (AssemblyAI-STT-3.7, rank range 1–4) is in the group of 6 but is not among the first three cards.
- Phonon-2 and Moonshine Base lead several local lanes. Their evidence is one Tier B study (Moonshine Base) and vendor-run Apple M5 Pro figures (Phonon-2) (04); the ranges show stability under reweighting, not strength of evidence.
- The two phone-board models with server-only device tags (Parakeet TDT 0.6B v2, Qwen3-ASR-0.6B) are removed from the phone lane by G7, which is why P10 shows 10 eligible models against 12 ranked.
- A hosted open-weight model such as Whisper large-v3-turbo appears in both lanes; its price row belongs to a host, its device row to a local runtime.

### C4.4 What changes without Artificial Analysis

| Question | Answer |
|---|---|
| Why not use the with-AA boards? | AA's terms bar AA numbers and AA-derived rankings in a product whose purpose is selection guidance without written consent (§2.5), and bar raw data in customer-facing products (§2.4(c)) |
| What does the no-AA variant remove? | Every AA comparison group. AA is the only Tier A/B accuracy row for 50 cloud models (03a), and the only batch speed evidence for most cloud APIs |
| What does it keep? | Open ASR Leaderboard, Coval WildASR, Pipecat, AssemblyAI's vendor harness, Picovoice, paper and vendor reports, documentation checklists and price tables |
| Does it make evidence independent? | No. It makes it permitted. Vendor-run evidence (Tier C) carries more weight in several no-AA rankings (finding 3) |

Board by board (counts and leaders from the two results files; *Source: Artificial Analysis (artificialanalysis.ai), internal use only, for the with-AA column*):

| Board | Ranked, with AA → without | Provisional, with AA → without | Leader with AA | Leader without AA | Same models in top 5 |
|---|---|---|---|---|---|
| `overall-production` | 82 → 53 | 78 → 107 | AssemblyAI-STT-3.7 (no-AA rank 1) | AssemblyAI-STT-3.7 (AA-variant rank 1) | 3 of 5 |
| `overall-production-local` | 40 → 39 | 105 → 106 | Moonshine Base (no-AA rank 1) | Moonshine Base (AA-variant rank 1) | 5 of 5 |
| `cloud-batch` | 60 → 29 | 74 → 105 | MAI-Transcribe-2.5 (provisional without AA) | AssemblyAI-STT-3.7 (AA-variant rank 2) | 2 of 5 |
| `local-mobile` | 12 → 12 | 29 → 29 | Moonshine Base (no-AA rank 1) | Moonshine Base (AA-variant rank 1) | 5 of 5 |
| `local-desktop` | 33 → 32 | 84 → 85 | Phonon-2 (no-AA rank 1) | Phonon-2 (AA-variant rank 1) | 5 of 5 |
| `local-server` | 31 → 30 | 100 → 101 | Whisper medium (no-AA rank 1) | Whisper medium (AA-variant rank 1) | 3 of 5 |
| `cloud-realtime` | 48 → 34 | 40 → 54 | AirCaps AI Live-1 (no-AA rank 2) | Gemini Transcribe Live 1 (AA-variant rank 9) | 3 of 5 |
| `local-realtime` | 7 → 7 | 42 → 42 | NVIDIA Nemotron 3.5 ASR Streaming 0.6B (no-AA rank 1) | NVIDIA Nemotron 3.5 ASR Streaming 0.6B (AA-variant rank 1) | 5 of 5 |
| `noisy-meetings` | 25 → 25 | 247 → 247 | Zoom Scribe Pro v2.1 (no-AA rank 1) | Zoom Scribe Pro v2.1 (AA-variant rank 1) | 5 of 5 |
| `diarization` | 38 → 21 | 79 → 96 | Nemotron 3 Diarization (no-AA rank 1) | Nemotron 3 Diarization (AA-variant rank 1) | 4 of 5 |
| `multilingual` | 20 → 20 | 244 → 244 | Scribe v2 (no-AA rank 1) | Scribe v2 (AA-variant rank 1) | 5 of 5 |
| `value-cloud` | 47 → 21 | 109 → 134 | Whisper large-v3-turbo (no-AA rank 1) | Whisper large-v3-turbo (AA-variant rank 1) | 2 of 5 |
| `value-local` | 37 → 36 | 107 → 108 | Moonshine Base (no-AA rank 1) | Moonshine Base (AA-variant rank 1) | 5 of 5 |

Speed and latency evidence by board, with and without AA (models that have the criterion among the ranked):

| Board | Criterion | Ranked models with the criterion, with AA | Without AA |
|---|---|---|---|
| `cloud-batch` | speed | 51 of 60 | 0 of 29 |
| `cloud-realtime` | latency | 48 of 48 | 34 of 34 |
| `local-realtime` | latency | 7 of 7 | 7 of 7 |
| `local-mobile` | speed | 4 of 12 | 4 of 12 |
| `local-desktop` | speed | 7 of 33 | 7 of 32 |
| `local-server` | speed | 27 of 31 | 27 of 30 |
| `value-local` | speed | 31 of 37 | 31 of 36 |
| `overall-production` | latency | 49 of 82 | 35 of 53 |
| `overall-production-local` | speed | 33 of 40 | 33 of 39 |

If AA gave written consent, the UI could add: 31 cloud-batch and 14 real-time models with ranks, speed bands for 51 of 60 cloud-batch models, and 17 more diarization systems. It would also have to carry AA's attribution. Until then the build must exclude it (C9).

### C4.5 Evidence readiness of each preset

"Show" means evidence from at least two evaluator families, or Tier A/B. "Show with caveat label" means vendor-run or single-evaluator evidence; the caveat is part of the preset header. "Hold" means no usable no-AA evidence.

| Preset | Readiness | Why | What would raise it |
|---|---|---|---|
| 1 Best Overall, on-device lane | Show with caveat label | Leader's accuracy is one Tier B study; speed from one phone | Run the 07c protocol on the app's audio |
| 1 Best Overall, cloud lane | Show with caveat label | The first three cards span three evaluators (Coval, Open ASR Leaderboard, Pipecat); the board's rank-1 model rests on a vendor harness | Independent batch evidence for the vendor-harness leaders |
| 2 Maximum Accuracy | Show with caveat label (cloud: vendor-run) | Sub-scores not comparable across test sets; cloud leader is AssemblyAI-run | Common comparison groups; own-audio test |
| 3 Fastest Transcription | On device: show with caveat label. Cloud: **Hold** | 0 of 29 no-AA cloud-batch models have speed evidence | App-side job timing; protocol 07c; AA consent |
| 4 Best for Live Meetings | Show (cloud); show with caveat label (on device) | Coval and Pipecat are Tier A/B; on-device evidence is one vendor table (Picovoice) and no live labels | Live DER; measured endpointing on meeting audio |
| 5 Best for Noisy Audio | Show with caveat label | Single simulated condition; no local models | Real far-field meeting set with consent |
| 6 Best Speaker Diarization | Show with caveat label | Mostly Tier B/C diarization evaluators; licence holds (C4.6); pairing untested | Same-protocol DER on app audio |
| 7 Best for Multiple Languages | Show with caveat label | One vendor harness behind 13 of 20 | Independent multilingual set for the same models |
| 8 Lowest Cost | Show | Prices are vendor list prices (Tier C, dated); the cloud leader's accuracy evidence is Tier A, the on-device leader's Tier B | Price re-verification at refresh |
| 9 Fully Offline | Show with caveat label | Offline is documented, not tested | In-app airplane-mode self-test |
| 10 Recommended for My Device | Show with caveat label until the self-test runs | RAM unknown for most; device evidence vendor-run | On-device self-test (C8) |

### C4.6 Open evidence items that change what a preset may show

| Open item | Touches | UI consequence |
|---|---|---|
| Sortformer licence conflict (WS08 COM-F07): the Core ML conversion is tagged cc-by-4.0 with a v2.1 base, while NVIDIA's v2.1 card uses the NVIDIA Open Model License; the repo ships both | Streaming Sortformer v2 and v2.1 (ranks 2 and 5 on the no-AA diarization board) | "Review needed" chip; show the licence per version and per file; not the default card |
| FlexML and AMD `.rai` licences unverified (WS08 COM-F17) | whisper.cpp Ryzen AI / VitisAI path | Do not offer that runtime in "Recommended for My Device"; show "runtime licence unverified" in Browse |
| CHiME-6 licence conflict (WS07 C13): OpenSLR says CC BY-SA 4.0, a legacy page shows a GBP 2,000 commercial licence | Phonon-2 (training audio includes CHiME-6, 04) | "Training-data licence under review" chip; not the default card |
| ETH 11.2% overall DER has no stated aggregation (WS05 NUM-09) | Diarization evidence sheets | Show per-bin values only; never the 11.2% headline |
| Picovoice engine terms unverified, `commercial_use` restricted (WS06 COM-F16) | Falcon, Cobra | Fails G4; shown with the condition |
| NVIDIA licence drift (09b): Sortformer v1 CC BY-NC, v2 CC BY, v2.1 NVIDIA Open Model License; Nemotron 3 moved to OpenMDW-1.1 | NVIDIA models | Licence shown per version; a version bump in the catalogue re-runs G4 and G8 |
| pyannote 4.x sends telemetry by default (09b; 08 notes it was not re-verified) | pyannote community-1 and pipelines built on it | Fully Offline flags "switch off in this build" |
| Mistral Voxtral 3 Public Preview has no zero retention and preview data may be used for training | Voxtral Mini and Small Transcribe 3, the replacements for Transcribe 2 | Preview chip and a red privacy row; never a pick; migration prompt shows the delta (C7) |
| Alibaba qwen3-asr: purchases stop 2026-12-30, offline 2027-03-01 | qwen3-asr-flash and -realtime | Deprecated state with countdown; hidden from picks |
| Reson8 price conflict: AA lists USD 1.34 per hour, the vendor lists EUR 0.16 and 0.24 per hour | Rumble-2 | UI shows the vendor price with its date; AA's figure never appears |
| Lifecycle dates (table in C6) | Soniox v5, Gemini 3.6, OpenAI transcribe family, Mistral Transcribe 2, Rev fusion (2026-08-20, past) | Countdown, replacement and capability delta |

## C5. Ties, low confidence, provisional and deprecated models

### C5.1 The top-group rule

1. Take the models that pass the gates and the preset filter, ordered by the preset's order.
2. The leader is the first model. A model is in the **top group** if its rank range (p5 to p95) overlaps the leader's.
3. Inside the group, order by: (a) tier of the primary evidence, A before B before C; (b) board rank; (c) name. Never by score decimals.
4. Show the first three as cards and the rest as name chips. If the group has fewer than three, fill with the next-ranked models and label them "next best, outside the top group".
5. The group is a statement about **weight sensitivity**: no reweighting within the tested range separates its members. It is not a statement that the models measured equally; the evidence flag says how well each is evidenced.

Group sizes in the snapshot (C4.3): 1 for the on-device overall lane, cloud-batch Maximum Accuracy, noisy audio, multilingual and both value lanes; 2 for desktop and server Maximum Accuracy and device fit; 6 for the cloud overall lane and live with speaker labels; 9 for live captions only; 4 for on-device live.

### C5.2 States and how each is shown

| State | Trigger (field) | Where it appears | Default card? | Label |
|---|---|---|---|---|
| Top group | C5.1 | Preset | Yes | "Top group on {date} evidence" and the evidence chip |
| Ranked, outside the group | Ranked, gates passed | Preset ("next best"), Browse | Only as filler | Position band |
| Ranked, fails a gate | Ranked, but G3, G4 or G8 | Browse | No | The failing gate in words (for example "deprecated, shuts down 2027-02-26") |
| Provisional: low coverage | Coverage < 70% | Browse, collapsed "Not ranked" | No | "Not ranked: evidence covers {n}% of what matters" |
| Provisional: no accuracy evidence | No evidence for a required criterion | Browse, "Not ranked" | No | "Not ranked: no comparable accuracy evidence" |
| Provisional: identity | `verification_status = leaderboard-only` | Browse, "Not ranked" | No | "Identity not confirmed on an official page" |
| Unranked, rows exist | Benchmark rows exist but no comparison group produced a value | Browse, "Not ranked" | No | "Measured, not comparable": rows listed on the sheet |
| Deprecated | `lifecycle = deprecated` | Browse | Never | Date, countdown and replacement |
| Retired | `lifecycle = retired` | Hidden; History view only | Never | – |
| Preview, beta, research, unknown | `lifecycle` | Browse | No | Badge; privacy row shown red where training or retention terms are weak |

Unranked is the majority state: 199 of 291 speech-to-text models have no rank on any no-AA board. The Browse view groups them under "Not ranked" with the reason, offers the price, language, device and lifecycle fields that exist, and a "Test on my audio" button instead of a band.

### C5.3 Low confidence

Ranked models are never "Low": the lowest confidence among no-AA ranked models is 0.41, and the Medium band starts at 0.40 (`boards.json`: High ≥ 0.65, Medium ≥ 0.40). "Low" therefore only arises for unranked models, which get no band. Medium and High are shown as "Evidence strength" with the line "what was tested" (C6). A tie between two models with Medium evidence is resolved toward the better-evidenced one by the ladder, not by score.

## C6. Confidence, evidence tier and staleness

### C6.1 Confidence and evidence strength

Confidence is coverage × mean tier factor (A 1.0, B 0.85, C 0.6, D 0.35, unknown 0). Rename it "Evidence strength" in the UI, because it measures how much, and how independent, the evidence is, not whether the test resembles the user's meetings (07b: every ranked model on the noisy-meetings board is "High" although the evidence is one simulated condition).

| Label | Band | Meaning shown to the user | Always accompanied by |
|---|---|---|---|
| High | ≥ 0.65 | Broad coverage, and a substantial share of the weight rests on Tier A or B evidence | "Tested on: {dataset and condition}" and the evaluator names |
| Medium | 0.40–0.65 | Mostly vendor-run or documentation evidence, or partial coverage | The tier mix and "run by" line |
| Not ranked | coverage < 70% or no required evidence | No comparison possible | The reason (C5.2) |

### C6.2 Evidence tier on every number

Each figure shown anywhere carries a tier chip and the condition: dataset and subset, metric, evaluator, hardware or probe, and date. The same model can show different tiers for different figures (for example Tier A far-field accuracy and Tier C price). A figure from a vendor's own harness is "run by the vendor"; a figure from a vendor harness that tests other vendors is "run by a competitor"; neither is called independent.

### C6.3 Staleness

Every route fact in the catalogue has a `verified_on` date between 2026-12-12 and 2026-12-14, so nothing is stale on the research date. The market turns over in months: 58 of the 105 cloud records that carry a release year were released in 2026 (03a). Staleness windows below are proposals, not measured; they should be tuned once the update process exists.

| Data | Date field | Proposed amber window | Proposed red window | UI behaviour |
|---|---|---|---|---|
| Price, retention, training, residency, BYOK terms | `routes[].verified_on` | older than 30 days | older than 90 days | Amber: "check the vendor page before use". Red: price estimate hidden, list price struck through, preset label "Recommended" replaced by "Needs re-verification" |
| Lifecycle and shutdown dates | catalogue `generated` and `deprecation_notes` | catalogue older than 30 days | older than 90 days | Countdown always computed from the device date; red banner when the catalogue is older than the nearest listed event |
| Benchmark evidence | evaluator snapshot date in the benchmark rows | older than 6 months (cloud) | older than 12 months (cloud) | Date on every evidence row; amber chip on the card |
| Local model facts | model revision in `version` | newer revision known | – | "Newer revision available"; licence re-checked on a version change (NVIDIA drift) |
| App's own catalogue file | `generated` | older than 30 days while online | – | Silent refresh; offline shows "Catalogue dated {date}" |

Dated events in the current catalogue (days after 2026-12-14):

| Event | Date | Days after the research date |
|---|---|---:|
| Soniox v5 models removed (auto-route to v6) | 2026-12-15 | 1 |
| Alibaba qwen3-asr family: purchases stop | 2026-12-30 | 16 |
| Google Gemini 3.6 Standard price doubles (09a, A6) | 2027-01-01 | 18 |
| Google Gemini 3.6 Flash retires on Google Cloud | 2027-01-28 | 45 |
| OpenAI whisper-1 and the gpt-4o transcribe family shut down | 2027-02-26 | 74 |
| Alibaba qwen3-asr family offline | 2027-03-01 | 77 |
| Mistral Voxtral Mini Transcribe 2 retires (deprecated 2026-10-31) | 2027-04-30 | 137 |

When a selected model reaches an event within 30 days, show a banner with the date and the replacement. The replacement is never selected silently (C7).

## C7. Cost, privacy and consent moments

| Moment | Trigger | Shows | Rule |
|---|---|---|---|
| First use of a cloud route | The user picks a cloud model | Provider and host, price per audio hour with date and conditions, estimate for the meeting length or the user's monthly hours, region, retention, training default, BYOK status, whether the key stays on the device | Items with status `unknown` read "not established". Estimate = hours × scored price; list price only, no plan fees, taxes, idle-time billing or volume tiers (09a A5). The user pays the vendor directly |
| Local to cloud fallback | A local model cannot run or fails | The reason, the proposed route with price and privacy rows, "Allow once", "Not now" | No automatic fallback (spec §15). Authorisation is per event and names the provider; a standing allowance is a separate, revocable setting, not the default. Detailed flow in Part B |
| Preview, beta or weak-terms route | `lifecycle` is preview or beta, or training is not excluded | A red privacy row and the sentence from the vendor's terms | Not a default; requires a second confirmation |
| Deprecation migration | The selected model is deprecated or within 30 days of an event | Replacement, lifecycle of the replacement, and a delta table: diarization, languages, price, retention, training | Never switches silently. OpenAI's named replacements for the gpt-4o transcribe family return no speaker labels (03a), and Mistral's replacement for Transcribe 2 is a Public Preview with weaker terms, so the delta can be a loss |
| Streaming session | A live cloud route | Billing basis (connection time or audio time), session cap | AssemblyAI and Soniox bill streaming on connection time, so idle minutes cost money (09a) |

Under BYOK the retention and training controls belong to the user's account with the vendor, not to the app (09a A3.4); the privacy row shows the vendor default and links the vendor setting, and says where the user must change it. Several vendors require a user's key to stay under that user's control, which rules out relaying it through a publisher server (09a).

## C8. Evidence the app can add itself

The research found no Tier A evidence for many presets. The app can generate evidence on the user's own audio; it must be labelled separately and never merged with the research tiers.

| Feature | What it does | Label | Limits |
|---|---|---|---|
| Test on my audio | Runs a short clip (the user's, 60–120 seconds) through up to three candidates, shows transcripts side by side, latency, estimated cost, and error rate only if the user supplies a reference | "Your test (not a benchmark)" | A cloud candidate sends the clip off the device: consent screen first. Follows the protocol in 07c where possible |
| On-device self-test | Loads the model, transcribes a bundled clip, records real-time factor and peak memory | "Measured on this device" | Fills the unknown RAM and speed fields for that model on that device only. Proposed thresholds: live needs real-time factor with headroom (below 0.5); recorded shows estimated finish time and warns above 1.0. Both are proposals, not evidence |
| Offline check | Runs the model in airplane mode or with network blocked and reports any network call | "Offline verified on this device" | Turns "documented" into "verified" for the user's build |
| Job timing | Stores the app's own turnaround per route | "Observed on your jobs" | Answers Fastest Transcription for cloud routes without AA data; stays local |

## C9. Machine-readable projection for the UI

The UI reads one file built from the catalogue and the no-AA results, never `results.json`. Proposed fields:

| Path | Type | Source | Note |
|---|---|---|---|
| `catalog_version`, `built_from.catalog_generated`, `built_from.scoring = "results-noaa.json"`, `built_from.aa_rows = false` | strings and flag | build | Shown as the as-of date |
| `models[].model_id`, `name`, `developer`, `version`, `openness` | strings | catalogue | Stable identifier from the catalogue |
| `models[].lifecycle.state`, `events[]`, `replacement_id`, `verified_on` | object | `lifecycle`, `deprecation_notes`, `routes[].verified_on` | Events parsed to dates |
| `models[].licence.weights`, `commercial_use`, `open_items[]` | object | `license_*`, C4.6 list | Drives G4 and G8 |
| `models[].modes.batch`, `streaming`, `live_speaker_labels` (0–6 or null) | object | `batch`, `streaming`, `attribution-stream.d` | |
| `models[].routes[]` | list | `routes`, price tables, `integration-cloud.d` | Price, conditions, retention, training, residency, BYOK |
| `models[].local` | object | `local.*` | Devices, disk, RAM, GPU memory, offline, network dependencies, telemetry |
| `models[].placement[board]` | object | `results-noaa.json` | Rank range, median, ranked count, primary tier, evidence families, confidence label, provisional reason |
| `models[].strengths[]`, `weaknesses[]` | list of {text, source_ids} | catalogue, scrubbed | Items without a source id are dropped |
| `models[].evidence[]` | list | `model-benchmarks.csv` without AA | Evaluator, dataset, metric, value, condition, tier, date, id |
| `presets[]` | list | this part | Preset id, lanes, board, gates, filters, order |

Build-time guards:

| Guard | Check | Reason |
|---|---|---|
| No AA rows | No benchmark row whose evaluator starts with "Artificial Analysis"; no id of such a row in any field | AA terms |
| No AA text | Scrub strings that mention "Artificial Analysis" or "AA" in `strengths`, `weaknesses`, `notes`, `long_form`, `diarization_notes`, `hallucination_notes`, `deprecation_notes` and route `price_notes` | 51 records carry AA text in model fields and 47 in route price notes; 22 of the 103 no-AA-ranked models are affected |
| Dates present | Every route and event has a date | Staleness |
| Conditions present | Every figure has dataset, metric, evaluator, date | Integrity rule 2 |
| Unknown preserved | `unknown` is never mapped to `false` or 0 | Spec §09 |
| Gate replay | Each preset's first card must pass G1–G8 in a unit check | Prevents a deprecated model becoming a pick |

## Limitations and open questions

- **No user research.** The disclosure layers, wording, group sizes and thresholds (staleness windows, self-test thresholds, position bands) are proposals. A usability study is outstanding.
- **No-AA is permitted, not independent.** Several leaders rest on vendor harnesses (AssemblyAI-run for cloud batch and multilingual; Picovoice for on-device live). The caveat labels reduce misreading but do not repair the evidence.
- **Cloud speed.** No preset can rank cloud APIs by batch speed without AA data; the app must time its own jobs, the protocol in 07c must be run, or AA's written consent obtained. Open question: whether to ask AA.
- **Rank ranges are weight sensitivity.** A narrow range such as 1–1 does not mean measurement certainty, so the top-group rule can under-state ties between models with thin evidence.
- **Boards differ in construction.** The cloud overall board mixes batch and streaming products; the noisy-meetings board measures one simulated far-field condition; Leaderboard F depends on one vendor harness for 13 of 20 models; the Gemini-based leader of cloud real-time uses references and a judge generated by Gemini (W10). Each preset inherits these.
- **Catalogue gaps affect fit.** RAM, GPU memory and speaker caps are mostly unknown; `local.devices` is free text and inclusive (08); the phone board ranks models whose device tags are server-only; Whisper large-v2 is ranked on the on-device overall and server boards but its record has no `local` block, so it has no disk, RAM or offline fields.
- **Free-text leakage.** Structured fields are safe to project; free-text catalogue fields are not, and scrubbing removes useful context from 51 records.
- **Counsel items.** Licence chips summarise vendor terms and are not legal advice; every cloud row is a counsel item (09b).
- **Open evidence items** listed in C4.6 remain unresolved; the UI states them and does not resolve them by assumption.
- **Results that look wrong, reported without change:** (1) the "Primary source" column in several `drafts/generated/lb-*.md` rows points at another model's page (for example Granite Speech 5.0 470M TurboCTC cites the Cohere Transcribe 2.0 card; Parakeet TDT 0.6B v2 and Phi-4-multimodal cite a Voxtral Small API URL; ElevenLabs Scribe v3 cites MOSS-Transcribe-Diarize); the URLs in C4.3 were chosen from the catalogue's `weights_url` or its first model-level documentation source instead; (2) the phone board ranks Parakeet TDT 0.6B v2 and Qwen3-ASR-0.6B although `local.devices` lists only server or GPU classes; (3) stress-set `speed-heavy` ranks exist for five desktop-board models that have no speed score, because stress ranks renormalise over the criteria a model has, so the Fastest Transcription gate requires a speed criterion explicitly.

## Sources used

**Data files (this repository):** `data/model-catalog.json`; `data/model-benchmarks.csv`; `data/source-registry.csv`; `data/scoring/results-noaa.json` and `results.json` (scoring run of 2026-12-14); `data/scoring/boards.json`; `data/scoring/wiring-decisions.md` (W1–W30, AA data terms); `data/scoring/derived-noaa/*.csv`; `data/scoring/tables/` (`price-cloud-batch.d`, `price-cloud-stream.d`, `integration-cloud.d`, `attribution-stream.d`, `language-coverage.d`).

**Wave-1 sections used for consistency:** 03a landscape; 03b cloud leaderboards; 04 local ASR; 05 streaming ASR; 06a diarization; 07b leaderboards E and F; 08 device compatibility; 09a pricing, BYOK and TCO; 09b licensing, security and privacy; 10a meeting audio.

**Source ids (through the sections above, not re-opened):** Artificial Analysis Data Platform Terms and website terms [S-WS03-040], [S-WS03-041]; Coval WildASR [S-WS03-026]; Pipecat [S-WS03-027]; AssemblyAI batch benchmark [S-WS03-031]; Picovoice benchmarks [S-WS03-012]; audit items WS08 COM-F07 and COM-F17, WS07 C13, WS05 NUM-09, WS06 COM-F16 (`workstreams/WS10-audit/`).
