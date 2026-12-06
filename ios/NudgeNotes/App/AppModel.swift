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

    // MARK: MindNote (UF-01 R1)

    /// UF-01: branches come from non-personal note sections only; My Thoughts
    /// and other personal sections are never part of the mind map. `index` is
    /// the stable position within the non-personal sections, used by pins.
    static func mindNoteBranches(_ meeting: Meeting) -> [(index: Int, title: String, bullets: [String], pinned: Bool)] {
        let eligible = meeting.sortedNotes.filter { !$0.isPersonal }
        var branches: [(index: Int, title: String, bullets: [String], pinned: Bool)] = []
        for (offset, note) in eligible.enumerated() {
            let bullets = note.text
                .split(separator: "\n")
                .map { $0.trimmingCharacters(in: .whitespaces) }
                .filter { !$0.isEmpty }
            branches.append((offset, note.heading, bullets, meeting.pins.contains(offset)))
        }
        return branches.sorted { $0.pinned && !$1.pinned }
    }

    // MARK: Multi-meeting reports (APP12-F001)

    /// APP12-F001: combine several meetings into one on-device report.
    /// Personal note sections are never included; action bullets are grouped
    /// by owner ("Owner — task" lines) with their source meeting.
    static func multiMeetingReport(_ meetings: [Meeting]) -> String {
        var lines: [String] = ["# Multi-meeting report", ""]
        let ordered = meetings.sorted { $0.createdAt < $1.createdAt }
        for meeting in ordered {
            lines.append("## \(meeting.title)")
            lines.append("\(meeting.createdAt.formatted(date: .long, time: .shortened)) · \(Clock.duration(meeting.durationMs))")
            if let summary = meeting.sortedNotes.first(where: { !$0.isPersonal && $0.heading.lowercased() == "summary" }) {
                lines.append(summary.text)
            }
            lines.append("")
        }
        var byOwner: [String: [String]] = [:]
        for meeting in ordered {
            let actionNotes = meeting.sortedNotes.filter { !$0.isPersonal && $0.heading.lowercased() == "action items" }
            for note in actionNotes {
                for raw in note.text.split(separator: "\n") {
                    var text = String(raw).trimmingCharacters(in: .whitespaces)
                    if text.hasPrefix("•") {
                        text = String(text.dropFirst()).trimmingCharacters(in: .whitespaces)
                    }
                    guard !text.isEmpty else { continue }
                    let owner: String
                    if let range = text.range(of: " — ") {
                        owner = String(text[..<range.lowerBound]).trimmingCharacters(in: .whitespaces)
                        text = String(text[range.upperBound...]).trimmingCharacters(in: .whitespaces)
                    } else {
                        owner = "Unassigned"
                    }
                    byOwner[owner, default: []].append("\(text) (from \(meeting.title))")
                }
            }
        }
        if !byOwner.isEmpty {
            lines.append("## Action items by owner")
            for owner in byOwner.keys.sorted() {
                lines.append("### \(owner)")
                for item in byOwner[owner] ?? [] {
                    lines.append("- \(item)")
                }
                lines.append("")
            }
        }
        lines.append("_My Thoughts and personal notes are never included in a report (APP12-F001)._")
        return lines.joined(separator: "\n")
    }

    // MARK: Infographics (APP13-F002)

    /// APP13-F002: talk-time shares per speaker, computed on device from the
    /// transcript. Percentages are rounded like the prototype, so the total
    /// may drift slightly from 100.
    static func talkTimeShares(_ meeting: Meeting) -> [(name: String, percent: Int)] {
        var bySpeaker: [String: Int] = [:]
        for segment in meeting.sortedSegments {
            bySpeaker[segment.speaker, default: 0] += segment.text.count
        }
        let total = bySpeaker.values.reduce(0, +)
        guard total > 0 else { return [] }
        return bySpeaker
            .map { (name: $0.key, percent: Int((Double($0.value) / Double(total) * 100).rounded())) }
            .sorted { $0.percent > $1.percent }
    }

    /// APP13-F002: owners parsed from "Owner — task" action bullets.
    static func actionOwners(_ meeting: Meeting) -> [(owner: String, task: String)] {
        let actionNotes = meeting.sortedNotes.filter { !$0.isPersonal && $0.heading.lowercased() == "action items" }
        var owners: [(owner: String, task: String)] = []
        for note in actionNotes {
            for raw in note.text.split(separator: "\n") {
                var text = String(raw).trimmingCharacters(in: .whitespaces)
                if text.hasPrefix("\u{2022}") {
                    text = String(text.dropFirst()).trimmingCharacters(in: .whitespaces)
                }
                guard !text.isEmpty else { continue }
                if let range = text.range(of: " — ") {
                    owners.append((String(text[..<range.lowerBound]).trimmingCharacters(in: .whitespaces),
                                   String(text[range.upperBound...]).trimmingCharacters(in: .whitespaces)))
                } else {
                    owners.append(("Unassigned", text))
                }
            }
        }
        return owners
    }

    // MARK: Migration Studio (APP07-F051)

    /// APP07-F051: import plan preview. Otter and Granola export files first;
    /// imports are private by default, duplicate-safe and resumable, and every
    /// imported meeting keeps its source label.
    static func migrationPreview(source: String, includeTranscripts: Bool, includeTags: Bool, localOnly: Bool) -> String {
        var items = ["meetings & notes"]
        if includeTranscripts { items.append("full transcripts") }
        if includeTags { items.append("tags & folders") }
        let privacy = localOnly ? " Local Only — nothing leaves the device." : ""
        return "Importing \(items.joined(separator: ", ")) from \(source). Private by default.\(privacy) " +
            "Duplicate-safe and resumable; every imported meeting keeps its source label (APP07-F051)."
    }

    // MARK: Scheduler and booking (APP10-F003)

    /// APP10-F003: a slot is bookable when it respects the minimum notice and
    /// falls inside working hours. Invitees see free/busy only, never contents.
    static func isBookable(_ slot: Date, now: Date, minNoticeMinutes: Int, workingHours: ClosedRange<Int>, calendar: Calendar = .current) -> Bool {
        guard slot.timeIntervalSince(now) >= TimeInterval(minNoticeMinutes * 60) else { return false }
        return workingHours.contains(calendar.component(.hour, from: slot))
    }

    /// APP10-F003: candidate slots for the next N days inside working hours.
    static func bookingSlots(from now: Date, days: Int, hours: [Int], calendar: Calendar = .current) -> [Date] {
        var slots: [Date] = []
        for offset in 0..<max(0, days) {
            let day = calendar.date(byAdding: .day, value: offset, to: calendar.startOfDay(for: now))
            for hour in hours.sorted() {
                var components = calendar.dateComponents([.year, .month, .day], from: day)
                components.hour = hour
                if let slot = calendar.date(from: components) {
                    slots.append(slot)
                }
            }
        }
        return slots
    }

    // MARK: Upcoming list and Bot Center (APP07-F017.2, APP07-F017.4)

    /// APP07-F017.4: specific failure causes; one alert per meeting per cause.
    static let botFailureCauses = [
        "Not admitted from the room",
        "Organisation blocks bots",
        "Invalid meeting link",
        "Insufficient credits",
        "Calendar expired",
        "Platform unsupported"
    ]

    /// APP07-F017.2: the Coming up list spans today plus the next days.
    static func upcomingDays(from date: Date, count: Int = 5, calendar: Calendar = .current) -> [Date] {
        (0..<max(0, count)).compactMap {
            calendar.date(byAdding: .day, value: $0, to: calendar.startOfDay(for: date))
        }
    }

    /// APP07-F017.2: delegation instructions guide focus; they never authorise
    /// the bot, and a scheduling clash never authorises it by itself.
    static func delegationAuthorises(instructions: String?) -> Bool { false }

    // MARK: Sensitive Content Redaction Studio (APP05-F003, APP05-F003.1)

    /// APP05-F003: every surface the redaction covers, immediately.
    static let redactionImpactSurfaces = [
        "Transcript (all versions)", "Audio", "Notes", "MindNote", "AI chats",
        "Search index", "NanoBots", "Action Center", "Recipients & web viewer", "Exports"
    ]

    /// APP05-F003.1: optional, unconfirmed suggestions for credentials, IDs and
    /// financial details. Suggestions never delete anything by themselves.
    static func aiSensitiveSuggestions(_ text: String) -> [String] {
        let patterns = ["sk-[A-Za-z0-9]{8,}", "\\b\\d{4}[ -]\\d{4}[ -]\\d{4}\\b"]
        var found: [String] = []
        for pattern in patterns {
            guard let regex = try? NSRegularExpression(pattern: pattern) else { continue }
            let range = NSRange(text.startIndex..<text.endIndex, in: text)
            regex.enumerateMatches(in: text, range: range) { match, _, _ in
                guard let match, let r = Range(match.range, in: text) else { return }
                let snippet = String(text[r])
                if !found.contains(snippet) { found.append(snippet) }
            }
        }
        return found
    }

    // MARK: Audio Enhancement (APP09-F001) and recap passwords (APP08-F002)

    /// APP09-F001: health assessment; enhancement may be skipped entirely and
    /// the original is always kept.
    static func audioHealthAssessment(noisePercent: Int, echoPercent: Int, loudnessPercent: Int) -> (score: Int, issues: [String]) {
        var issues: [String] = []
        if noisePercent >= 50 { issues.append("Moderate to strong noise") } else if noisePercent >= 30 { issues.append("Some noise") }
        if echoPercent >= 30 { issues.append("Mild to strong reverb") }
        if loudnessPercent >= 30 { issues.append("Uneven loudness") }
        let score = max(0, min(100, 100 - noisePercent / 2 - echoPercent / 3 - loudnessPercent / 3))
        return (score, issues)
    }

    /// APP08-F002: 5 wrong attempts lock the link; a correct password before
    /// that is accepted. Public links never unlock more than summary-only.
    static let recapMaxWrongAttempts = 5

    static func recapLinkAllows(correctPassword: Bool, wrongAttempts: Int) -> Bool {
        correctPassword && wrongAttempts < recapMaxWrongAttempts
    }

    // MARK: Team Chat and NanoBots (UF-02 R1 core)

    /// NanoBots respond only in DMs or when @mentioned in groups (UF-02).
    static func botShouldRespond(isDirectMessage: Bool, mentionsBot: Bool) -> Bool {
        isDirectMessage || mentionsBot
    }

    /// APP07-F033: 'internal' = same email domain.
    static func isInternalContact(_ email: String, myEmail: String) -> Bool {
        guard let mine = myEmail.split(separator: "@").last,
              let theirs = email.split(separator: "@").last else { return false }
        return mine.lowercased() == theirs.lowercased()
    }

    /// Audience rule: bots reveal only what everyone in the chat may see, so
    /// personal note sections (and My Thoughts) are never part of a reply.
    static func audienceSafeSummary(_ meeting: Meeting) -> String {
        let personal = meeting.sortedNotes.filter { $0.isPersonal }
        let shared = meeting.sortedNotes.filter { !$0.isPersonal }
        if personal.isEmpty {
            return shared.map { "\($0.heading): \($0.text)" }.joined(separator: " ")
        }
        let omitted = personal.map(\.heading).joined(separator: ", ")
        let base = shared.map { "\($0.heading): \($0.text)" }.joined(separator: " ")
        return "\(base) (Omitted: \(omitted) \u{2014} visible only to you)"
    }

    /// APP07-F032/F033: chat share card text; summary-only is the suggested part.
    static func chatShareCard(_ meeting: Meeting, scope: String) -> String {
        switch scope {
        case "Notes":
            let shared = meeting.sortedNotes.filter { !$0.isPersonal }
            return shared.map { "\($0.heading): \($0.text)" }.joined(separator: " ")
        case "Full meeting":
            return meetingMarkdown(meeting, includeThoughts: false)
        default:
            return "\(meeting.title) \u{2014} shared as summary only. Full notes stay private until you change visibility."
        }
    }

    /// UF-02: approving a bot proposal flows into APP01-F052 only.
    @discardableResult
    func approveBotProposal(_ message: ChatMessage, in conversation: ChatConversation, context: ModelContext) -> ActionItem? {
        guard message.kind == .botProposal, message.approvalStatus == .waiting else { return nil }
        message.approvalStatus = .approved
        let action = ActionItem(
            text: message.text,
            kind: .action,
            status: .needsReview,
            meeting: conversation.linkedMeeting
        )
        context.insert(action)
        return action
    }

    func declineBotProposal(_ message: ChatMessage) {
        guard message.kind == .botProposal else { return }
        message.approvalStatus = .declined
    }

    /// APP02-F005: free-text bot name up to 50 characters, no forced AI marker.
    static func sanitiseBotName(_ raw: String) -> String {
        String(raw.trimmingCharacters(in: .whitespacesAndNewlines).prefix(50))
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
        seedChatData(context: context, meeting: meeting)
        return meeting
    }

    /// UF-02 sample chats: a Meeting Room, a group, a DM, a bot proposal and a
    /// pending invitation. Everything here is creatable in the app.
    private func seedChatData(context: ModelContext, meeting: Meeting) {
        let maya = ChatContact(name: "Maya", email: "maya@nudgenotes.app")
        let tom = ChatContact(name: "Tom", email: "tom@nudgenotes.app")
        context.insert(maya)
        context.insert(tom)
        context.insert(ChatInvitation(email: "ana@contractor.example", status: .pending))

        let room = ChatConversation(kind: .room, title: "Product sync room", linkedMeeting: meeting)
        room.unreadCount = 1
        context.insert(room)
        context.insert(ChatMessage(
            kind: .system,
            sender: .system,
            senderName: "Meeting Room",
            text: "Linked to \u{201C}Product sync\u{201D}. Summary-only sharing is suggested (APP07-F032).",
            createdAt: Date().addingTimeInterval(-1_800),
            conversation: room
        ))
        context.insert(ChatMessage(
            sender: .contact,
            senderName: "Maya",
            text: "Dropping the revised pricing table here before Friday.",
            createdAt: Date().addingTimeInterval(-900),
            conversation: room
        ))

        let group = ChatConversation(kind: .group, title: "Launch crew")
        context.insert(group)
        context.insert(ChatMessage(
            sender: .me,
            senderName: "You",
            text: "@SummaryBot catch me up on this thread",
            createdAt: Date().addingTimeInterval(-600),
            mentionsBot: true,
            conversation: group
        ))
        context.insert(ChatMessage(
            kind: .botProposal,
            sender: .bot,
            senderName: "ActionBot",
            text: "Add \u{201C}Send revised pricing table\u{201D} to the Action Center",
            createdAt: Date().addingTimeInterval(-480),
            mentionsBot: true,
            approvalStatus: .waiting,
            conversation: group
        ))

        let dm = ChatConversation(kind: .dm, title: "Maya")
        context.insert(dm)
        context.insert(ChatMessage(
            sender: .contact,
            senderName: "Maya",
            text: "Typing this offline \u{2014} will send when I have signal.",
            createdAt: Date().addingTimeInterval(-3_600),
            isDraft: true,
            conversation: dm
        ))
        context.insert(ChatMessage(
            sender: .me,
            senderName: "You",
            text: "Got it. I will hold the fencepost floor at twelve percent.",
            createdAt: Date().addingTimeInterval(-3_500),
            conversation: dm
        ))
    }
}
