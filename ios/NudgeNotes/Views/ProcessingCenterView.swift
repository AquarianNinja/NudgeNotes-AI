import SwiftUI
import SwiftData

// APP01-F007.1 Processing Activity: one central view for Pending,
// Transcribing, Generating Notes, Completed, Paused, Failed, with
// prioritise, pause, resume and retry. Never publishes without authorisation.
struct ProcessingCenterView: View {
    @Environment(\.modelContext) private var context
    @Query(sort: \Meeting.createdAt, order: .reverse) private var meetings: [Meeting]

    private var processing: [Meeting] {
        meetings.filter { $0.state == .processing }
    }

    var body: some View {
        List {
            ForEach(processing) { meeting in
                VStack(alignment: .leading, spacing: 8) {
                    HStack {
                        Text(meeting.title).font(.headline)
                        Spacer()
                        StatusBadge(text: meeting.processingStatus.label, tone: meeting.processingStatus.tone)
                    }
                    ProcessingProgress(percent: meeting.processingPercent, notesStatus: meeting.notesStatus)
                    HStack(spacing: 6) {
                        StatusBadge(text: meeting.uploadStatus.label, tone: meeting.uploadStatus.tone)
                        StatusBadge(text: meeting.source.label, tone: .neutral)
                    }
                    controls(for: meeting)
                }
                .padding(.vertical, 4)
            }
            if processing.isEmpty {
                Label("Nothing is processing right now.", systemImage: "tray")
                    .foregroundStyle(.secondary)
            }
        }
        .navigationTitle("Processing")
    }

    @ViewBuilder
    private func controls(for meeting: Meeting) -> some View {
        HStack(spacing: 16) {
            switch meeting.processingStatus {
            case .paused:
                Button("Resume") { meeting.processingStatus = .pending }
            case .failed:
                // APP01-F007.5: Retry reuses the existing upload; no duplicates.
                Button("Retry") { meeting.processingStatus = .pending }
            case .pending, .transcribing, .generatingNotes:
                Button("Pause") { meeting.processingStatus = .paused }
            case .completed:
                EmptyView()
            }
            if meeting.uploadStatus == .uploadFailed {
                Button("Retry upload") { meeting.uploadStatus = .queued }
            }
            Spacer()
        }
        .buttonStyle(.bordered)
        .font(.footnote)
    }
}
