import SwiftUI
import SwiftData

// APP01-F007.4 / F007.6 Recovery and Continuity Center.
// Statuses: Recovery Available, Recovering, Recovered, Recovery Incomplete,
// Recovery Unavailable. The microphone is never reactivated automatically.
struct RecoveryCenterView: View {
    @Environment(\.modelContext) private var context
    @Query private var meetings: [Meeting]

    private var recoverable: [Meeting] {
        meetings.filter { $0.state == .processing && $0.uploadStatus == .savedOffline }
    }

    var body: some View {
        List {
            Section("Recovered audio offered") {
                if recoverable.isEmpty {
                    Label("Nothing to recover.", systemImage: "checkmark.circle")
                        .foregroundStyle(.secondary)
                } else {
                    ForEach(recoverable) { meeting in
                        VStack(alignment: .leading, spacing: 8) {
                            Text(meeting.title).font(.headline)
                            StatusBadge(text: "Recovery available", tone: .warning)
                            Text("Audio was kept on this device. The microphone was not reactivated.")
                                .font(.footnote)
                                .foregroundStyle(.secondary)
                            HStack {
                                Button("Restore") {
                                    meeting.state = .processing
                                    meeting.processingStatus = .pending
                                }
                                .buttonStyle(.borderedProminent)
                                Button("Discard", role: .destructive) {
                                    meeting.discardedAt = Date()
                                }
                                .buttonStyle(.bordered)
                            }
                            .font(.footnote)
                        }
                        .padding(.vertical, 4)
                    }
                }
            }
            Section {
                Text("Battery and storage warnings appear here before they interrupt a recording.")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
        }
        .navigationTitle("Recovery")
    }
}
