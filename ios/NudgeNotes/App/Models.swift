import Foundation
import SwiftData

enum MeetingState: String, Codable {
    case recording
    case processing
    case ready

    var label: String {
        switch self {
        case .recording: return "Recording"
        case .processing: return "Processing"
        case .ready: return "Ready"
        }
    }
}

@Model
final class Meeting {
    var title: String
    var createdAt: Date
    var durationMs: Int
    var stateRaw: String
    var audioFileName: String?

    @Relationship(deleteRule: .cascade, inverse: \TranscriptSegment.meeting)
    var segments: [TranscriptSegment] = []

    @Relationship(deleteRule: .cascade, inverse: \NoteSection.meeting)
    var notes: [NoteSection] = []

    @Relationship(deleteRule: .cascade, inverse: \ActionItem.meeting)
    var actions: [ActionItem] = []

    @Relationship(deleteRule: .cascade, inverse: \Bookmark.meeting)
    var bookmarks: [Bookmark] = []

    @Relationship(deleteRule: .cascade, inverse: \Thought.meeting)
    var thoughts: [Thought] = []

    init(
        title: String,
        createdAt: Date = Date(),
        durationMs: Int = 0,
        state: MeetingState = .recording,
        audioFileName: String? = nil
    ) {
        self.title = title
        self.createdAt = createdAt
        self.durationMs = durationMs
        self.stateRaw = state.rawValue
        self.audioFileName = audioFileName
    }

    var state: MeetingState {
        get { MeetingState(rawValue: stateRaw) ?? .ready }
        set { stateRaw = newValue.rawValue }
    }

    var sortedSegments: [TranscriptSegment] {
        segments.sorted { $0.startMs < $1.startMs }
    }

    var sortedNotes: [NoteSection] {
        notes.sorted { $0.order < $1.order }
    }

    var openActions: [ActionItem] {
        actions.filter { !$0.isDone }
    }
}

@Model
final class TranscriptSegment {
    var speaker: String
    var text: String
    var startMs: Int
    var endMs: Int
    var meeting: Meeting?

    init(speaker: String, text: String, startMs: Int, endMs: Int, meeting: Meeting? = nil) {
        self.speaker = speaker
        self.text = text
        self.startMs = startMs
        self.endMs = endMs
        self.meeting = meeting
    }
}

@Model
final class NoteSection {
    var heading: String
    var text: String
    var order: Int
    var evidenceMs: Int?
    var meeting: Meeting?

    init(heading: String, text: String, order: Int, evidenceMs: Int? = nil, meeting: Meeting? = nil) {
        self.heading = heading
        self.text = text
        self.order = order
        self.evidenceMs = evidenceMs
        self.meeting = meeting
    }
}

@Model
final class ActionItem {
    var text: String
    var owner: String
    var dueDate: Date?
    var isDone: Bool
    var evidenceMs: Int?
    var meeting: Meeting?

    init(
        text: String,
        owner: String = "",
        dueDate: Date? = nil,
        isDone: Bool = false,
        evidenceMs: Int? = nil,
        meeting: Meeting? = nil
    ) {
        self.text = text
        self.owner = owner
        self.dueDate = dueDate
        self.isDone = isDone
        self.evidenceMs = evidenceMs
        self.meeting = meeting
    }
}

@Model
final class Bookmark {
    var startMs: Int
    var label: String
    var meeting: Meeting?

    init(startMs: Int, label: String, meeting: Meeting? = nil) {
        self.startMs = startMs
        self.label = label
        self.meeting = meeting
    }
}

@Model
final class Thought {
    var text: String
    var createdAt: Date
    var meeting: Meeting?

    init(text: String, createdAt: Date = Date(), meeting: Meeting? = nil) {
        self.text = text
        self.createdAt = createdAt
        self.meeting = meeting
    }
}

enum Clock {
    static func format(_ ms: Int) -> String {
        let total = max(0, ms) / 1000
        return String(format: "%d:%02d", total / 60, total % 60)
    }

    static func duration(_ ms: Int) -> String {
        let total = max(0, ms) / 1000
        if total < 60 { return "\(total) sec" }
        return String(format: "%d min %02d sec", total / 60, total % 60)
    }
}
