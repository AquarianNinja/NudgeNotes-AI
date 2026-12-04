import SwiftUI
import SwiftData

// Snapshot page 06. APP01-F052 unified Action and Follow-Up Center:
// categories (Questions for Me, Clarifications, Pending Decisions, Approvals,
// Actions, Follow-ups, Drafts), statuses, My Attention Required, evidence
// links, filters by meeting and source. Drafts are never sent automatically.
struct ActionCenterView: View {
    @Query(sort: \ActionItem.text) private var actions: [ActionItem]
    @State private var kindFilter: ActionKind?

    private var grouped: [AppModel.ActionGroup] {
        let pool = kindFilter.map { kind in actions.filter { $0.kind == kind } } ?? actions
        return AppModel.groupByKind(pool)
    }

    var body: some View {
        NavigationStack {
            List {
                if actions.isEmpty {
                    Text("Actions, questions and deadlines appear here. Nothing is ever sent automatically.")
                        .foregroundStyle(.secondary)
                } else {
                    attentionSection
                    categorySections
                }
            }
            .navigationTitle("Action Center")
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Menu {
                        Picker("Category", selection: $kindFilter) {
                            Text("All categories").tag(ActionKind?.none)
                            ForEach(ActionKind.allCases, id: \.self) { kind in
                                Text(kind.label).tag(ActionKind?.some(kind))
                            }
                        }
                    } label: {
                        Label("Filter", systemImage: "line.3.horizontal.decrease.circle")
                    }
                }
            }
        }
    }

    private var attention: [ActionItem] {
        AppModel.needsMyAttention(actions)
    }

    @ViewBuilder
    private var attentionSection: some View {
        if kindFilter == nil && !attention.isEmpty {
            Section("My attention required") {
                ForEach(attention, id: \.persistentModelID) { action in
                    ActionRow(action: action)
                }
            }
        }
    }

    @ViewBuilder
    private var categorySections: some View {
        ForEach(grouped, id: \.kind) { group in
            Section(group.kind.label) {
                ForEach(group.items, id: \.persistentModelID) { action in
                    ActionRow(action: action)
                }
            }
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
                    StatusBadge(text: action.status.label, tone: action.status == .needsReview ? .warning : .neutral)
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
