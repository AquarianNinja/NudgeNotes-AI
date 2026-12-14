import Foundation

// MARK: - STT Model Catalog (App Research Intelligence v-1.0, 2026-12-14)
//
// Source: "App Research Intelligence v-1.0/Speech-to-Text-intelligence" research vault
// (358 catalog records, 6,580 benchmark rows, 2,888 sources). All presets, position
// bands and evidence chips run on the no-AA results only; AA data is internal-use.
//
// Rules carried over from doc 10 Part C (model-selection UX):
// - Position bands ("Top group" / "Upper half" / "Lower half" / "Not ranked") replace
//   rank numbers: leader ranges overlap, ties are the normal case.
// - Every claim carries an evidence tier and who ran the test; "not measured" is a
//   state, never a zero.
// - Deprecated and preview models are never pickable; they stay visible with a
//   shutdown date and a replacement.
// - Moving audio off the device is always a consent event naming the provider.
// - Highest confidence any item reaches today is Medium; nothing has been measured
//   on the user's own meeting audio yet (on-device self-test required first).

/// Where a model runs and which lane it serves.
enum STTLane: String, Codable, CaseIterable {
    case cloudBatch      // "Cloud batch · runs on your provider"
    case cloudRealtime   // "Cloud real-time"
    case onDeviceBatch   // "On device · batch"
    case onDeviceLive    // "On device · live"
    case diarizer        // "Diarizers (pair with any ASR)"

    var label: String {
        switch self {
        case .cloudBatch: return "Cloud batch"
        case .cloudRealtime: return "Cloud real-time"
        case .onDeviceBatch: return "On device · batch"
        case .onDeviceLive: return "On device · live"
        case .diarizer: return "Diarizer"
        }
    }
}

/// Lifecycle state from the catalog. Deprecated/preview models are never pickable.
enum STTLifecycle: String, Codable {
    case ga
    case preview
    case deprecated

    var isPickable: Bool { self == .ga }

    var label: String {
        switch self {
        case .ga: return "GA"
        case .preview: return "Preview"
        case .deprecated: return "Deprecated"
        }
    }
}

/// Evidence tier + confidence as displayed on the model card.
struct STTEvidence: Equatable {
    let tierLine: String      // e.g. "Tier C · run by a competitor harness · one evaluator family"
    let confidence: String    // "Low" | "Medium" — nothing reaches High today
}

/// One speech-to-text model (or diarizer) from the research catalog.
struct STTModel: Identifiable, Equatable {
    let id: String
    let name: String
    let developer: String
    let license: String
    let lifecycle: STTLifecycle
    let band: String            // position band, never a rank number
    let board: String           // which no-AA leaderboard the band is from
    let evidence: STTEvidence
    let speakers: String        // built-in labels, cap, or "none — pair with a diarizer"
    let languages: String
    let codeSwitching: String   // "documented" | "unknown"
    let requirements: String    // disk size + device span, or "cloud only"
    let cost: String
    let privacy: String
    let watch: String
    let useCase: String
    let lane: STTLane
    let diskSizeMB: Int?        // nil for cloud-only models

    /// Device-fit gate (doc 10 C): gates on device class + disk; anything else is
    /// "unverified fit" until the on-device self-test confirms.
    func fits(diskFreeMB: Int, isPhoneLowTier: Bool) -> Bool {
        guard let mb = diskSizeMB else { return true } // cloud: no local gate
        guard diskFreeMB > mb + 256 else { return false }
        // Low-tier phones only fit the smallest credible engines.
        return !isPhoneLowTier || mb <= 260
    }
}

/// First entry question: where may audio go?
enum STTPrivacyChoice: String, CaseIterable {
    case deviceOnly   // "Only this device"
    case ownCloud     // "My cloud account" (BYOK)
    case perMeeting   // "Decide per meeting"

    var label: String {
        switch self {
        case .deviceOnly: return "Only this device"
        case .ownCloud: return "My cloud account"
        case .perMeeting: return "Decide per meeting"
        }
    }
}

/// Second entry question: live or recorded?
enum STTTimingChoice: String, CaseIterable {
    case live
    case recorded

    var label: String { self == .live ? "Live" : "Recorded" }
}

/// One of the 10 research presets (2 entry questions → presets → ≤3 cards per lane).
struct STTPreset: Identifiable, Equatable {
    let id: String
    let title: String
    let lane: STTLane
    let board: String
    let modelIDs: [String]   // ≤3 cards, shown as a group
    let note: String
}

// MARK: - Catalog data (hand-copied from data/model-catalog.json + 11-integration-roadmap.md)

enum STTModelCatalog {

    /// Release 1 "Integrate-now" + "Next-release" models (no-AA variant, 2026-12-14).
    static let models: [STTModel] = [
        // Cloud batch
        STTModel(id: "aai-stt-3.7", name: "AssemblyAI-STT-3.7", developer: "AssemblyAI",
                 license: "Proprietary · commercial ok", lifecycle: .ga,
                 band: "Top group", board: "Cloud batch (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier C · run by a competitor harness · one evaluator family",
                                       confidence: "Medium"),
                 speakers: "built in · cap 30 speakers", languages: "32 · auto-detect",
                 codeSwitching: "documented", requirements: "cloud only",
                 cost: "$0.23 per audio hour · list price as of 2026-12-14",
                 privacy: "Cloud · training on customer audio ON by default on the US endpoint · BYOK: controls sit in your account",
                 watch: "No zero-retention option for pre-recorded audio",
                 useCase: "Default managed batch engine · word timestamps + language detection in one request",
                 lane: .cloudBatch, diskSizeMB: nil),
        STTModel(id: "scribe-v2", name: "Scribe v2", developer: "ElevenLabs",
                 license: "Proprietary · commercial ok", lifecycle: .ga,
                 band: "Top group", board: "Cloud batch (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier C · run by a competitor harness · one evaluator family",
                                       confidence: "Medium"),
                 speakers: "built in · cap 32 speakers", languages: "90+ · multilingual lane leader",
                 codeSwitching: "documented", requirements: "cloud only",
                 cost: "$0.20 per audio hour · list price as of 2026-12-14",
                 privacy: "Cloud · self-serve defaults allow training on audio · BYOK supported",
                 watch: "Succeeded by Scribe v3 — stays available, no shutdown date",
                 useCase: "Resilience vendor · best above 10 speakers",
                 lane: .cloudBatch, diskSizeMB: nil),
        STTModel(id: "whisper-large-v3-turbo", name: "Whisper large-v3-turbo", developer: "OpenAI (open weights)",
                 license: "MIT", lifecycle: .ga,
                 band: "Upper half", board: "Cloud batch (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier A · independent leaderboard + vendor harness · 3 evaluator families",
                                       confidence: "Medium"),
                 speakers: "none — pair with a diarizer", languages: "99 tags",
                 codeSwitching: "unknown",
                 requirements: "cloud route or on-device (1,618 MB)",
                 cost: "$0.0308 per audio hour · Cloudflare Workers AI, as of 2026-12-14",
                 privacy: "Route-dependent · same weights run locally — one harness serves both lanes",
                 watch: "Accuracy depends on the host; budget route",
                 useCase: "Cheapest verified route · G1 value rank 1 in every weight draw",
                 lane: .cloudBatch, diskSizeMB: 1618),
        // Cloud real-time
        STTModel(id: "aai-stt-3.7-realtime", name: "AssemblyAI-STT-3.7-Realtime", developer: "AssemblyAI",
                 license: "Proprietary · commercial ok", lifecycle: .ga,
                 band: "Top group", board: "Cloud real-time (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier C · single evaluator family", confidence: "Medium"),
                 speakers: "live labels · cap 10 speakers", languages: "32 · one stream, auto-detect",
                 codeSwitching: "documented", requirements: "cloud only",
                 cost: "streaming · usage-based",
                 privacy: "Cloud · same training defaults as batch",
                 watch: "Most real-time leaders cannot label speakers live — this one can",
                 useCase: "The Integrate-now cloud live row (doc 11 §4)",
                 lane: .cloudRealtime, diskSizeMB: nil),
        // On device · batch
        STTModel(id: "moonshine-base", name: "Moonshine Base", developer: "Moonshine AI",
                 license: "MIT", lifecycle: .ga,
                 band: "Top group", board: "Local overall + phone (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier B · one simulated-quantisation study · one comparison group",
                                       confidence: "Low"),
                 speakers: "none — pair with a diarizer", languages: "English only",
                 codeSwitching: "unknown",
                 requirements: "246 MB · phone-low → apple-silicon",
                 cost: "no usage fee · offline inference documented",
                 privacy: "On device · audio and text never leave this iPhone · no account or API keys",
                 watch: "Ships as selectable until suites S1 and S2 run on meeting audio",
                 useCase: "Local batch leader for phones and laptops",
                 lane: .onDeviceBatch, diskSizeMB: 246),
        STTModel(id: "moonshine-tiny", name: "Moonshine Tiny", developer: "Moonshine AI",
                 license: "MIT", lifecycle: .ga,
                 band: "Top group", board: "Local overall + phone (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier B · one simulated-quantisation study · one comparison group",
                                       confidence: "Low"),
                 speakers: "none — pair with a diarizer", languages: "English only",
                 codeSwitching: "unknown",
                 requirements: "108 MB · phone-low → apple-silicon",
                 cost: "no usage fee · offline inference documented",
                 privacy: "On device · nothing leaves the device",
                 watch: "8-bit ONNX export is 50 MB — smaller footprints trade accuracy",
                 useCase: "Smallest credible on-device engine",
                 lane: .onDeviceBatch, diskSizeMB: 108),
        STTModel(id: "parakeet-tdt-0.6b-v3", name: "Parakeet TDT 0.6B v3", developer: "NVIDIA (open weights)",
                 license: "CC-BY-4.0", lifecycle: .ga,
                 band: "Upper half", board: "Desktop / server local (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier B · vendor + independent runs", confidence: "Medium"),
                 speakers: "none — pair with a diarizer", languages: "25 European languages",
                 codeSwitching: "unknown",
                 requirements: "2,508 MB · phone-flagship → server",
                 cost: "no usage fee",
                 privacy: "On device · Core ML builds exist for Apple silicon",
                 watch: "Next-release on phones until device evidence lands",
                 useCase: "Multilingual local batch for Apple silicon and desktop",
                 lane: .onDeviceBatch, diskSizeMB: 2508),
        // On device · live
        STTModel(id: "moonshine-streaming", name: "Moonshine Streaming", developer: "Moonshine AI",
                 license: "MIT", lifecycle: .ga,
                 band: "Top group", board: "Local real-time C2 (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier C · single vendor-run benchmark", confidence: "Low"),
                 speakers: "none — no local live speaker labels exist",
                 languages: "English (es/de/ja variants 2026-08)",
                 codeSwitching: "unknown",
                 requirements: "Tiny 178 MB · Small 562 MB · Medium 1,065 MB",
                 cost: "no usage fee",
                 privacy: "On device · disable default-on telemetry flags for no-egress builds",
                 watch: "The local live row — English only until evidence widens",
                 useCase: "Only ranked local streaming family (7 ranked, 3 short of target)",
                 lane: .onDeviceLive, diskSizeMB: 178),
        // Diarizers
        STTModel(id: "nemotron-3-diarization", name: "Nemotron 3 Diarization", developer: "NVIDIA",
                 license: "OpenMDW-1.1", lifecycle: .ga,
                 band: "Top group", board: "Diarization (no-AA) · rank 1 under every weight set",
                 evidence: STTEvidence(tierLine: "Tier B/C · runs by NVIDIA and Argmax", confidence: "Medium"),
                 speakers: "diarizer · cap 8 speakers · overlap documented, never measured",
                 languages: "language-agnostic",
                 codeSwitching: "unknown",
                 requirements: "desktop + apple-silicon (Core ML ports)",
                 cost: "no usage fee",
                 privacy: "On device",
                 watch: "Every ASR+diarizer pairing is a proposed architecture until gate V5 runs",
                 useCase: "Diarization leader — selectable, not yet \"recommended\"",
                 lane: .diarizer, diskSizeMB: nil),
        STTModel(id: "pyannote-community-1", name: "pyannote community-1", developer: "pyannote",
                 license: "CC-BY-4.0", lifecycle: .ga,
                 band: "Upper half", board: "Diarization (no-AA)",
                 evidence: STTEvidence(tierLine: "Tier B · challenge baselines + vendor runs", confidence: "Medium"),
                 speakers: "diarizer · no documented speaker cap",
                 languages: "language-agnostic · en/zh benchmarked",
                 codeSwitching: "unknown",
                 requirements: "laptop → server",
                 cost: "no usage fee",
                 privacy: "On device",
                 watch: "Commercial Precision-3 tier held for terms review",
                 useCase: "Second selectable diarizer for resilience",
                 lane: .diarizer, diskSizeMB: nil)
    ]

    /// Lifecycle rule shown on every picker surface (doc 10 C1.1 #7).
    static let lifecycleRule =
        "Deprecated and preview models are never picked — they stay visible with a date and a replacement."

    /// Shutdown notice carried from the catalog (as-of 2026-12-14).
    static let deprecatedNotice =
        "OpenAI whisper-1 / gpt-4o-transcribe family shuts down 2027-02-26 — replacement: keep Whisper weights via open routes. Soniox v5 was removed 2026-12-15."

    /// The 10 research presets, no-AA only.
    static let presets: [STTPreset] = [
        STTPreset(id: "overall", title: "Best Overall", lane: .cloudBatch,
                  board: "O · overall production (no-AA)",
                  modelIDs: ["aai-stt-3.7", "scribe-v2", "whisper-large-v3-turbo"],
                  note: "Top group of 6 on the no-AA overall board — shown as a group, never as ranks."),
        STTPreset(id: "accuracy", title: "Maximum Accuracy", lane: .cloudBatch,
                  board: "accuracy-heavy composite",
                  modelIDs: ["aai-stt-3.7", "scribe-v2"],
                  note: "Accuracy sub-scores are not comparable across test sets; this preset uses the accuracy-heavy composite and says so."),
        STTPreset(id: "cost", title: "Lowest Cost", lane: .cloudBatch,
                  board: "G1 · cloud value (no-AA)",
                  modelIDs: ["whisper-large-v3-turbo", "scribe-v2", "aai-stt-3.7"],
                  note: "G1 rank 1 in every weight draw at $0.0308/h — no diarization; pair with one."),
        STTPreset(id: "live", title: "Best for Live Meetings", lane: .cloudRealtime,
                  board: "C1 · cloud real-time (no-AA)",
                  modelIDs: ["aai-stt-3.7-realtime"],
                  note: "The live leaders form a cluster, not an order; most cannot label speakers live. This one can (cap 10)."),
        STTPreset(id: "noisy", title: "Best for Noisy Audio", lane: .cloudBatch,
                  board: "E · noisy meetings",
                  modelIDs: ["aai-stt-3.7", "scribe-v2"],
                  note: "One simulated far-field condition — shipped with a caveat, as the research requires."),
        STTPreset(id: "langs", title: "Best Multiple Languages", lane: .cloudBatch,
                  board: "F · multilingual (no-AA)",
                  modelIDs: ["scribe-v2", "aai-stt-3.7"],
                  note: "Scribe v2 is F rank 1 with and without AA. 13 of 20 ranked models rest on one vendor harness."),
        STTPreset(id: "diar", title: "Best Speaker Diarization", lane: .diarizer,
                  board: "D · diarization (no-AA)",
                  modelIDs: ["nemotron-3-diarization", "pyannote-community-1"],
                  note: "Nemotron 3 is rank 1 under every weight set. Live speaker labels stay weak — pair ASR with a diarizer."),
        STTPreset(id: "offline", title: "Fully Offline", lane: .onDeviceBatch,
                  board: "B · local overall (no-AA)",
                  modelIDs: ["moonshine-base", "moonshine-tiny", "parakeet-tdt-0.6b-v3"],
                  note: "Nothing leaves the device. Audio and text stay on this iPhone."),
        STTPreset(id: "fast", title: "Fastest on this device", lane: .onDeviceBatch,
                  board: "speed exists on-device only",
                  modelIDs: ["moonshine-tiny", "moonshine-base"],
                  note: "Cloud speed cannot be answered without AA — this preset is on-device only."),
        STTPreset(id: "fit", title: "Recommended for My Device", lane: .onDeviceBatch,
                  board: "device class + disk gate",
                  modelIDs: ["moonshine-base", "moonshine-tiny"],
                  note: "Gates on device class and disk, marks the rest \"unverified fit\", confirms with an on-device self-test.")
    ]

    /// Defaults per the research Release 1 build order (doc 11 §4).
    static let defaultBatchModelID = "aai-stt-3.7"
    static let defaultLiveModelID = "aai-stt-3.7-realtime"
    static let defaultLocalModelID = "moonshine-base"
    static let defaultDiarizerID = "nemotron-3-diarization"

    static func model(id: String) -> STTModel? {
        models.first { $0.id == id }
    }

    /// Models for a preset lane, ≤3 cards, pickable only when GA.
    static func cards(for preset: STTPreset) -> [STTModel] {
        preset.modelIDs.compactMap { model(id: $0) }.filter { $0.lifecycle.isPickable }
    }

    /// Capture intelligence from Part A — applies to any engine choice.
    static let captureNotes: [String] = [
        "Raw audio is the default — denoising worsened word accuracy in 40 of 40 research tests.",
        "VAD-gated chunking is on: long silences are never sent to the model alone (61.9% hallucination on silence).",
        "Voice Isolation may suppress the loudspeaker voice — meeting-unsafe; keep Standard mic mode for calls.",
        "All-party consent is a required step on every capture route.",
        "No same-device call capture for third-party apps; iOS Local Capture imports go through a consent step."
    ]
}
