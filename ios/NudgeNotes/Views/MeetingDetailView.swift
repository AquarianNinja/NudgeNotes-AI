import SwiftUI
import SwiftData

extension TranscriptSegment {
    var scrollID: String { "segment-\(startMs)" }
}

/// Snapshot page 03. Mirrors /meetings/[id]: notes first, transcript below,
/// evidence chips that jump to the cited moment.
struct MeetingDetailView: View {
    @Environment(\.modelContext) private var context
    private let meetingID: PersistentIdentifier?

    init(meeting: Meeting) {
        self.meetingID = meeting.persistentModelID
    }

    init(meetingID: PersistentIdentifier?) {
        self.meetingID = meetingID
    }

    var body: some View {
        if let id = meetingID,
           let meeting = try? context.model(for: id) as? Meeting {
            content(meeting)
        } else {
            Text("Meeting not found.")
        }
    }

    @ViewBuilder
    private func content(_ meeting: Meeting) -> some View {
        ScrollViewReader { proxy in
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    notesSection(meeting, proxy: proxy)
                    transcriptSection(meeting)
                    bookmarksSection(meeting)
                    thoughtsSection(meeting)
                }
                .padding()
            }
            .navigationTitle(meeting.title)
            .navigationBarTitleDisplayMode(.inline)
        }
    }

    @ViewBuilder
    private func notesSection(_ meeting: Meeting, proxy: ScrollViewProxy) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Notes")
                .font(.title3.weight(.semibold))
            if meeting.sortedNotes.isEmpty {
                Text("No notes yet. What the meeting did not establish is marked below, never guessed.")
                    .foregroundStyle(.secondary)
            } else {
                ForEach(meeting.sortedNotes, id: \.persistentModelID) { note in
                    VStack(alignment: .leading, spacing: 6) {
                        Text(note.heading)
                            .font(.headline)
                        Text(note.text)
                        if let ms = note.evidenceMs {
                            EvidenceChip(startMs: ms) {
                                scrollTo(ms, proxy: proxy)
                            }
                        }
                    }
                    .padding(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Theme.surface, in: RoundedRectangle(cornerRadius: 12))
                }
            }
        }
    }

    @ViewBuilder
    private func transcriptSection(_ meeting: Meeting) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Transcript")
                .font(.title3.weight(.semibold))
            if meeting.sortedSegments.isEmpty {
                Text("Not established")
                    .foregroundStyle(.secondary)
            } else {
                ForEach(meeting.sortedSegments, id: \.persistentModelID) { segment in
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text(segment.speaker)
                                .font(.caption.weight(.semibold))
                            EvidenceChip(startMs: segment.startMs) {}
                        }
                        Text(segment.text)
                    }
                    .id(segment.scrollID)
                    .padding(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Theme.surface, in: RoundedRectangle(cornerRadius: 12))
                }
            }
        }
    }

    @ViewBuilder
    private func bookmarksSection(_ meeting: Meeting) -> some View {
        if !meeting.bookmarks.isEmpty {
            VStack(alignment: .leading, spacing: 8) {
                Text("Bookmarks")
                    .font(.title3.weight(.semibold))
                ForEach(meeting.bookmarks.sorted { $0.startMs < $1.startMs }, id: \.persistentModelID) { bookmark in
                    Label("\(Clock.format(bookmark.startMs))  \(bookmark.label)", systemImage: "bookmark.fill")
                        .font(.subheadline)
                }
            }
        }
    }

    @ViewBuilder
    private func thoughtsSection(_ meeting: Meeting) -> some View {
        if !meeting.thoughts.isEmpty {
            VStack(alignment: .leading, spacing: 8) {
                Text("Private thoughts")
                    .font(.title3.weight(.semibold))
                ForEach(meeting.thoughts.sorted { $0.createdAt < $1.createdAt }, id: \.persistentModelID) { thought in
                    Text(thought.text)
                        .font(.subheadline)
                }
            }
        }
    }

    private func scrollTo(_ ms: Int, proxy: ScrollViewProxy) {
        withAnimation { proxy.scrollTo(targetID(for: ms), anchor: .center) }
    }

    private func targetID(for ms: Int) -> String {
        guard let id = meetingID,
              let meeting = try? context.model(for: id) as? Meeting else { return "transcript-top" }
        return meeting.sortedSegments.last { $0.startMs <= ms }?.scrollID ?? "transcript-top"
    }
}
