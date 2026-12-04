import SwiftUI
import SwiftData

// Snapshot page 09. APP07-F024 Office Diary > My Thoughts: standalone or
// linked to a meeting moment, categories, favourites, search. Private by
// default; never auto-included in shared notes, summaries or exports.
struct DiaryView: View {
    @Query(sort: \Thought.createdAt, order: .reverse) private var thoughts: [Thought]
    @Environment(\.modelContext) private var context
    @State private var query = ""
    @State private var newThought = ""
    @AppStorage("diaryCategory") private var diaryCategory = "General"

    private var visible: [Thought] {
        let base = query.isEmpty ? thoughts : thoughts.filter { $0.text.localizedCaseInsensitiveContains(query) }
        return base
    }

    var body: some View {
        List {
            Section("New thought") {
                TextField("Type or dictate…", text: $newThought, axis: .vertical)
                    .onSubmit(addThought)
                Picker("Category", selection: $diaryCategory) {
                    ForEach(["General", "Writing", "Ideas", "Follow-ups"], id: \.self) { Text($0) }
                }
            }
            Section("My Thoughts") {
                if visible.isEmpty {
                    Text("Nothing here yet. Thoughts stay private and out of exports by default.")
                        .foregroundStyle(.secondary)
                } else {
                    ForEach(visible, id: \.persistentModelID) { thought in
                        HStack(alignment: .top, spacing: 10) {
                            Button {
                                thought.isFavorite.toggle()
                            } label: {
                                Image(systemName: thought.isFavorite ? "star.fill" : "star")
                                    .foregroundStyle(thought.isFavorite ? .orange : Color.secondary)
                            }
                            .buttonStyle(.plain)
                            VStack(alignment: .leading, spacing: 3) {
                                Text(thought.text)
                                HStack(spacing: 6) {
                                    Text(thought.category)
                                    if let meeting = thought.meeting {
                                        Text("· \(meeting.title)")
                                    }
                                    Text(thought.createdAt.formatted(date: .abbreviated, time: .shortened))
                                }
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
        }
        .navigationTitle("Office Diary")
        .searchable(text: $query, prompt: "Search your thoughts")
    }

    private func addThought() {
        let text = newThought.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        context.insert(Thought(text: text, category: diaryCategory))
        newThought = ""
        try? context.save()
    }
}
