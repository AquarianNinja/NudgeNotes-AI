# Part A: Real-world meeting audio considerations (deliverable 16)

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
