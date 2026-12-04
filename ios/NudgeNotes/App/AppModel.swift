import Foundation
import SwiftData

/// Owns the recorder and the operations behind the recorded decisions.
@MainActor
final class AppModel: ObservableObject {
    let recorder = RecorderEngine()

    var consentConfirmed = false

    // MARK: Recording

    func urlForAudio(named name: String) -> URL {
        let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        return directory.appendingPathComponent(name)
    }

    func newAudioFileName() -> String {
        let stamp = Int(Date().timeIntervalSince1970)
        return "meeting-\(stamp).m4a"
    }

    /// APP07-F016: nothing is captured before consent is confirmed in the dialog.
    func canBeginRecording() -> Bool {
        consentConfirmed && !recorder.isRecording
    }

    /// APP01-F007: stop hands the meeting to processing; audio is already on the device.
    func finishRecording(meeting: Meeting) {
        recorder.stop()
        meeting.durationMs = recorder.elapsedMs
        meeting.state = .processing
        meeting.processingStatus = .pending
        meeting.uploadStatus = .savedOffline
        meeting.notesStatus = .none
        meeting.processingPercent = 0
        meeting.audioFileName = outputFileNameIfWritten()
    }

    /// APP07-F060.1: short recordings ask Keep or Discard instead of saving silently.
    static func needsShortRecordingPrompt(durationMs: Int) -> Bool {
        durationMs > 0 && durationMs < 30_000
    }

    private func outputFileNameIfWritten() -> String? {
        guard let url = recorder.outputURL,
              FileManager.default.fileExists(atPath: url.path) else { return nil }
        return url.lastPathComponent
    }

    // MARK: Speakers (APP01-F017, F017.1, F017.2)

    enum RenameScope: String, CaseIterable {
        case thisLine
        case thisMeeting
        case everywhere

        var label: String {
            switch self {
            case .thisLine: return "This line only"
            case .thisMeeting: return "This meeting"
            case .everywhere: return "Everywhere"
            }
        }
    }

    /// Display-label-only rename on a stable speaker ID. Never reassigns actions.
    static func renameSpeaker(context: ModelContext, meeting: Meeting, speakerID: String, to newLabel: String, scope: RenameScope) {
        func apply(_ segments: [TranscriptSegment]) {
            for segment in segments where segment.speakerID == speakerID {
                segment.speaker = newLabel
            }
        }
        switch scope {
        case .thisLine:
            break
        case .thisMeeting:
            apply(meeting.segments)
        case .everywhere:
            let descriptor = FetchDescriptor<TranscriptSegment>()
            let all = (try? context.fetch(descriptor)) ?? []
            apply(all)
        }
    }

    // MARK: Titles (APP07-F045)

    /// AI title applies ONLY when the current title is a fallback, otherwise it is a suggestion.
    static func autoTitleProposal(current: Meeting) -> String {
        let transcript = current.sortedSegments.map(\.text).joined(separator: " ")
        let words = transcript.split(separator: " ").prefix(6).joined(separator: " ")
        return words.isEmpty ? current.title : words.capitalized
    }

    static func shouldAutoApplyAITitle(_ meeting: Meeting) -> Bool {
        meeting.titleSource == .fallback
    }

    // MARK: Search (APP07-F047, APP02-F020)

    struct SearchResult: Identifiable {
        let id = UUID()
        let meeting: Meeting
        let excerpt: String
        let atMs: Int?
    }

    static func search(_ query: String, in meetings: [Meeting], source: MeetingSource?) -> [SearchResult] {
        let trimmed = query.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return [] }
        var results: [SearchResult] = []
        for meeting in meetings where !meeting.isDiscarded {
            if let source, meeting.source != source { continue }
            if meeting.title.localizedCaseInsensitiveContains(trimmed) {
                results.append(SearchResult(meeting: meeting, excerpt: meeting.title, atMs: nil))
            }
            for note in meeting.notes where note.text.localizedCaseInsensitiveContains(trimmed) {
                results.append(SearchResult(meeting: meeting, excerpt: note.text, atMs: note.evidenceMs))
            }
            for segment in meeting.segments where segment.text.localizedCaseInsensitiveContains(trimmed) {
                results.append(SearchResult(meeting: meeting, excerpt: segment.text, atMs: segment.startMs))
            }
        }
        return Array(results.prefix(50))
    }

    // MARK: Action Center (APP01-F052)

    struct ActionGroup {
        let kind: ActionKind
        let items: [ActionItem]
    }

    static func groupByKind(_ actions: [ActionItem]) -> [ActionGroup] {
        ActionKind.allCases.compactMap { kind in
            let items = actions
                .filter { $0.kind == kind && $0.status != .dismissed }
                .sorted { $0.text < $1.text }
            return items.isEmpty ? nil : ActionGroup(kind: kind, items: items)
        }
    }

    /// APP01-F052 "My Attention Required": questions, clarifications, approvals, pending responses.
    static func needsMyAttention(_ actions: [ActionItem]) -> [ActionItem] {
        actions.filter { $0.status == .needsReview || $0.status == .pendingResponse }
    }

    /// S-006 grouping used by the Action Center.
    static func groupActions(_ actions: [ActionItem]) -> (open: [ActionItem], done: [ActionItem]) {
        let sorted = actions.sorted { $0.text < $1.text }
        return (sorted.filter { !$0.isDone }, sorted.filter { $0.isDone })
    }

    // MARK: Clean-up (APP01-F028/F029/F030/F034)

    static func applyReplacements(_ text: String, rules: [ReplacementRule]) -> String {
        var result = text
        for rule in rules {
            if rule.isPattern {
                guard let regex = try? NSRegularExpression(pattern: rule.find) else { continue }
                let range = NSRange(result.startIndex..<result.endIndex, in: result)
                result = regex.stringByReplacingMatches(in: result, range: range, withTemplate: rule.replaceWith)
            } else {
                for variant in rule.find.split(separator: "|") {
                    result = result.replacingOccurrences(
                        of: String(variant),
                        with: rule.replaceWith,
                        options: .caseInsensitive
                    )
                }
            }
        }
        return result
    }

    // MARK: Export copy (APP01-F023.1)

    static func meetingMarkdown(_ meeting: Meeting, includeThoughts: Bool) -> String {
        var lines: [String] = ["# \(meeting.title)", ""]
        lines.append("\(meeting.createdAt.formatted(date: .long, time: .shortened)) · \(Clock.duration(meeting.durationMs))")
        lines.append("")
        let eligibleNotes = meeting.sortedNotes.filter { includeThoughts || !$0.isPersonal }
        if !eligibleNotes.isEmpty {
            lines.append("## Notes")
            for note in eligibleNotes {
                lines.append("### \(note.heading)")
                lines.append(note.text)
                lines.append("")
            }
        }
        if !meeting.sortedSegments.isEmpty {
            lines.append("## Transcript")
            for segment in meeting.sortedSegments {
                lines.append("**\(segment.speaker)** (\(Clock.format(segment.startMs))): \(segment.text)")
            }
            lines.append("")
        }
        if !meeting.bookmarks.isEmpty {
            lines.append("## Key moments")
            for bookmark in meeting.bookmarks.sorted(by: { $0.startMs < $1.startMs }) {
                lines.append("- \(Clock.format(bookmark.startMs)) \(bookmark.label)")
            }
        }
        return lines.joined(separator: "\n")
    }

    // MARK: Sample data

    /// Sample data for snapshots and first-run demo. Everything it creates is
    /// also creatable in the app (record, rename, import, categorise).
    @discardableResult
    func seedSampleData(context: ModelContext) -> Meeting {
        let meeting = Meeting(
            title: "Product sync",
            createdAt: Date().addingTimeInterval(-3600),
            durationMs: 1_512_000,
            state: .ready,
            titleSource: .user
        )
        meeting.processingStatus = .completed
        meeting.notesStatus = .notesReady
        meeting.processingPercent = 100
        context.insert(meeting)

        let lines: [(String, String, String, Int, Int)] = [
            ("spk-1", "Maya", "We ship the mobile recorder behind a consent dialog, no exceptions.", 4_000, 12_500),
            ("spk-2", "Tom", "The level meter should update ten times a second.", 15_000, 21_000),
            ("spk-1", "Maya", "Decision: version one records locally and never uploads audio.", 25_000, 38_500),
            ("spk-2", "Tom", "I will draft the Action Center grouping rules this week.", 40_000, 52_000),
            ("spk-1", "Maya", "If the transcript is missing, the note says Not established.", 56_000, 66_500),
        ]
        for (id, speaker, text, start, end) in lines {
            context.insert(TranscriptSegment(speakerID: id, speaker: speaker, text: text, startMs: start, endMs: end, meeting: meeting))
        }

        let notes: [(String, String, Int, Int?, Bool)] = [
            ("Decisions", "Version one records locally and never uploads audio.", 0, 25_000, false),
            ("Next steps", "Draft the Action Center grouping rules.", 1, 40_000, false),
            ("Open questions", "Where the consent wording version is stored.", 2, nil, false),
            ("My private summary", "Personal note: follow up with Maya on wording.", 3, nil, true),
        ]
        for (heading, text, order, evidence, personal) in notes {
            context.insert(NoteSection(heading: heading, text: text, order: order, evidenceMs: evidence, isPersonal: personal, meeting: meeting))
        }

        context.insert(ActionItem(
            text: "Draft Action Center grouping rules",
            owner: "Tom",
            dueDate: Calendar.current.date(byAdding: .day, value: 3, to: Date()),
            kind: .action,
            status: .pendingResponse,
            evidenceMs: 40_000,
            meeting: meeting
        ))
        context.insert(ActionItem(
            text: "Confirm consent wording version",
            owner: "Maya",
            dueDate: Calendar.current.date(byAdding: .day, value: 1, to: Date()),
            kind: .approval,
            status: .needsReview,
            evidenceMs: 4_000,
            meeting: meeting
        ))
        context.insert(ActionItem(
            text: "Who owns the upload retry budget?",
            kind: .question,
            status: .needsReview,
            meeting: meeting
        ))
        context.insert(Bookmark(startMs: 25_000, label: "Decision: local only", meeting: meeting))
        context.insert(Thought(text: "Check whether the meter needs smoothing.", meeting: meeting))
        context.insert(Thought(text: "Ideas for the Office Diary launch post.", category: "Writing", isFavorite: true))
        context.insert(TranscriptVersion(name: "Live transcript", engine: "On-device · Parakeet V2", isActive: true, meeting: meeting))
        context.insert(PhotoMoment(atMs: 25_000, note: "Whiteboard after the decision", meeting: meeting))

        let imported = Meeting(
            title: "Board call recording",
            createdAt: Date().addingTimeInterval(-86_400),
            durationMs: 3_600_000,
            state: .ready,
            audioFileName: nil,
            source: .importedFile
        )
        imported.processingStatus = .generatingNotes
        imported.notesStatus = .transcriptReady
        imported.processingPercent = 62
        context.insert(imported)

        let offline = Meeting(
            title: "Site visit notes",
            createdAt: Date().addingTimeInterval(-7_200),
            durationMs: 480_000,
            state: .processing,
            source: .watch
        )
        offline.processingStatus = .pending
        offline.uploadStatus = .waitingForConnection
        offline.notesStatus = .none
        offline.processingPercent = 0
        context.insert(offline)

        let failed = Meeting(
            title: "Vendor call",
            createdAt: Date().addingTimeInterval(-172_800),
            durationMs: 900_000,
            state: .processing
        )
        failed.processingStatus = .failed
        failed.processingPercent = 30
        context.insert(failed)

        context.insert(DictionaryEntry(term: "Parakeet", category: "Engineering", isLearned: true))
        context.insert(ReplacementRule(find: "nudge notes", replaceWith: "Nudge Notes"))
        return meeting
    }
}
