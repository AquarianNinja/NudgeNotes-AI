import SwiftUI
import SwiftData

// UF-02 R1: chat thread for DMs, groups and Meeting Rooms. Bots reply only in
// DMs or when @mentioned; sharing a meeting into chat follows APP07-F032/F033
// with summary-only suggested; drafts typed offline are kept and marked.
struct ChatDetailView: View {
    @Environment(\.modelContext) private var context
    @Bindable var conversation: ChatConversation
    @Query private var contacts: [ChatContact]
    @State private var draft = ""
    @State private var sharePresented = false
    @State private var botPickerPresented = false

    var body: some View {
        VStack(spacing: 0) {
            if conversation.kind == .room, let meeting = conversation.linkedMeeting {
                roomHeader(meeting)
            }
            messagesList
            inputBar
        }
        .navigationTitle(conversation.title)
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Menu {
                    Button { sharePresented = true } label: {
                        Label("Share a meeting", systemImage: "square.and.arrow.up")
                    }
                    Button { botPickerPresented = true } label: {
                        Label("Add a NanoBot", systemImage: "sparkles")
                    }
                } label: {
                    Label("More", systemImage: "ellipsis.circle")
                }
            }
        }
        .sheet(isPresented: $sharePresented) {
            ShareMeetingToChatSheet(conversation: conversation)
        }
        .sheet(isPresented: $botPickerPresented) {
            BotPickerSheet(conversation: conversation)
        }
        .onAppear { conversation.unreadCount = 0 }
    }

    // MARK: Meeting Room header (UF-02: rooms are linked to meetings)

    @ViewBuilder
    private func roomHeader(_ meeting: Meeting) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Image(systemName: "personalhotspot").foregroundStyle(Theme.accent)
                Text(meeting.title).font(.subheadline.weight(.semibold))
                Spacer()
                Text(meeting.notesStatus.label).font(.caption2).foregroundStyle(.secondary)
            }
            Text("Summary-only sharing is suggested for this room (APP07-F032).")
                .font(.caption2)
                .foregroundStyle(.secondary)
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.accentSoft)
    }

    // MARK: Messages

    private var messagesList: some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 10) {
                    ForEach(conversation.sortedMessages) { message in
                        MessageBubble(message: message, conversation: conversation)
                            .id(message.persistentModelID)
                    }
                }
                .padding(12)
            }
            .onChange(of: conversation.messages.count) { _, _ in
                if let last = conversation.sortedMessages.last {
                    proxy.scrollTo(last.persistentModelID, anchor: .bottom)
                }
            }
        }
    }

    // MARK: Input

    private var inputBar: some View {
        HStack(spacing: 8) {
            TextField("Message", text: $draft, axis: .vertical)
                .textFieldStyle(.roundedBorder)
                .lineLimit(1...4)
            Button {
                sendDraft()
            } label: {
                Image(systemName: "arrow.up.circle.fill")
                    .font(.title2)
                    .foregroundStyle(Theme.accent)
            }
            .disabled(draft.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
        }
        .padding(10)
        .background(Color(uiColor: .secondarySystemGroupedBackground))
    }

    private func sendDraft() {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        draft = ""
        let mentions = Decisions.nanoBotCatalogue.contains { text.localizedCaseInsensitiveContains($0.name) }
        context.insert(ChatMessage(
            sender: .me,
            senderName: "You",
            text: text,
            mentionsBot: mentions,
            conversation: conversation
        ))
        conversation.lastMessageAt = Date()
        respondIfBotMentioned(text: text)
    }

    /// UF-02: bots answer in DMs automatically, in groups only when @mentioned.
    private func respondIfBotMentioned(text: String) {
        let isDM = conversation.kind == .dm
        guard AppModel.botShouldRespond(isDirectMessage: isDM, mentionsBot: mentions) else { return }
        let mentioned = Decisions.nanoBotCatalogue.first { text.localizedCaseInsensitiveContains($0.name) }
        let botName = mentioned?.name ?? "SummaryBot"
        let reply: String
        if let meeting = conversation.linkedMeeting {
            reply = AppModel.audienceSafeSummary(meeting)
        } else {
            reply = "Here is what everyone in this chat can see. Nothing private was included."
        }
        context.insert(ChatMessage(
            sender: .bot,
            senderName: botName,
            text: reply,
            mentionsBot: true,
            conversation: conversation
        ))
        conversation.lastMessageAt = Date()
    }

    private var mentions: Bool {
        Decisions.nanoBotCatalogue.contains { draft.localizedCaseInsensitiveContains($0.name) }
    }
}

// MARK: - Message bubble

struct MessageBubble: View {
    @Environment(\.modelContext) private var context
    let message: ChatMessage
    let conversation: ChatConversation

    var body: some View {
        switch message.kind {
        case .system:
            Text(message.text)
                .font(.caption2)
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, alignment: .center)
                .padding(.vertical, 2)
        case .meetingShare:
            shareCard
        case .botProposal:
            proposalCard
        case .text:
            bubble
        }
    }

    private var isMine: Bool { message.sender == .me }

    private var bubble: some View {
        VStack(alignment: isMine ? .trailing : .leading, spacing: 3) {
            HStack(spacing: 6) {
                if message.sender == .bot {
                    Image(systemName: "sparkles").font(.caption2).foregroundStyle(Theme.accent)
                }
                Text(message.senderName).font(.caption2.weight(.semibold))
                if message.isDraft {
                    StatusBadge(text: "Draft \u{2014} offline", tone: .warning)
                }
            }
            Text(message.text)
                .font(.subheadline)
                .padding(10)
                .background(isMine ? Theme.accentSoft : Color(uiColor: .secondarySystemGroupedBackground),
                            in: RoundedRectangle(cornerRadius: 14))
        }
        .frame(maxWidth: .infinity, alignment: isMine ? .trailing : .leading)
    }

    private var shareCard: some View {
        VStack(alignment: .leading, spacing: 5) {
            Label("Shared meeting", systemImage: "square.and.arrow.up.on.square")
                .font(.caption.weight(.semibold))
                .foregroundStyle(Theme.accent)
            Text(message.text).font(.subheadline)
        }
        .padding(10)
        .background(Theme.accentSoft, in: RoundedRectangle(cornerRadius: 14))
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    /// UF-02: bots are read-only; proposed changes need explicit approval and
    /// flow into APP01-F052 only.
    private var proposalCard: some View {
        VStack(alignment: .leading, spacing: 8) {
            Label("\(message.senderName) \u{2014} proposal", systemImage: "sparkles")
                .font(.caption.weight(.semibold))
                .foregroundStyle(Theme.accent)
            Text(message.text).font(.subheadline)
            switch message.approvalStatus {
            case .waiting:
                HStack(spacing: 8) {
                    Button("Approve") {
                        approve()
                    }
                    .buttonStyle(.borderedProminent)
                    Button("Decline", role: .destructive) {
                        message.approvalStatus = .declined
                    }
                    .buttonStyle(.bordered)
                }
                .font(.subheadline)
            case .some(.approved):
                Text("Approved \u{2014} added to the Action Center").font(.caption).foregroundStyle(.secondary)
            case .some(.declined):
                Text("Declined").font(.caption).foregroundStyle(.secondary)
            case .none:
                EmptyView()
            }
        }
        .padding(10)
        .background(Color(uiColor: .secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 14))
        .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func approve() {
        _ = AppModel.approveBotProposal(
            message,
            in: conversation,
            context: context
        )
    }
}
