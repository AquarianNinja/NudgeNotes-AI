import SwiftUI
import SwiftData

/// Snapshot page 01. Mirrors /home: needs your attention, past meetings.
struct HomeView: View {
    @Query(sort: \Meeting.createdAt, order: .reverse) private var meetings: [Meeting]
    @Query(filter: #Predicate<ActionItem> { !$0.isDone }) private var openActions: [ActionItem]

    var body: some View {
        NavigationStack {
            List {
                Section("Needs your attention") {
                    if openActions.isEmpty {
                        Label("Nothing needs you right now.", systemImage: "checkmark.circle")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(openActions.prefix(3)) { action in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(action.text)
                                if let meeting = action.meeting {
                                    Text(meeting.title)
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }
                    }
                }
                Section("Past meetings") {
                    if meetings.isEmpty {
                        Text("Record your first meeting from the Record tab.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(meetings) { meeting in
                            NavigationLink(value: meeting) {
                                MeetingRow(meeting: meeting)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Home")
            .navigationDestination(for: Meeting.self) { meeting in
                MeetingDetailView(meeting: meeting)
            }
        }
    }
}

struct MeetingRow: View {
    let meeting: Meeting

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(meeting.title)
                .font(.headline)
            HStack(spacing: 8) {
                Text(meeting.createdAt, format: .dateTime.month().day().hour().minute())
                Text(Clock.duration(meeting.durationMs))
                Text(meeting.state.label)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 1)
                    .background(Theme.accentSoft, in: Capsule())
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
        .padding(.vertical, 2)
    }
}
