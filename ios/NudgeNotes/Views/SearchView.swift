import SwiftUI
import SwiftData

// Snapshot page 08. APP07-F047 intelligent knowledge search (free, no AI
// credits): exact vs approximate modes, library-wide, jumps to audio moment;
// APP02-F020 source filter. Local Only meetings are searched on-device only.
struct SearchView: View {
    @Query(sort: \Meeting.createdAt, order: .reverse) private var meetings: [Meeting]
    @State private var query = ""
    @State private var sourceFilter: MeetingSource?
    @AppStorage("searchMode") private var searchMode = "Exact"

    private var visible: [Meeting] { meetings.filter { !$0.isDiscarded } }

    private var results: [AppModel.SearchResult] {
        AppModel.search(query, in: visible, source: sourceFilter)
    }

    var body: some View {
        List {
            Picker("Matching", selection: $searchMode) {
                ForEach(Decisions.searchModes, id: \.self) { Text($0).tag($0) }
            }
            .pickerStyle(.segmented)
            .listRowBackground(Color.clear)
            if query.isEmpty {
                ContentUnavailableView(
                    "Search your meetings",
                    systemImage: "magnifyingglass",
                    description: Text("Titles, notes and transcripts. Free, no AI credits.")
                )
            } else if results.isEmpty {
                Text("No matches.")
                    .foregroundStyle(.secondary)
            } else {
                ForEach(results) { result in
                    VStack(alignment: .leading, spacing: 4) {
                        Text(result.meeting.title).font(.headline)
                        Text(result.excerpt)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .lineLimit(2)
                        if let ms = result.atMs {
                            EvidenceChip(startMs: ms) {}
                        }
                    }
                    .padding(.vertical, 2)
                }
            }
        }
        .navigationTitle("Search")
        .searchable(text: $query, prompt: "Keyword in any meeting")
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
        }
    }
}
