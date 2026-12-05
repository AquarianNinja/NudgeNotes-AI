import SwiftUI
import SwiftData

// UF-02 R1 sheets: email-based new chats and invitations, meeting sharing with
// summary-only suggested (APP07-F032/F033), NanoBot picker and NanoBot hub.
struct NewChatSheet: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    @Query private var contacts: [ChatContact]
    @State private var mode = 0
    @State private var selectedContact: ChatContact?
    @State private var inviteEmail = ""
    @State private var inviteName = ""
    @State private var groupTitle = ""
    @State private var groupMembers: Set<UUID> = []

    var body: some View {
        NavigationStack {
            Form {
                Picker("Type", selection: $mode) {
                    Text("Direct message").tag(0)
                    Text("Group chat").tag(1)
                    Text("Invite by email").tag(2)
                }
                .pickerStyle(.segmented)

                if mode == 0 {
                    Section("Pick a connection") {
                        ForEach(contacts) { contact in
                            Button {
                                context.insert(ChatConversation(kind: .dm, title: contact.name))
                                dismiss()
                            } label: {
                                VStack(alignment: .leading) {
                                    Text(contact.name)
                                    Text(contact.email).font(.caption).foregroundStyle(.secondary)
                                }
                            }
                        }
                        if contacts.isEmpty {
                            Text("No connections yet — invite someone by email.")
                                .font(.caption).foregroundStyle(.secondary)
                        }
                    }
                } else if mode == 1 {
                    Section("Group chat") {
                        TextField("Group name", text: $groupTitle)
                        ForEach(contacts) { contact in
                            Toggle(contact.name, isOn: Binding(
                                get: { groupMembers.contains(contact.id) },
                                set: { on in
                                    if on { groupMembers.insert(contact.id) } else { groupMembers.remove(contact.id) }
                                }
                            ))
                        }
                        Button("Create group") {
                            let title = groupTitle.trimmingCharacters(in: .whitespaces)
                            guard !title.isEmpty, !groupMembers.isEmpty else { return }
                            context.insert(ChatConversation(kind: .group, title: title))
                            dismiss()
                        }
                        .disabled(groupTitle.trimmingCharacters(in: .whitespaces).isEmpty || groupMembers.isEmpty)
                    }
                } else {
                    Section("Invite by email (UF-02 email-based connections)") {
                        TextField("Name", text: $inviteName)
                        TextField("name@example.com", text: $inviteEmail)
                            .keyboardType(.emailAddress)
                            .textInputAutocapitalization(.never)
                        Button("Send invitation") {
                            let email = inviteEmail.trimmingCharacters(in: .whitespaces)
                            guard email.contains("@") else { return }
                            let name = inviteName.trimmingCharacters(in: .whitespaces)
                            context.insert(ChatContact(name: name.isEmpty ? email : name, email: email))
                            context.insert(ChatInvitation(email: email))
                            dismiss()
                        }
                        .disabled(!inviteEmail.contains("@"))
                    }
                }
            }
            .navigationTitle("New chat")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
        }
    }
}

struct ShareMeetingToChatSheet: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    let conversation: ChatConversation
    @Query(sort: \Meeting.createdAt, order: .reverse) private var meetings: [Meeting]
    @State private var meetingID: PersistentIdentifier?
    @State private var scope = Decisions.chatShareOptions[0]

    private var selected: Meeting? {
        meetings.first { $0.persistentModelID == meetingID && !$0.isDiscarded }
    }

    var body: some View {
        NavigationStack {
            Form {
                Section("Meeting") {
                    Picker("Meeting", selection: $meetingID) {
                        Text("Choose…").tag(PersistentIdentifier?.none)
                        ForEach(meetings.filter { !$0.isDiscarded }) { meeting in
                            Text(meeting.title).tag(PersistentIdentifier?.some(meeting.persistentModelID))
                        }
                    }
                }
                Section {
                    Picker("What to include", selection: $scope) {
                        ForEach(Decisions.chatShareOptions, id: \.self) { Text($0).tag($0) }
                    }
                    .pickerStyle(.inline)
                } footer: {
                    Text("Summary-only is suggested. My Thoughts are never included (APP07-F032/F033).")
                }
                Button("Share into \(conversation.title)") {
                    guard let meeting = selected else { return }
                    context.insert(ChatMessage(
                        kind: .meetingShare,
                        sender: .me,
                        senderName: "You",
                        text: AppModel.chatShareCard(meeting, scope: scope),
                        conversation: conversation
                    ))
                    conversation.lastMessageAt = Date()
                    dismiss()
                }
                .disabled(selected == nil)
            }
            .navigationTitle("Share a meeting")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
        }
    }
}

// UF-02: add one of the nine NanoBots to a chat. Read-only by default; each
// bot shows which budget pays (Pro, BYOK, workspace).
struct BotPickerSheet: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    let conversation: ChatConversation
    @AppStorage("botBudget") private var budget = Decisions.botBudgetSources[0]

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Text(Decisions.chatAudienceRule)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Section("NanoBots") {
                    ForEach(Decisions.nanoBotCatalogue) { bot in
                        Button {
                            context.insert(ChatMessage(
                                kind: .system,
                                sender: .system,
                                senderName: bot.name,
                                text: "\(bot.name) joined. Read-only by default; changes need your approval. Paid from \(budget).",
                                conversation: conversation
                            ))
                            dismiss()
                        } label: {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(bot.name)
                                Text("\(bot.blurb) \u{00b7} reuses \(bot.engine)")
                                    .font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                }
                Section("Budget") {
                    Picker("Paid from", selection: $budget) {
                        ForEach(Decisions.botBudgetSources, id: \.self) { Text($0).tag($0) }
                    }
                    .pickerStyle(.inline)
                }
            }
            .navigationTitle("Add a NanoBot")
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
    }
}

// UF-02 hub: all bots with the APP02-F005 free-text custom name (max 50).
struct BotHubSheet: View {
    @AppStorage("botCustomName") private var customName = ""
    @AppStorage("botBudget") private var budget = Decisions.botBudgetSources[0]

    var body: some View {
        NavigationStack {
            Form {
                Section("NanoBots") {
                    ForEach(Decisions.nanoBotCatalogue) { bot in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(bot.name)
                            Text(bot.blurb).font(.caption).foregroundStyle(.secondary)
                        }
                    }
                }
                Section {
                    TextField("Custom bot name (optional)", text: $customName)
                } header: {
                    Text("APP02-F005 \u{00b7} custom name")
                } footer: {
                    Text("\(AppModel.sanitiseBotName(customName).count)/50 characters. No forced AI marker.")
                }
                Section("Paid from") {
                    Picker("Budget", selection: $budget) {
                        ForEach(Decisions.botBudgetSources, id: \.self) { Text($0).tag($0) }
                    }
                    .pickerStyle(.inline)
                }
                Section {
                    Text(Decisions.chatAudienceRule).font(.caption)
                } footer: {
                    Text("Conversation history only \u{2014} no long-term bot memory at R1 (X-02).")
                }
            }
            .navigationTitle("NanoBots")
        }
    }
}
