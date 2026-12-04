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
struct ActionGroupingTests {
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
}

@MainActor
struct MeetingStateTests {
    @Test func stoppingAMeetingMakesItReady() throws {
        let container = try ModelContainer(
            for: Meeting.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let meeting = Meeting(title: "Capture", state: .recording)
        context.insert(meeting)

        let model = AppModel()
        model.finishRecording(meeting: meeting)

        #expect(meeting.state == .ready)
        #expect(meeting.audioFileName == nil)
    }

    @Test func consentGatesCapture() {
        let model = AppModel()
        #expect(!model.canBeginRecording())
        model.consentConfirmed = true
        #expect(model.canBeginRecording())
    }

    @Test func seedDataIsComplete() throws {
        let container = try ModelContainer(
            for: Meeting.self, TranscriptSegment.self, NoteSection.self,
            ActionItem.self, Bookmark.self, Thought.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let model = AppModel()
        let meeting = model.seedSampleData(context: context)

        #expect(meeting.state == .ready)
        #expect(meeting.sortedSegments.count == 5)
        #expect(meeting.sortedNotes.count == 3)
        #expect(meeting.actions.count == 2)
        #expect(meeting.bookmarks.count == 1)
        #expect(meeting.thoughts.count == 1)
        #expect(meeting.sortedNotes.first?.evidenceMs != nil)
        #expect(meeting.sortedNotes.count == 3 && meeting.sortedNotes[2].evidenceMs == nil)
    }
}
