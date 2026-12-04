import Foundation

// Recorded R1 decisions from MASTER_PRODUCT_DECISIONS v-4.0.md, as UI data.
enum Decisions {
    // APP01-F001 model catalogue; APP01-F002 per-meeting choice; C-07 on-device or cloud.
    static let modelCatalogue: [TranscriptionModel] = [
        TranscriptionModel(id: "parakeet-v2", name: "On-device · Parakeet V2", accuracy: 4, speed: 5, isOnDevice: true, isEnglishOnly: true),
        TranscriptionModel(id: "whisper-cloud", name: "Cloud · Whisper large", accuracy: 5, speed: 3, isOnDevice: false, isEnglishOnly: false),
        TranscriptionModel(id: "chirp", name: "Cloud · Google Chirp", accuracy: 5, speed: 4, isOnDevice: false, isEnglishOnly: false),
    ]

    // APP01-F004 Local Only Mode covers this capability set; defaults, overridable per meeting.
    static let localOnlyCapabilities = [
        "Transcription", "Live transcription", "AI meeting notes",
        "Speaker identification", "AI titles", "Search indexing",
    ]

    // APP01-F023 export formats (R1 set).
    static let audioFormats = ["Original", "MP3", "WAV", "M4A", "FLAC"]
    static let transcriptFormats = ["PDF", "DOCX", "TXT", "Markdown", "CSV", "JSON", "SRT", "VTT", "XLSX"]
    static let notesFormats = ["PDF", "DOCX", "TXT", "Markdown", "HTML"]

    // APP01-F011 vocabulary categories, each with a toggle.
    static let dictionaryCategories = ["Engineering", "Finance", "Legal", "Medical", "Sales"]

    // APP01-F061 feedback profiles.
    static let feedbackProfiles = ["Silent", "Haptics only", "Sounds only", "Sounds + haptics"]

    // APP01-F007.3 upload preferences; Wi-Fi Only recommended.
    static let uploadPreferences = ["Wi-Fi Only (recommended)", "Wi-Fi and Mobile Data", "Manual Upload Only"]

    // APP01-F022 / APP01-F039 note templates; checklist scorecards from APP06-F002.
    static let noteTemplates = ["Standard summary", "Decisions and actions", "Client call", "Interview", "Standup", "Checklist scorecard", "Detailed report", "Blank"]

    // APP07-F031 default link visibility.
    static let linkVisibilityOptions = ["Only people invited (default)", "Anyone with the link (summary only)"]

    // APP07-F047 search modes.
    static let searchModes = ["Exact", "Approximate"]
}

struct TranscriptionModel: Identifiable, Hashable {
    let id: String
    let name: String
    let accuracy: Int
    let speed: Int
    let isOnDevice: Bool
    let isEnglishOnly: Bool

    // APP01-F001: plain labels based on the catalogue.
    var ratingLabel: String {
        let kind = isOnDevice ? "On-device" : "Cloud"
        let accuracyWord = accuracy >= 5 ? "Most accurate" : accuracy >= 4 ? "Accurate" : "Fast"
        return "\(accuracyWord) · \(kind)"
    }
}
