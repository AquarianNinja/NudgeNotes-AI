import SwiftData
import Testing
@testable import NudgeNotes

struct ClockTests {
    @Test func formatsMillisecondsAsClock() {
        #expect(Clock.format(0) == "0:00")
        #expect(Clock.format(4_000) == "0:04")
        #expect(Clock.format(65_000) == "1:05")
        #expect(Clock.format(3_725_000) == "62:05")
    }

    @Test func negativeTimeClampsToZero() {
        #expect(Clock.format(-500) == "0:00")
    }

    @Test func humanDurations() {
        #expect(Clock.duration(45_000) == "45 sec")
        #expect(Clock.duration(1_512_000) == "25 min 12 sec")
    }
}

struct PauseTrackerTests {
    @Test func elapsedExcludesPausedIntervals() async throws {
        var tracker = RecorderEngine.PauseTracker()
        #expect(tracker.elapsedMs == 0)

        tracker.beginSegment(at: Date(timeIntervalSinceNow: -10))
        #expect(tracker.elapsedMs >= 9_500 && tracker.elapsedMs <= 11_000)

        tracker.endSegment(at: Date(timeIntervalSinceNow: -4))
        let frozen = tracker.elapsedMs
        #expect(frozen >= 5_500 && frozen <= 7_000)

        try await Task.sleep(for: .milliseconds(50))
        #expect(tracker.elapsedMs == frozen)

        tracker.beginSegment()
        #expect(tracker.isRunning)
    }

    @Test func doubleBeginDoesNotResetTheSegment() {
        var tracker = RecorderEngine.PauseTracker()
        tracker.beginSegment(at: Date(timeIntervalSinceNow: -10))
        tracker.beginSegment(at: Date(timeIntervalSinceNow: -1))
        #expect(tracker.elapsedMs >= 9_000)
    }
}

@MainActor
struct MeetingLifecycleTests {
    @Test func stoppingAMeetingHandsItToProcessing() throws {
        let container = try ModelContainer(
            for: Meeting.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let meeting = Meeting(title: "Capture", state: .recording)
        context.insert(meeting)

        let model = AppModel()
        model.finishRecording(meeting: meeting)

        #expect(meeting.state == .processing)
        #expect(meeting.processingStatus == .pending)
        // APP01-F007.3: local audio kept until upload is confirmed.
        #expect(meeting.uploadStatus == .savedOffline)
        #expect(meeting.audioFileName == nil)
    }

    @Test func consentGatesCapture() {
        let model = AppModel()
        #expect(!model.canBeginRecording())
        model.consentConfirmed = true
        #expect(model.canBeginRecording())
    }

    // APP07-F060.1 short-recording Keep/Discard threshold.
    @Test func shortRecordingPromptThreshold() {
        #expect(!AppModel.needsShortRecordingPrompt(durationMs: 0))
        #expect(AppModel.needsShortRecordingPrompt(durationMs: 10_000))
        #expect(!AppModel.needsShortRecordingPrompt(durationMs: 30_000))
        #expect(!AppModel.needsShortRecordingPrompt(durationMs: 90_000))
    }
}

@MainActor
struct ActionCenterTests {
    @Test func openAndDoneGroups() throws {
        let container = try ModelContainer(
            for: Meeting.self, ActionItem.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let meeting = Meeting(title: "Sync")
        context.insert(meeting)
        context.insert(ActionItem(text: "Draft rules", meeting: meeting))
        context.insert(ActionItem(text: "Confirm wording", meeting: meeting, isDone: true))

        let grouped = AppModel.groupActions(meeting.actions)
        #expect(grouped.open.map(\.text) == ["Draft rules"])
        #expect(grouped.done.map(\.text) == ["Confirm wording"])
        #expect(meeting.openActions.count == 1)
    }

    // APP01-F052: categories, attention set, dismissal.
    @Test func categoriesAndAttention() {
        let question = ActionItem(text: "Who owns retries?", kind: .question, status: .needsReview)
        let approval = ActionItem(text: "Approve wording", kind: .approval, status: .pendingResponse)
        let done = ActionItem(text: "Old action", status: .completed)
        let dismissed = ActionItem(text: "Noise", status: .dismissed)

        let groups = AppModel.groupByKind([question, approval, done, dismissed])
        #expect(groups.map(\.kind) == [.question, .approval])
        #expect(groups.first { $0.kind == .question }?.items.count == 1)

        let attention = AppModel.needsMyAttention([question, approval, done, dismissed])
        #expect(attention.count == 2)
        #expect(!attention.contains(where: { $0.status == .completed }))
    }
}

@MainActor
struct SpeakerRenameTests {
    // APP01-F017.1/.2 scope propagation on stable IDs.
    @Test func renameScopePropagation() throws {
        let container = try ModelContainer(
            for: Meeting.self, TranscriptSegment.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let first = Meeting(title: "One")
        let second = Meeting(title: "Two")
        context.insert(first)
        context.insert(second)
        context.insert(TranscriptSegment(speakerID: "spk-1", speaker: "Speaker 1", text: "Hello", startMs: 0, endMs: 1_000, meeting: first))
        context.insert(TranscriptSegment(speakerID: "spk-1", speaker: "Speaker 1", text: "Again", startMs: 2_000, endMs: 3_000, meeting: second))
        context.insert(TranscriptSegment(speakerID: "spk-2", speaker: "Speaker 2", text: "Other", startMs: 4_000, endMs: 5_000, meeting: first))

        AppModel.renameSpeaker(context: context, meeting: first, speakerID: "spk-1", to: "Maya", scope: .thisMeeting)
        #expect(first.segments.first { $0.speakerID == "spk-1" }?.speaker == "Maya")
        #expect(second.segments.first { $0.speakerID == "spk-1" }?.speaker == "Speaker 1")

        AppModel.renameSpeaker(context: context, meeting: first, speakerID: "spk-1", to: "Maya A.", scope: .everywhere)
        #expect(second.segments.first { $0.speakerID == "spk-1" }?.speaker == "Maya A.")
        #expect(first.segments.first { $0.speakerID == "spk-2" }?.speaker == "Speaker 2")
    }
}

@MainActor
struct SearchAndTitleTests {
    // APP07-F047 + APP02-F020: search across titles, notes, transcripts with source filter.
    @Test func searchMatchesTitlesNotesAndTranscripts() {
        let meeting = Meeting(title: "Budget review")
        let segment = TranscriptSegment(speakerID: "spk-1", speaker: "Maya", text: "The deadline moves to Friday", startMs: 12_000, endMs: 15_000, meeting: meeting)
        _ = segment
        meeting.notes.append(NoteSection(heading: "Decisions", text: "Ship on Friday", order: 0, meeting: meeting))

        #expect(AppModel.search("budget", in: [meeting], source: nil).count == 1)
        #expect(AppModel.search("friday", in: [meeting], source: nil).count == 2)
        #expect(AppModel.search("friday", in: [meeting], source: .phone).isEmpty)
        #expect(AppModel.search("", in: [meeting], source: nil).isEmpty)
        #expect(AppModel.search("zzz", in: [meeting], source: nil).isEmpty)
    }

    // APP07-F045: AI title auto-applies only to fallback titles.
    @Test func titlePriorityRules() {
        let fallback = Meeting(title: "Meeting Nov 5", titleSource: .fallback)
        #expect(AppModel.shouldAutoApplyAITitle(fallback))

        let userNamed = Meeting(title: "Kickoff", titleSource: .user)
        #expect(!AppModel.shouldAutoApplyAITitle(userNamed))

        #expect(fallback.titlePriorityRank < userNamed.titlePriorityRank)
    }
}

@MainActor
struct CleanupAndExportTests {
    // APP01-F028/F029/F030: variants and patterns.
    @Test func replacementsApplyVariantsAndPatterns() {
        let rules = [
            ReplacementRule(find: "nudge notes|NudgeNotes", replaceWith: "Nudge Notes"),
            ReplacementRule(find: "meeting-(\\d+)", replaceWith: "session-$1", isPattern: true),
        ]
        #expect(AppModel.applyReplacements("nudge notes and NudgeNotes", rules: rules) == "Nudge Notes and Nudge Notes")
        #expect(AppModel.applyReplacements("see meeting-123", rules: rules) == "see session-123")
        #expect(AppModel.applyReplacements("untouched", rules: []) == "untouched")
    }

    // APP01-F023.1: Copy All excludes My Thoughts unless explicitly opted in.
    @Test func copyAllRespectsThoughtPrivacy() {
        let meeting = Meeting(title: "Sync")
        meeting.notes.append(NoteSection(heading: "Decisions", text: "Ship it", order: 0, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "My private summary", text: "secret", order: 1, isPersonal: true, meeting: meeting))

        let without = AppModel.meetingMarkdown(meeting, includeThoughts: false)
        #expect(without.contains("Decisions"))
        #expect(!without.contains("secret"))

        let with = AppModel.meetingMarkdown(meeting, includeThoughts: true)
        #expect(with.contains("secret"))
    }

    @Test func seedDataIsComplete() throws {
        let container = try ModelContainer(
            for: Meeting.self, TranscriptSegment.self, NoteSection.self,
            ActionItem.self, Bookmark.self, Thought.self,
            TranscriptVersion.self, PhotoMoment.self,
            DictionaryEntry.self, ReplacementRule.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let model = AppModel()
        let meeting = model.seedSampleData(context: context)

        #expect(meeting.state == .ready)
        #expect(meeting.sortedSegments.count == 5)
        #expect(meeting.sortedNotes.count == 4)
        #expect(meeting.actions.count == 3)
        #expect(meeting.bookmarks.count == 1)
        #expect(meeting.thoughts.count == 2)
        #expect(meeting.transcriptVersions.count == 1)
        #expect(meeting.photoMoments.count == 1)
        #expect(meeting.sortedNotes[3].isPersonal)
        #expect(meeting.sortedNotes[2].evidenceMs == nil)
    }
}
