import SwiftUI
import SwiftData

/// Snapshot page 06. Mirrors /actions: open actions and deadlines with
/// evidence, done items fade.
struct ActionCenterView: View {
    @Query(sort: \ActionItem.text) private var actions: [ActionItem]

    private var grouped: (open: [ActionItem], done: [ActionItem]) {
        AppModel.groupActions(Array(actions))
    }

    var body: some View {
        NavigationStack {
            List {
                if actions.isEmpty {
                    Text("Actions appear here when a meeting creates one. Nothing is sent automatically.")
                        .foregroundStyle(.secondary)
                } else {
                    if !grouped.open.isEmpty {
                        Section("Open") {
                            ForEach(grouped.open, id: \.persistentModelID) { action in
                                ActionRow(action: action)
                            }
                        }
                    }
                    if !grouped.done.isEmpty {
                        Section("Done") {
                            ForEach(grouped.done, id: \.persistentModelID) { action in
                                ActionRow(action: action)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }
            .navigationTitle("Action Center")
        }
    }
}

struct ActionRow: View {
    @Environment(\.modelContext) private var context
    let action: ActionItem

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Button {
                action.isDone.toggle()
                try? context.save()
            } label: {
                Image(systemName: action.isDone ? "checkmark.circle.fill" : "circle")
                    .font(.title3)
                    .foregroundStyle(action.isDone ? Theme.accent : Color.secondary)
            }
            .buttonStyle(.plain)
            VStack(alignment: .leading, spacing: 4) {
                Text(action.text)
                    .strikethrough(action.isDone)
                HStack(spacing: 8) {
                    if !action.owner.isEmpty {
                        Label(action.owner, systemImage: "person")
                    }
                    if let due = action.dueDate {
                        Label(due.formatted(.dateTime.month(.abbreviated).day()), systemImage: "calendar")
                    }
                    if let ms = action.evidenceMs {
                        EvidenceChip(startMs: ms) {}
                    }
                }
                .font(.caption)
                .foregroundStyle(.secondary)
            }
        }
        .padding(.vertical, 2)
    }
}
