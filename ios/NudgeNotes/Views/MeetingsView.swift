import SwiftUI
import SwiftData

/// Snapshot page 02. Mirrors /meetings: the library list.
struct MeetingsView: View {
    @Query(sort: \Meeting.createdAt, order: .reverse) private var meetings: [Meeting]

    var body: some View {
        NavigationStack {
            List {
                if meetings.isEmpty {
                    Text("No meetings yet. Record one from the Record tab.")
                        .foregroundStyle(.secondary)
                } else {
                    ForEach(meetings) { meeting in
                        NavigationLink(value: meeting) {
                            MeetingRow(meeting: meeting)
                        }
                    }
                }
            }
            .navigationTitle("Meetings")
            .navigationDestination(for: Meeting.self) { meeting in
                MeetingDetailView(meeting: meeting)
            }
        }
    }
}
