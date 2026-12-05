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

    // UF-02 R1 NanoBot catalogue; every bot reuses an existing engine (CS-18).
    static let nanoBotCatalogue: [NanoBotDescriptor] = [
        NanoBotDescriptor(id: "knowledge", name: "KnowledgeBot", blurb: "Answers from your library", engine: "Retrieval and Answer service"),
        NanoBotDescriptor(id: "summary", name: "SummaryBot", blurb: "Summarises threads and meetings", engine: "Drafting service"),
        NanoBotDescriptor(id: "action", name: "ActionBot", blurb: "Turns chat into Action Center items", engine: "Action extraction"),
        NanoBotDescriptor(id: "mindnote", name: "MindNoteBot", blurb: "Drafts a mind map from a meeting", engine: "MindNote service"),
        NanoBotDescriptor(id: "requirements", name: "RequirementsBot", blurb: "Collects requirements from discussion", engine: "Drafting service"),
        NanoBotDescriptor(id: "decision", name: "DecisionBot", blurb: "Tracks decisions made in chat", engine: "Action extraction"),
        NanoBotDescriptor(id: "followup", name: "FollowUpBot", blurb: "Suggests follow-ups with owners", engine: "Action extraction"),
        NanoBotDescriptor(id: "delegate", name: "MeetingDelegateBot", blurb: "Attends a meeting on your behalf", engine: "Meeting bot service"),
        NanoBotDescriptor(id: "privacy", name: "PrivacyBot", blurb: "Explains who can see what", engine: "Access policy engine"),
    ]

    // UF-02: each NanoBot shows which account/budget pays for its calls.
    static let botBudgetSources = ["Pro plan", "Your API key (BYOK)", "Approved workspace budget"]

    // UF-02 audience rule shown wherever bots appear.
    static let chatAudienceRule = "NanoBots respond only when messaged directly or @mentioned, and reveal only what everyone in this chat may see."

    // APP07-F032/F033: sharing meeting content into chat; summary-only is suggested.
    static let chatShareOptions = ["Summary only (suggested)", "Notes", "Full meeting"]
}

struct NanoBotDescriptor: Identifiable, Hashable {
    let id: String
    let name: String
    let blurb: String
    let engine: String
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
