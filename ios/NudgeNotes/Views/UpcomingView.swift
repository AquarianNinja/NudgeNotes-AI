import SwiftUI
import SwiftData

// Snapshot page 21. APP07-F017.2: Coming up list with bot delegation and
// Bot Center. APP07-F017.4: failure alerts carry only specific causes.
// Instructions guide focus; they never authorise the bot. A bot never
// votes, approves, commits or speaks for you.
struct UpcomingView: View {
    struct UpcomingRow: Identifiable {
        let id = UUID()
        let title: String
        let when: String
        let conflict: Bool

        static let demo: [UpcomingRow] = [
            .init(title: "Design review", when: "Today · 14:00", conflict: true),
            .init(title: "Vendor negotiation", when: "Today · 16:30", conflict: false),
            .init(title: "Launch crew sync", when: "Tomorrow · 09:30", conflict: false),
            .init(title: "Budget checkpoint", when: "Tomorrow · 11:00", conflict: false),
            .init(title: "One to one with Maya", when: "Fri · 10:00", conflict: false)
        ]
    }

    @Query(sort: \BotRun.createdAt, order: .reverse) private var runs: [BotRun]
    @Environment(\.modelContext) private var context

    @State private var delegating: UpcomingRow?
    @State private var botLink = ""
    @State private var botInstructions = ""
    @State private var recordingNotice = true

    private var failures: [BotRun] {
        runs.filter { $0.status == .failed }
    }

    var body: some View {
        List {
            Section("Upcoming meetings") {
                ForEach(UpcomingRow.demo) { row in
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text(row.title).font(.headline)
                            if row.conflict {
                                StatusBadge(text: "Clash", tone: .warning)
                            }
                        }
                        Text(row.when).font(.caption).foregroundStyle(.secondary)
                        if row.conflict {
                            Text("This overlaps another meeting. A clash never authorises the bot by itself (APP07-F017.2).")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                        HStack(spacing: 12) {
                            Button("Send bot") { delegating = row }
                            NavigationLink(value: HomeDestination.record) {
                                Text("Record here")
                            }
                        }
                        .font(.subheadline)
                        .buttonStyle(.bordered)
                    }
                    .padding(.vertical, 2)
                }
            }

            Section("Bot Center") {
                if runs.isEmpty {
                    Label("No bots scheduled.", systemImage: "dot.radiowaves.left.and.right")
                        .foregroundStyle(.secondary)
                } else {
                    ForEach(runs) { run in
                        VStack(alignment: .leading, spacing: 2) {
                            HStack {
                                Text(run.title)
                                Spacer()
                                StatusBadge(text: run.status.label, tone: run.status == .failed ? .danger : .accent)
                            }
                            if let cause = run.failureCause {
                                Text(cause).font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
            }

            Section("Failure alerts (APP07-F017.4)") {
                if failures.isEmpty {
                    Label("No bot failures.", systemImage: "checkmark.seal")
                        .foregroundStyle(.secondary)
                } else {
                    ForEach(failures) { run in
                        Label("\(run.title): \(run.failureCause ?? "Unknown cause")",
                              systemImage: "exclamationmark.triangle")
                            .foregroundStyle(.secondary)
                    }
                }
            }

            Section("While you are away") {
                Label("My Absence Briefing — one summary of what happened in every meeting you missed.",
                      systemImage: "moon.zzz")
                Label("Questions for Me — questions raised in meetings you did not attend, waiting for your answer.",
                      systemImage: "questionmark.bubble")
            }
        }
        .navigationTitle("Coming up")
        .navigationBarTitleDisplayMode(.inline)
        .sheet(item: $delegating) { row in
            NavigationStack {
                Form {
                    Section("Bot for \(row.title)") {
                        TextField("Meeting link or calendar entry", text: $botLink)
                        TextField("Instructions for the bot", text: $botInstructions, axis: .vertical)
                            .lineLimit(3...6)
                        Toggle("Recording notice (APP07-F052)", isOn: $recordingNotice)
                    }
                    Section {
                        Text("Instructions guide focus — they never authorise the bot (APP07-F017.2). The meeting notice states that the bot records, so everyone can object before it joins (APP02-F002).")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                        Button("Schedule bot") {
                            context.insert(BotRun(title: row.title, status: .scheduled))
                            delegating = nil
                            botLink = ""
                            botInstructions = ""
                        }
                        .disabled(botLink.isEmpty)
                    } footer: {
                        Text("A bot never votes, approves, commits or speaks for you.")
                    }
                }
                .navigationTitle("Delegate")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Cancel") { delegating = nil }
                    }
                }
            }
        }
    }
}
