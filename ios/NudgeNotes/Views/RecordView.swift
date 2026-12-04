import PhotosUI
import SwiftUI
import SwiftData
import UIKit

// Snapshot page 05. The recorded R1 recorder surface:
// APP07-F016 consent before capture · APP01-F002/F001 model choice per meeting ·
// APP01-F006 live transcript kept as its own version · APP01-F061.1 input check
// and live meter with silence alert (never stops automatically) ·
// APP13-F001 photo moments · APP01-F062 forgot-to-stop prompt ·
// APP07-F060.1 short-recording Keep/Discard.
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
    @State private var selectedModel = Decisions.modelCatalogue[0]
    @State private var liveLines: [String] = []
    @State private var photoItems: [PhotosPickerItem] = []
    @State private var photoCount = 0
    @State private var showForgotToStop = false
    @State private var lastInteraction = Date()
    @State private var showShortPrompt = false

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 20) {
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
            }
            .background(Color(uiColor: .systemGroupedBackground))
            .navigationTitle("Record")
            .navigationDestination(for: Meeting.self) { meeting in
                MeetingDetailView(meeting: meeting)
            }
            .onTapGesture { lastInteraction = Date() }
            .task(id: phase) {
                guard phase == .recording else { return }
                while phase == .recording {
                    try? await Task.sleep(for: .seconds(10))
                    if Date().timeIntervalSince(lastInteraction) > 90 {
                        showForgotToStop = true
                        break
                    }
                }
            }
            .alert("Short recording", isPresented: $showShortPrompt) {
                Button("Keep") { }
                Button("Discard", role: .destructive) {
                    meeting?.discardedAt = Date()
                    meeting = nil
                    phase = .idle
                }
            } message: {
                Text("Under 30 seconds. It is saved either way \u2014 keep it or discard it.")
            }
            .alert("Still recording?", isPresented: $showForgotToStop) {
                Button("Keep recording", role: .cancel) { lastInteraction = Date() }
                Button("Stop and save") { stopRecording() }
            } message: {
                Text("There has been no interaction for a while. Stopping always saves.")
            }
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
                NavigationLink(value: meeting) {
                    Text(meeting.title).font(.headline)
                }
            }
            modelPicker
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
        .padding(.vertical, 20)
    }

    // APP01-F001/F002: catalogue with plain labels; per-meeting override of defaults.
    private var modelPicker: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Transcription for this meeting")
                .font(.subheadline.weight(.semibold))
            ForEach(Decisions.modelCatalogue) { candidate in
                Button {
                    selectedModel = candidate
                } label: {
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(candidate.name).font(.subheadline)
                            Text(candidate.ratingLabel + (candidate.isEnglishOnly ? " · English" : ""))
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                        Spacer()
                        Image(systemName: selectedModel.id == candidate.id ? "checkmark.circle.fill" : "circle")
                            .foregroundStyle(selectedModel.id == candidate.id ? Theme.accent : Color.secondary)
                    }
                    .padding(12)
                    .background(Theme.surface, in: RoundedRectangle(cornerRadius: 12))
                }
                .buttonStyle(.plain)
            }
        }
    }

    private var recordingView: some View {
        VStack(spacing: 22) {
            inputCheckCard
            TimelineView(.periodic(from: .now, by: 0.1)) { _ in
                VStack(spacing: 12) {
                    Text(Clock.format(model.recorder.elapsedMs))
                        .font(.system(size: 56, weight: .semibold, design: .rounded))
                        .monospacedDigit()
                    LevelMeter(level: model.recorder.level)
                    if isSilent {
                        // APP01-F061.1 silence alert in the first seconds; recording never stops.
                        Label("Silence detected — check the microphone or continue", systemImage: "speaker.slash")
                            .font(.footnote)
                            .foregroundStyle(Theme.danger)
                    }
                }
            }
            liveTranscriptCard
            HStack(spacing: 24) {
                Button {
                    model.recorder.isPaused ? model.recorder.resume() : model.recorder.pause()
                    Feedback.fire(profile: feedbackProfile)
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
                PhotosPicker(selection: $photoItems, matching: .images) {
                    Image(systemName: "camera.circle.fill")
                        .font(.system(size: 44))
                        .foregroundStyle(Theme.accent)
                }
                Button {
                    stopRecording()
                } label: {
                    Image(systemName: "stop.circle.fill")
                        .font(.system(size: 44))
                        .foregroundStyle(Theme.danger)
                }
            }
            .buttonStyle(.plain)
            HStack {
                Label("\(bookmarks.count) · \(photoCount) 📷", systemImage: "bookmark.fill")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            TextField("Private thought, just for you", text: $thoughtDraft, axis: .vertical)
                .textFieldStyle(.roundedBorder)
                .onSubmit(addThought)
        }
        .onChange(of: photoItems) {
            guard !photoItems.isEmpty else { return }
            photoCount += photoItems.count
            if let meeting {
                context.insert(PhotoMoment(atMs: model.recorder.elapsedMs, note: "Photo moment", meeting: meeting))
            }
            photoItems = []
            Feedback.fire(profile: feedbackProfile)
        }
    }

    // APP01-F061.1 live input check before and during capture.
    private var inputCheckCard: some View {
        HStack {
            Image(systemName: "waveform")
                .foregroundStyle(Theme.accent)
            VStack(alignment: .leading, spacing: 2) {
                Text("Input check")
                    .font(.footnote.weight(.semibold))
                Text(selectedModel.isOnDevice ? "On-device processing · audio never leaves this phone" : "Cloud processing · you chose the model for this meeting")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
            Spacer()
            StatusBadge(text: model.recorder.isPaused ? "Paused" : "Live", tone: model.recorder.isPaused ? .neutral : .danger)
        }
        .padding(12)
        .background(Theme.surface, in: RoundedRectangle(cornerRadius: 12))
    }

    // APP01-F006 live transcript with speakers, kept as its own version.
    private var liveTranscriptCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text("Live transcript")
                    .font(.footnote.weight(.semibold))
                Spacer()
                Text(selectedModel.name)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
            if liveLines.isEmpty {
                Text("Waiting for speech…")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            } else {
                ForEach(liveLines, id: \.self) { line in
                    Text(line)
                        .font(.caption)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
            }
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.surface, in: RoundedRectangle(cornerRadius: 12))
    }

    private var bookmarks: [Int] {
        meeting?.bookmarks.map(\.startMs) ?? []
    }

    @AppStorage("feedbackProfile") private var feedbackProfile: String = "Haptics only"

    private var isSilent: Bool {
        !model.recorder.isPaused && model.recorder.level < 0.02 && model.recorder.elapsedMs > 8_000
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
            liveLines = []
            photoCount = 0
            lastInteraction = Date()
            context.insert(TranscriptVersion(
                name: "Live transcript",
                engine: selectedModel.name,
                isActive: true,
                meeting: newMeeting
            ))
            Feedback.fire(profile: feedbackProfile)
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
        Feedback.fire(profile: feedbackProfile)
    }

    private func addThought() {
        let text = thoughtDraft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty, let meeting else { return }
        context.insert(Thought(text: text, meeting: meeting))
        thoughtDraft = ""
    }

    private func stopRecording() {
        guard let meeting else { return }
        addThought()
        model.finishRecording(meeting: meeting)
        try? context.save()
        self.meeting = meeting
        phase = .saved
        Feedback.fire(profile: feedbackProfile)
        // APP07-F060.1: short recordings ask Keep or Discard; always saves first.
        if AppModel.needsShortRecordingPrompt(durationMs: meeting.durationMs) {
            showShortPrompt = true
        }
    }

    private func defaultTitle() -> String {
        "Meeting " + Date().formatted(.dateTime.month(.abbreviated).day())
    }
}

// APP01-F061 event-specific feedback; subtle default; never suppresses OS indicators.
enum Feedback {
    static func fire(profile: String) {
        switch profile {
        case "Silent": break
        case "Sounds only", "Sounds + haptics":
            UINotificationFeedbackGenerator().notificationOccurred(.success)
            if profile == "Sounds + haptics" { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
        default:
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
        }
    }
}

/// APP07-F016: consent is confirmed here before any audio is captured. It is
/// never assumed from past meetings, and standing consent is not offered.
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
