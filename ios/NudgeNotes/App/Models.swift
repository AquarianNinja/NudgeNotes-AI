import Foundation
import SwiftData

// APP01-F007.1 processing statuses; APP01-F007.3 upload statuses (M01).
enum MeetingState: String, Codable {
    case recording
    case processing
    case ready

    var label: String {
        switch self {
        case .recording: return "Recording"
        case .processing: return "Processing"
        case .ready: return "Ready"
        }
    }
}

// APP01-F007.1: Pending, Transcribing, Generating Notes, Completed, Paused, Failed.
enum ProcessingStatus: String, Codable, CaseIterable {
    case pending
    case transcribing
    case generatingNotes
    case completed
    case paused
    case failed

    var label: String {
        switch self {
        case .pending: return "Waiting to start"
        case .transcribing: return "Transcribing"
        case .generatingNotes: return "Generating notes"
        case .completed: return "Completed"
        case .paused: return "Paused"
        case .failed: return "Failed"
        }
    }
}

// APP01-F007.2 honest states: 100% only when complete; transcript vs notes distinguished.
enum NotesStatus: String, Codable {
    case none
    case transcriptReady
    case notesReady
    case estimateUnavailable

    var label: String {
        switch self {
        case .none: return "Not established"
        case .transcriptReady: return "Transcript ready"
        case .notesReady: return "AI notes ready"
        case .estimateUnavailable: return "Estimate unavailable"
        }
    }
}

// APP01-F007.3: Saved Offline, Waiting for Connection, Queued, Uploading, Uploaded, Paused, Upload Failed.
enum UploadStatus: String, Codable, CaseIterable {
    case savedOffline
    case waitingForConnection
    case queued
    case uploading
    case uploaded
    case paused
    case uploadFailed

    var label: String {
        switch self {
        case .savedOffline: return "Saved locally"
        case .waitingForConnection: return "Waiting for connection"
        case .queued: return "Queued"
        case .uploading: return "Uploading"
        case .uploaded: return "Uploaded"
        case .paused: return "Paused"
        case .uploadFailed: return "Upload failed"
        }
    }
}

// APP02-F020 source filter: Phone, Desktop, Bot, Watch, Imported file, Migrated, Shared with me.
enum MeetingSource: String, Codable, CaseIterable {
    case phone
    case desktop
    case bot
    case watch
    case importedFile
    case migrated
    case sharedWithMe

    var label: String {
        switch self {
        case .phone: return "Phone"
        case .desktop: return "Desktop"
        case .bot: return "Bot"
        case .watch: return "Watch"
        case .importedFile: return "Imported file"
        case .migrated: return "Migrated"
        case .sharedWithMe: return "Shared with me"
        }
    }
}

// APP07-F045 title priority: user > calendar > AI > date/time fallback.
enum TitleSource: String, Codable {
    case user
    case calendar
    case ai
    case fallback

    var label: String {
        switch self {
        case .user: return "You named this"
        case .calendar: return "From calendar"
        case .ai: return "AI suggestion"
        case .fallback: return "Date and time"
        }
    }
}

// APP01-F052 categories, condensed to the R1 core set.
enum ActionKind: String, Codable, CaseIterable {
    case action
    case question
    case clarification
    case pendingDecision
    case approval
    case followUp
    case draftResponse

    var label: String {
        switch self {
        case .action: return "Assigned actions"
        case .question: return "Questions for me"
        case .clarification: return "Clarifications required"
        case .pendingDecision: return "Pending decisions"
        case .approval: return "Approval requests"
        case .followUp: return "Suggested follow-ups"
        case .draftResponse: return "Draft responses"
        }
    }
}

// APP01-F052 statuses.
enum ActionStatus: String, Codable, CaseIterable {
    case needsReview
    case pendingResponse
    case draftPrepared
    case answered
    case completed
    case dismissed

    var label: String {
        switch self {
        case .needsReview: return "Needs review"
        case .pendingResponse: return "Pending response"
        case .draftPrepared: return "Draft prepared"
        case .answered: return "Answered"
        case .completed: return "Completed"
        case .dismissed: return "Dismissed"
        }
    }
}

@Model
final class Meeting {
    var title: String
    var createdAt: Date
    var durationMs: Int
    var stateRaw: String
    var audioFileName: String?
    var sourceRaw: String
    var language: String
    var titleSourceRaw: String
    var processingStatusRaw: String
    var notesStatusRaw: String
    var uploadStatusRaw: String
    var processingPercent: Int
    var discardedAt: Date?

    // UF-01.1: pinned MindNote branch indexes, persisted with the meeting.
    var pins: [Int] = []

    @Relationship(deleteRule: .cascade, inverse: \TranscriptSegment.meeting)
    var segments: [TranscriptSegment] = []

    @Relationship(deleteRule: .cascade, inverse: \NoteSection.meeting)
    var notes: [NoteSection] = []

    @Relationship(deleteRule: .cascade, inverse: \ActionItem.meeting)
    var actions: [ActionItem] = []

    @Relationship(deleteRule: .cascade, inverse: \Bookmark.meeting)
    var bookmarks: [Bookmark] = []

    @Relationship(deleteRule: .cascade, inverse: \Thought.meeting)
    var thoughts: [Thought] = []

    @Relationship(deleteRule: .cascade, inverse: \TranscriptVersion.meeting)
    var transcriptVersions: [TranscriptVersion] = []

    @Relationship(deleteRule: .cascade, inverse: \PhotoMoment.meeting)
    var photoMoments: [PhotoMoment] = []

    init(
        title: String,
        createdAt: Date = Date(),
        durationMs: Int = 0,
        state: MeetingState = .recording,
        audioFileName: String? = nil,
        source: MeetingSource = .phone,
        language: String = "English",
        titleSource: TitleSource = .fallback
    ) {
        self.title = title
        self.createdAt = createdAt
        self.durationMs = durationMs
        self.stateRaw = state.rawValue
        self.audioFileName = audioFileName
        self.sourceRaw = source.rawValue
        self.language = language
        self.titleSourceRaw = titleSource.rawValue
        self.processingStatusRaw = ProcessingStatus.completed.rawValue
        self.notesStatusRaw = NotesStatus.none.rawValue
        self.uploadStatusRaw = UploadStatus.uploaded.rawValue
        self.processingPercent = 100
    }

    var state: MeetingState {
        get { MeetingState(rawValue: stateRaw) ?? .ready }
        set { stateRaw = newValue.rawValue }
    }

    var source: MeetingSource {
        get { MeetingSource(rawValue: sourceRaw) ?? .phone }
        set { sourceRaw = newValue.rawValue }
    }

    var titleSource: TitleSource {
        get { TitleSource(rawValue: titleSourceRaw) ?? .fallback }
        set { titleSourceRaw = newValue.rawValue }
    }

    var processingStatus: ProcessingStatus {
        get { ProcessingStatus(rawValue: processingStatusRaw) ?? .completed }
        set { processingStatusRaw = newValue.rawValue }
    }

    var notesStatus: NotesStatus {
        get { NotesStatus(rawValue: notesStatusRaw) ?? .none }
        set { notesStatusRaw = newValue.rawValue }
    }

    var uploadStatus: UploadStatus {
        get { UploadStatus(rawValue: uploadStatusRaw) ?? .uploaded }
        set { uploadStatusRaw = newValue.rawValue }
    }

    var isDiscarded: Bool { discardedAt != nil }

    var sortedSegments: [TranscriptSegment] {
        segments.sorted { $0.startMs < $1.startMs }
    }

    var sortedNotes: [NoteSection] {
        notes.sorted { $0.order < $1.order }
    }

    var openActions: [ActionItem] {
        actions.filter { $0.status != .completed && $0.status != .dismissed }
    }

    /// APP07-F045: user > calendar > AI > date/time fallback.
    var titlePriorityRank: Int {
        switch titleSource {
        case .user: return 0
        case .calendar: return 1
        case .ai: return 2
        case .fallback: return 3
        }
    }
}

@Model
final class TranscriptSegment {
    var speakerID: String
    var speaker: String
    var text: String
    var startMs: Int
    var endMs: Int
    var channel: Int
    var isEdited: Bool
    var meeting: Meeting?

    init(
        speakerID: String,
        speaker: String,
        text: String,
        startMs: Int,
        endMs: Int,
        channel: Int = 0,
        isEdited: Bool = false,
        meeting: Meeting? = nil
    ) {
        self.speakerID = speakerID
        self.speaker = speaker
        self.text = text
        self.startMs = startMs
        self.endMs = endMs
        self.channel = channel
        self.isEdited = isEdited
        self.meeting = meeting
    }
}

// APP01-F008: every transcription run kept as its own version; live transcript is one too.
@Model
final class TranscriptVersion {
    var name: String
    var engine: String
    var createdAt: Date
    var isActive: Bool
    var meeting: Meeting?

    init(name: String, engine: String, createdAt: Date = Date(), isActive: Bool = false, meeting: Meeting? = nil) {
        self.name = name
        self.engine = engine
        self.createdAt = createdAt
        self.isActive = isActive
        self.meeting = meeting
    }
}

@Model
final class NoteSection {
    var heading: String
    var text: String
    var order: Int
    var evidenceMs: Int?
    var isPersonal: Bool
    var meeting: Meeting?

    init(
        heading: String,
        text: String,
        order: Int,
        evidenceMs: Int? = nil,
        isPersonal: Bool = false,
        meeting: Meeting? = nil
    ) {
        self.heading = heading
        self.text = text
        self.order = order
        self.evidenceMs = evidenceMs
        self.isPersonal = isPersonal
        self.meeting = meeting
    }
}

// APP01-F052: one centre for actions, questions, clarifications, approvals and drafts.
@Model
final class ActionItem {
    var text: String
    var owner: String
    var dueDate: Date?
    var kindRaw: String
    var statusRaw: String
    var evidenceMs: Int?
    var meeting: Meeting?

    init(
        text: String,
        owner: String = "",
        dueDate: Date? = nil,
        kind: ActionKind = .action,
        status: ActionStatus = .needsReview,
        evidenceMs: Int? = nil,
        meeting: Meeting? = nil
    ) {
        self.text = text
        self.owner = owner
        self.dueDate = dueDate
        self.kindRaw = kind.rawValue
        self.statusRaw = status.rawValue
        self.evidenceMs = evidenceMs
        self.meeting = meeting
    }

    var kind: ActionKind {
        get { ActionKind(rawValue: kindRaw) ?? .action }
        set { kindRaw = newValue.rawValue }
    }

    var status: ActionStatus {
        get { ActionStatus(rawValue: statusRaw) ?? .needsReview }
        set { statusRaw = newValue.rawValue }
    }

    var isDone: Bool {
        get { status == .completed }
        set { status = newValue ? .completed : .needsReview }
    }
}

@Model
final class Bookmark {
    var startMs: Int
    var label: String
    var meeting: Meeting?

    init(startMs: Int, label: String, meeting: Meeting? = nil) {
        self.startMs = startMs
        self.label = label
        self.meeting = meeting
    }
}

// APP07-F024: private by default; linked to a meeting moment or standalone.
@Model
final class Thought {
    var text: String
    var createdAt: Date
    var category: String
    var isFavorite: Bool
    var meeting: Meeting?

    init(
        text: String,
        createdAt: Date = Date(),
        category: String = "General",
        isFavorite: Bool = false,
        meeting: Meeting? = nil
    ) {
        self.text = text
        self.createdAt = createdAt
        self.category = category
        self.isFavorite = isFavorite
        self.meeting = meeting
    }
}

// APP13-F001 photo moments: their text becomes searchable.
@Model
final class PhotoMoment {
    var createdAt: Date
    var atMs: Int
    var note: String
    var meeting: Meeting?

    init(createdAt: Date = Date(), atMs: Int = 0, note: String = "", meeting: Meeting? = nil) {
        self.createdAt = createdAt
        self.atMs = atMs
        self.note = note
        self.meeting = meeting
    }
}

// APP01-F011 dictionary entries with a category toggle.
@Model
final class DictionaryEntry {
    var term: String
    var category: String
    var isEnabled: Bool
    var isLearned: Bool

    init(term: String, category: String, isEnabled: Bool = true, isLearned: Bool = false) {
        self.term = term
        self.category = category
        self.isEnabled = isEnabled
        self.isLearned = isLearned
    }
}

// APP01-F028/F029/F030 replacements: variants and simple patterns.
@Model
final class ReplacementRule {
    var find: String
    var replaceWith: String
    var isPattern: Bool

    init(find: String, replaceWith: String, isPattern: Bool = false) {
        self.find = find
        self.replaceWith = replaceWith
        self.isPattern = isPattern
    }
}

// UF-02 R1 core: DMs, group chats and Meeting Rooms. No workspaces or channels
// until the team release.
enum ChatKind: String, Codable, CaseIterable {
    case dm
    case group
    case room

    var label: String {
        switch self {
        case .dm: return "Direct message"
        case .group: return "Group chat"
        case .room: return "Meeting Room"
        }
    }
}

enum ChatSenderKind: String, Codable {
    case me
    case contact
    case bot
    case system
}

// Message kinds: plain text, a shared meeting card, a bot proposal awaiting
// approval, and system notices.
enum ChatMessageKind: String, Codable {
    case text
    case meetingShare
    case botProposal
    case system
}

// X-05 invitation state machine: Pending, Accepted, Declined.
enum InvitationStatus: String, Codable, CaseIterable {
    case pending
    case accepted
    case declined

    var label: String {
        switch self {
        case .pending: return "Pending"
        case .accepted: return "Accepted"
        case .declined: return "Declined"
        }
    }
}

// Approval state for read-only bot proposals (UF-02: approval for changes).
enum BotApprovalStatus: String, Codable {
    case waiting
    case approved
    case declined

    var label: String {
        switch self {
        case .waiting: return "Awaiting approval"
        case .approved: return "Approved"
        case .declined: return "Declined"
        }
    }
}

// Email-based connection (UF-02). 'Internal' = same email domain (APP07-F033).
@Model
final class ChatContact {
    var name: String
    var email: String
    var createdAt: Date

    init(name: String, email: String, createdAt: Date = Date()) {
        self.name = name
        self.email = email
        self.createdAt = createdAt
    }
}

@Model
final class ChatConversation {
    var kindRaw: String
    var title: String
    var createdAt: Date
    var lastMessageAt: Date
    var unreadCount: Int
    var linkedMeeting: Meeting?

    @Relationship(deleteRule: .cascade, inverse: \ChatMessage.conversation)
    var messages: [ChatMessage] = []

    init(
        kind: ChatKind,
        title: String,
        createdAt: Date = Date(),
        linkedMeeting: Meeting? = nil
    ) {
        self.kindRaw = kind.rawValue
        self.title = title
        self.createdAt = createdAt
        self.lastMessageAt = createdAt
        self.unreadCount = 0
        self.linkedMeeting = linkedMeeting
    }

    var kind: ChatKind {
        get { ChatKind(rawValue: kindRaw) ?? .dm }
        set { kindRaw = newValue.rawValue }
    }

    var sortedMessages: [ChatMessage] {
        messages.sorted { $0.createdAt < $1.createdAt }
    }
}

@Model
final class ChatMessage {
    var kindRaw: String
    var senderRaw: String
    var senderName: String
    var text: String
    var createdAt: Date
    // UF-02 offline drafts: typed while offline, sent when connected.
    var isDraft: Bool
    var mentionsBot: Bool
    var approvalStatusRaw: String
    var conversation: ChatConversation?

    init(
        kind: ChatMessageKind = .text,
        sender: ChatSenderKind,
        senderName: String,
        text: String,
        createdAt: Date = Date(),
        isDraft: Bool = false,
        mentionsBot: Bool = false,
        approvalStatus: BotApprovalStatus? = nil,
        conversation: ChatConversation? = nil
    ) {
        self.kindRaw = kind.rawValue
        self.senderRaw = sender.rawValue
        self.senderName = senderName
        self.text = text
        self.createdAt = createdAt
        self.isDraft = isDraft
        self.mentionsBot = mentionsBot
        self.approvalStatusRaw = approvalStatus?.rawValue ?? ""
        self.conversation = conversation
    }

    var kind: ChatMessageKind {
        get { ChatMessageKind(rawValue: kindRaw) ?? .text }
        set { kindRaw = newValue.rawValue }
    }

    var sender: ChatSenderKind {
        get { ChatSenderKind(rawValue: senderRaw) ?? .contact }
        set { senderRaw = newValue.rawValue }
    }

    var approvalStatus: BotApprovalStatus? {
        get { BotApprovalStatus(rawValue: approvalStatusRaw) }
        set { approvalStatusRaw = newValue?.rawValue ?? "" }
    }
}

// Email invitations to connect (UF-02 R1: email-based connections).
@Model
final class ChatInvitation {
    var email: String
    var statusRaw: String
    var createdAt: Date

    init(email: String, status: InvitationStatus = .pending, createdAt: Date = Date()) {
        self.email = email
        self.statusRaw = status.rawValue
        self.createdAt = createdAt
    }

    var status: InvitationStatus {
        get { InvitationStatus(rawValue: statusRaw) ?? .pending }
        set { statusRaw = newValue.rawValue }
    }
}

// MARK: Upcoming list and Bot Center (APP07-F017.2, APP07-F017.4)

enum BotRunStatus: String, Codable {
    case scheduled, joining, waiting, recording, processing, completed, failed, cancelled

    var label: String {
        rawValue.prefix(1).uppercased() + rawValue.dropFirst()
    }
}

@Model
final class BotRun {
    var title: String
    var statusRaw: String
    var failureCause: String?
    var createdAt: Date

    init(title: String, status: BotRunStatus = .scheduled, failureCause: String? = nil, createdAt: Date = Date()) {
        self.title = title
        self.statusRaw = status.rawValue
        self.failureCause = failureCause
        self.createdAt = createdAt
    }

    var status: BotRunStatus {
        get { BotRunStatus(rawValue: statusRaw) ?? .scheduled }
        set { statusRaw = newValue.rawValue }
    }
}

// MARK: Sensitive Content Redaction Studio (APP05-F003)

enum RedactionStatus: String, Codable {
    case protectedCleanupPending
    case inProgress
    case reviewRequired
    case verified
    case restrictedByRetention
    case externalCopyNotRecalled

    var label: String {
        switch self {
        case .protectedCleanupPending: return "Protected · cleanup pending"
        case .inProgress: return "Redaction in progress"
        case .reviewRequired: return "Review required"
        case .verified: return "Verified redaction"
        case .restrictedByRetention: return "Restricted by retention policy"
        case .externalCopyNotRecalled: return "External copy not recalled"
        }
    }
}

@Model
final class RedactionRecord {
    var reason: String
    var statusRaw: String
    var passageCount: Int
    var createdAt: Date
    var meeting: Meeting?

    init(reason: String, status: RedactionStatus = .protectedCleanupPending, passageCount: Int = 0, meeting: Meeting? = nil) {
        self.reason = reason
        self.statusRaw = status.rawValue
        self.passageCount = passageCount
        self.createdAt = Date()
        self.meeting = meeting
    }

    var status: RedactionStatus {
        get { RedactionStatus(rawValue: statusRaw) ?? .protectedCleanupPending }
        set { statusRaw = newValue.rawValue }
    }
}

enum Clock {
    static func format(_ ms: Int) -> String {
        let total = max(0, ms) / 1000
        return String(format: "%d:%02d", total / 60, total % 60)
    }

    static func duration(_ ms: Int) -> String {
        let total = max(0, ms) / 1000
        if total < 60 { return "\(total) sec" }
        return String(format: "%d min %02d sec", total / 60, total % 60)
    }
}
