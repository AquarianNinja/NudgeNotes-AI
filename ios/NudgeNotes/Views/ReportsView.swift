import SwiftUI
import SwiftData

// Snapshot page 17. APP12-F001: combine two or more meetings into one report.
// Only meetings with finished notes can be included; personal note sections
// (My Thoughts) are never part of the generated report.
struct ReportsView: View {
    @Query(sort: \Meeting.createdAt, order: .reverse) private var meetings: [Meeting]
    @State private var selection: Set<PersistentIdentifier> = []
    @State private var report: String?

    private var ready: [Meeting] {
        meetings.filter { !$0.isDiscarded && $0.notesStatus == .notesReady }
    }
    private var selected: [Meeting] {
        ready.filter { selection.contains($0.persistentModelID) }
    }

    var body: some View {
        List {
            Section("Ready to include") {
                if ready.isEmpty {
                    Text("No meetings with finished notes yet.")
                        .foregroundStyle(.secondary)
                }
                ForEach(ready) { meeting in
                    Button {
                        toggle(meeting)
                    } label: {
                        HStack {
                            Image(systemName: selection.contains(meeting.persistentModelID)
                                  ? "checkmark.circle.fill" : "circle")
                                .foregroundStyle(selection.contains(meeting.persistentModelID)
                                                 ? Color.accentColor : Color.secondary)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(meeting.title).font(.subheadline.weight(.semibold))
                                Text("\(meeting.createdAt.formatted(date: .abbreviated, time: .shortened)) · \(Clock.duration(meeting.durationMs))")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                    .buttonStyle(.plain)
                }
            }
            Section {
                Button {
                    report = AppModel.multiMeetingReport(selected)
                } label: {
                    Text("Generate report (\(selected.count) selected)")
                }
                .disabled(selected.count < 2)
            }
            if let report {
                Section("Combined report") {
                    Text(report)
                        .font(.footnote)
                        .textSelection(.enabled)
                    Text("My Thoughts and personal notes are never included (APP12-F001).")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
        }
        .navigationTitle("Reports")
        .navigationBarTitleDisplayMode(.inline)
    }

    private func toggle(_ meeting: Meeting) {
        if selection.contains(meeting.persistentModelID) {
            selection.remove(meeting.persistentModelID)
        } else {
            selection.insert(meeting.persistentModelID)
        }
        report = nil
    }
}
