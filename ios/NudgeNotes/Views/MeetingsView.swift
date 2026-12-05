import SwiftUI
import SwiftData

// Snapshot page 02. APP07-F047 library search · APP02-F020 source filter ·
// APP07-F060.2 discard with recovery · APP07-F045 intelligent titles shown
// with their source.
struct MeetingsView: View {
    @Query(sort: \Meeting.createdAt, order: .reverse) private var meetings: [Meeting]
    @State private var query = ""
    @State private var sourceFilter: MeetingSource?

    private var visible: [Meeting] {
        meetings.filter { !$0.isDiscarded }
    }

    var body: some View {
        NavigationStack {
            List {
                if query.isEmpty {
                    librarySection(visible.filter { sourceFilter == nil || $0.source == sourceFilter })
                } else {
                    let results = AppModel.search(query, in: visible, source: sourceFilter)
                    if results.isEmpty {
                        Text("No matches in titles, notes or transcripts.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(results) { result in
                            NavigationLink(value: result.meeting) {
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(result.meeting.title).font(.headline)
                                    Text(result.excerpt)
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                        .lineLimit(2)
                                }
                            }
                        }
                    }
                }
            }
            .navigationTitle("Meetings")
            .searchable(text: $query, prompt: "Search titles, notes, transcripts")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Menu {
                        Picker("Source", selection: $sourceFilter) {
                            Text("All sources").tag(MeetingSource?.none)
                            ForEach(MeetingSource.allCases, id: \.self) { source in
                                Text(source.label).tag(MeetingSource?.some(source))
                            }
                        }
                    } label: {
                        Label("Filter", systemImage: "line.3.horizontal.decrease.circle")
                    }
                }
                ToolbarItem(placement: .topBarTrailing) {
                    // APP12-F001: multi-meeting reports entry.
                    NavigationLink {
                        ReportsView()
                    } label: {
                        Label("Reports", systemImage: "doc.on.doc")
                    }
                }
            }
            .navigationDestination(for: Meeting.self) { meeting in
                MeetingDetailView(meeting: meeting)
            }
        }
    }

    @ViewBuilder
    private func librarySection(_ items: [Meeting]) -> some View {
        if items.isEmpty {
            Text("No meetings yet. Record one from the Record tab.")
                .foregroundStyle(.secondary)
        } else {
            ForEach(items) { meeting in
                NavigationLink(value: meeting) {
                    MeetingRow(meeting: meeting)
                }
            }
        }
    }
}
