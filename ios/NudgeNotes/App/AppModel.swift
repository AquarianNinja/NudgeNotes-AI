import Foundation
import SwiftData

/// Owns the recorder and the operations behind the M1 stories.
@MainActor
final class AppModel: ObservableObject {
    let recorder = RecorderEngine()

    var consentConfirmed = false

    func urlForAudio(named name: String) -> URL {
        let directory = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
        return directory.appendingPathComponent(name)
    }

    func newAudioFileName() -> String {
        let stamp = Int(Date().timeIntervalSince1970)
        return "meeting-\(stamp).m4a"
    }

    /// S-001: nothing is captured before consent is confirmed in the dialog.
    func canBeginRecording() -> Bool {
        consentConfirmed && !recorder.isRecording
    }

    /// S-002/S-004: stop writes the file state and hands the meeting to the library.
    func finishRecording(meeting: Meeting) {
        recorder.stop()
        meeting.durationMs = recorder.elapsedMs
        meeting.state = .ready
        meeting.audioFileName = outputFileNameIfWritten()
    }

    private func outputFileNameIfWritten() -> String? {
        guard let url = recorder.outputURL,
              FileManager.default.fileExists(atPath: url.path) else { return nil }
        return url.lastPathComponent
    }

    /// S-006 grouping used by the Action Center.
    static func groupActions(_ actions: [ActionItem]) -> (open: [ActionItem], done: [ActionItem]) {
        let sorted = actions.sorted { $0.text < $1.text }
        return (sorted.filter { !$0.isDone }, sorted.filter { $0.isDone })
    }

    /// Sample data for snapshots and first-run demo. Everything it creates is
    /// also creatable in the app (record a meeting, mark actions, jot thoughts).
    @discardableResult
    func seedSampleData(context: ModelContext) -> Meeting {
        let meeting = Meeting(
            title: "Product sync",
            createdAt: Date().addingTimeInterval(-3600),
            durationMs: 1_512_000,
            state: .ready
        )
        context.insert(meeting)

        let lines: [(String, String, Int, Int)] = [
            ("Maya", "We ship the mobile recorder behind a consent dialog, no exceptions.", 4_000, 12_500),
            ("Tom", "The level meter should update ten times a second.", 15_000, 21_000),
            ("Maya", "Decision: version one records locally and never uploads audio.", 25_000, 38_500),
            ("Tom", "I will draft the Action Center grouping rules this week.", 40_000, 52_000),
            ("Maya", "If the transcript is missing, the note says Not established.", 56_000, 66_500),
        ]
        for (speaker, text, start, end) in lines {
            context.insert(TranscriptSegment(speaker: speaker, text: text, startMs: start, endMs: end, meeting: meeting))
        }

        let notes: [(String, String, Int, Int?)] = [
            ("Decisions", "Version one records locally and never uploads audio.", 0, 25_000),
            ("Next steps", "Draft the Action Center grouping rules.", 1, 40_000),
            ("Open questions", "Where the consent wording version is stored.", 2, nil),
        ]
        for (heading, text, order, evidence) in notes {
            context.insert(NoteSection(heading: heading, text: text, order: order, evidenceMs: evidence, meeting: meeting))
        }

        context.insert(ActionItem(
            text: "Draft Action Center grouping rules",
            owner: "Tom",
            dueDate: Calendar.current.date(byAdding: .day, value: 3, to: Date()),
            evidenceMs: 40_000,
            meeting: meeting
        ))
        context.insert(ActionItem(
            text: "Confirm consent wording version",
            owner: "Maya",
            dueDate: Calendar.current.date(byAdding: .day, value: 1, to: Date()),
            evidenceMs: 4_000,
            meeting: meeting
        ))
        context.insert(Bookmark(startMs: 25_000, label: "Decision: local only", meeting: meeting))
        context.insert(Thought(text: "Check whether the meter needs smoothing.", meeting: meeting))
        return meeting
    }
}
