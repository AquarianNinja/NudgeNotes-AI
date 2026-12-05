import SwiftUI
import SwiftData

// Snapshot page 11. UF-02 R1 core: email-based connections, DMs, group chats
// and Meeting Rooms. No workspaces or channels until the team release.
struct TeamChatView: View {
    @Query(sort: \ChatConversation.lastMessageAt, order: .reverse)
    private var conversations: [ChatConversation]
    @Query private var invitations: [ChatInvitation]
    @Query private var messages: [ChatMessage]
    @State private var newChatPresented = false
    @State private var botHubPresented = false

    private var rooms: [ChatConversation] { conversations.filter { $0.kind == .room } }
    private var groups: [ChatConversation] { conversations.filter { $0.kind == .group } }
    private var dms: [ChatConversation] { conversations.filter { $0.kind == .dm } }
    private var pendingInvitations: [ChatInvitation] { invitations.filter { $0.status == .pending } }

    /// UF-02 Activity Center: unread chats, bot proposals awaiting approval.
    private var pendingProposals: [ChatMessage] {
        messages.filter { $0.kind == .botProposal && $0.approvalStatus == .waiting }
    }
    private var unreadTotal: Int { conversations.reduce(0) { $0 + $1.unreadCount } }

    var body: some View {
        List {
            if !pendingInvitations.isEmpty || !pendingProposals.isEmpty {
                Section("Activity") {
                    ForEach(pendingInvitations) { invitation in
                        HStack {
                            Image(systemName: "envelope.badge")
                            VStack(alignment: .leading, spacing: 2) {
                                Text("Invitation to \(invitation.email)").font(.subheadline)
                                Text("Waiting for a response").font(.caption).foregroundStyle(.secondary)
                            }
                        }
                    }
                    ForEach(pendingProposals) { proposal in
                        HStack {
                            Image(systemName: "sparkles")
                            VStack(alignment: .leading, spacing: 2) {
                                Text("\(proposal.senderName) proposal").font(.subheadline)
                                Text(proposal.text).font(.caption).foregroundStyle(.secondary).lineLimit(1)
                            }
                        }
                    }
                }
            }
            Section("Meeting Rooms") {
                if rooms.isEmpty {
                    Text("No Meeting Rooms yet — open a meeting and start one.")
                        .font(.caption).foregroundStyle(.secondary)
                }
                ForEach(rooms) { conversation in
                    NavigationLink(value: conversation) {
                        ConversationRow(conversation: conversation)
                    }
                }
            }
            Section("Groups") {
                ForEach(groups) { conversation in
                    NavigationLink(value: conversation) {
                        ConversationRow(conversation: conversation)
                    }
                }
            }
            Section("Direct messages") {
                ForEach(dms) { conversation in
                    NavigationLink(value: conversation) {
                        ConversationRow(conversation: conversation)
                    }
                }
            }
        }
        .navigationTitle("Team Chat")
        .searchable(text: .constant(""), prompt: "Search chats")
        .navigationDestination(for: ChatConversation.self) { conversation in
            ChatDetailView(conversation: conversation)
        }
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    botHubPresented = true
                } label: {
                    Label("NanoBots", systemImage: "sparkles")
                }
            }
            ToolbarItem(placement: .topBarTrailing) {
                Button {
                    newChatPresented = true
                } label: {
                    Label("New chat", systemImage: "square.and.pencil")
                }
            }
        }
        .sheet(isPresented: $newChatPresented) {
            NewChatSheet()
        }
        .sheet(isPresented: $botHubPresented) {
            BotHubSheet()
        }
    }
}

struct ConversationRow: View {
    let conversation: ChatConversation

    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: icon)
                .foregroundStyle(Theme.accent)
                .frame(width: 24)
            VStack(alignment: .leading, spacing: 2) {
                Text(conversation.title).font(.headline)
                Text(subtitle).font(.caption).foregroundStyle(.secondary).lineLimit(1)
            }
            Spacer()
            if conversation.unreadCount > 0 {
                StatusBadge(text: "\(conversation.unreadCount)", tone: .accent)
            }
        }
        .padding(.vertical, 2)
    }

    private var icon: String {
        switch conversation.kind {
        case .room: return "personalhotspot"
        case .group: return "person.3"
        case .dm: return "person"
        }
    }

    private var subtitle: String {
        if conversation.kind == .room, let meeting = conversation.linkedMeeting {
            return "Linked to \(meeting.title)"
        }
        if let last = conversation.sortedMessages.last {
            return "\(last.senderName): \(last.text)"
        }
        return "No messages yet"
    }
}
