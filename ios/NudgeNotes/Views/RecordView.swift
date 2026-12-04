import SwiftUI
import SwiftData

/// Snapshot page 05. Mirrors /record: consent before capture, timer, level
/// meter, pause, bookmarks, private thoughts, save to the library.
struct RecordView: View {
    @EnvironmentObject private var model: AppModel
    @Environment(\.modelContext) private var context

    enum Phase {
        case idle
        case consent
        case recording
        case saved
    }

    @State private var phase: Phase = .idle
    @State private var meeting: Meeting?
    @State private var thoughtDraft = ""
    @State private var lastError: String?

    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                switch phase {
                case .idle, .saved: summaryView
                case .consent: ConsentDialog(
                    onConfirm: {
                        model.consentConfirmed = true
                        startCapture()
                    },
                    onCancel: { phase = .idle }
                )
                case .recording: recordingView
                }
            }
            .padding()
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(Color(uiColor: .systemGroupedBackground))
            .navigationTitle("Record")
        }
    }

    private var summaryView: some View {
        VStack(spacing: 16) {
            Image(systemName: "mic.circle.fill")
                .font(.system(size: 72))
                .foregroundStyle(Theme.accent)
            Text(AppWord.tagline)
                .multilineTextAlignment(.center)
                .foregroundStyle(.secondary)
            if phase == .saved, let meeting {
                Label("Saved to your library.", systemImage: "checkmark.circle.fill")
                    .foregroundStyle(Theme.accent)
                Text(meeting.title)
                    .font(.headline)
            }
            Button {
                phase = .consent
            } label: {
                Label("Start recording", systemImage: "record.circle")
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 6)
            }
            .buttonStyle(.borderedProminent)
            if let lastError {
                Text(lastError)
                    .font(.footnote)
                    .foregroundStyle(Theme.danger)
            }
        }
    }

    private var recordingView: some View {
        VStack(spacing: 24) {
            TimelineView(.periodic(from: .now, by: 0.1)) { _ in
                VStack(spacing: 12) {
                    Text(Clock.format(model.recorder.elapsedMs))
                        .font(.system(size: 56, weight: .semibold, design: .rounded))
                        .monospacedDigit()
                    LevelMeter(level: model.recorder.level)
                }
            }
            HStack(spacing: 28) {
                Button {
                    model.recorder.isPaused ? model.recorder.resume() : model.recorder.pause()
                } label: {
                    Image(systemName: model.recorder.isPaused ? "play.circle.fill" : "pause.circle.fill")
                        .font(.system(size: 44))
                }
                Button {
                    addBookmark()
                } label: {
                    Image(systemName: "bookmark.circle.fill")
                        .font(.system(size: 44))
                        .foregroundStyle(Theme.accent)
                }
                Button {
                    saveAndFinish()
                } label: {
                    Image(systemName: "stop.circle.fill")
                        .font(.system(size: 44))
                        .foregroundStyle(Theme.danger)
                }
            }
            .buttonStyle(.plain)
            HStack {
                Image(systemName: "bookmark.fill")
                    .font(.caption)
                Text(bookmarkSummary)
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            TextField("Private thought, just for you", text: $thoughtDraft, axis: .vertical)
                .textFieldStyle(.roundedBorder)
                .onSubmit(addThought)
        }
    }

    private var bookmarkSummary: String {
        guard let meeting else { return "No bookmarks yet" }
        let count = meeting.bookmarks.count
        return count == 0 ? "No bookmarks yet" : "\(count) bookmark\(count == 1 ? "" : "s")"
    }

    private func startCapture() {
        guard model.canBeginRecording() else {
            lastError = "Recording cannot start."
            return
        }
        let newMeeting = Meeting(title: defaultTitle(), state: .recording)
        context.insert(newMeeting)
        do {
            try model.recorder.start(into: model.urlForAudio(named: model.newAudioFileName()))
            meeting = newMeeting
            phase = .recording
            lastError = nil
        } catch {
            context.delete(newMeeting)
            meeting = nil
            phase = .idle
            lastError = "Could not start capture: \(error.localizedDescription)"
        }
    }

    private func addBookmark() {
        guard let meeting else { return }
        context.insert(Bookmark(startMs: model.recorder.elapsedMs, label: "Bookmark", meeting: meeting))
    }

    private func addThought() {
        let text = thoughtDraft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, let meeting else { return }
        context.insert(Thought(text: text, meeting: meeting))
        thoughtDraft = ""
    }

    private func saveAndFinish() {
        guard let meeting else { return }
        addThought()
        model.finishRecording(meeting: meeting)
        try? context.save()
        phase = .saved
    }

    private func defaultTitle() -> String {
        "Meeting " + Date().formatted(.dateTime.month(.abbreviated).day())
    }
}

/// S-001: consent is confirmed here before any audio is captured. It is never
/// assumed from past meetings, and standing consent is not offered.
struct ConsentDialog: View {
    let onConfirm: () -> Void
    let onCancel: () -> Void

    var body: some View {
        VStack(spacing: 16) {
            Image(systemName: "hand.raised.circle.fill")
                .font(.system(size: 56))
                .foregroundStyle(Theme.accent)
            Text("Confirm consent to record")
                .font(.title3.weight(.semibold))
            Text("Everyone in this room agrees to be recorded. The audio stays on this device unless you share it.")
                .multilineTextAlignment(.center)
                .foregroundStyle(.secondary)
            Button(action: onConfirm) {
                Text("I have consent")
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 6)
            }
            .buttonStyle(.borderedProminent)
            Button("Cancel", action: onCancel)
                .buttonStyle(.bordered)
        }
        .padding()
        .background(Theme.surface, in: RoundedRectangle(cornerRadius: 16))
    }
}
