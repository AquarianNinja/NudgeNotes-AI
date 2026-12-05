import SwiftData
import Testing
@testable import NudgeNotes

struct ClockTests {
    @Test func formatsMillisecondsAsClock() {
        #expect(Clock.format(0) == "0:00")
        #expect(Clock.format(4_000) == "0:04")
        #expect(Clock.format(65_000) == "1:05")
        #expect(Clock.format(3_725_000) == "62:05")
    }

    @Test func negativeTimeClampsToZero() {
        #expect(Clock.format(-500) == "0:00")
    }

    @Test func humanDurations() {
        #expect(Clock.duration(45_000) == "45 sec")
        #expect(Clock.duration(1_512_000) == "25 min 12 sec")
    }
}

struct PauseTrackerTests {
    @Test func elapsedExcludesPausedIntervals() async throws {
        var tracker = RecorderEngine.PauseTracker()
        #expect(tracker.elapsedMs == 0)

        tracker.beginSegment(at: Date(timeIntervalSinceNow: -10))
        #expect(tracker.elapsedMs >= 9_500 && tracker.elapsedMs <= 11_000)

        tracker.endSegment(at: Date(timeIntervalSinceNow: -4))
        let frozen = tracker.elapsedMs
        #expect(frozen >= 5_500 && frozen <= 7_000)

        try await Task.sleep(for: .milliseconds(50))
        #expect(tracker.elapsedMs == frozen)

        tracker.beginSegment()
        #expect(tracker.isRunning)
    }

    @Test func doubleBeginDoesNotResetTheSegment() {
        var tracker = RecorderEngine.PauseTracker()
        tracker.beginSegment(at: Date(timeIntervalSinceNow: -10))
        tracker.beginSegment(at: Date(timeIntervalSinceNow: -1))
        #expect(tracker.elapsedMs >= 9_000)
    }
}

@MainActor
struct MeetingLifecycleTests {
    @Test func stoppingAMeetingHandsItToProcessing() throws {
        let container = try ModelContainer(
            for: Meeting.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let meeting = Meeting(title: "Capture", state: .recording)
        context.insert(meeting)

        let model = AppModel()
        model.finishRecording(meeting: meeting)

        #expect(meeting.state == .processing)
        #expect(meeting.processingStatus == .pending)
        // APP01-F007.3: local audio kept until upload is confirmed.
        #expect(meeting.uploadStatus == .savedOffline)
        #expect(meeting.audioFileName == nil)
    }

    @Test func consentGatesCapture() {
        let model = AppModel()
        #expect(!model.canBeginRecording())
        model.consentConfirmed = true
        #expect(model.canBeginRecording())
    }

    // APP07-F060.1 short-recording Keep/Discard threshold.
    @Test func shortRecordingPromptThreshold() {
        #expect(!AppModel.needsShortRecordingPrompt(durationMs: 0))
        #expect(AppModel.needsShortRecordingPrompt(durationMs: 10_000))
        #expect(!AppModel.needsShortRecordingPrompt(durationMs: 30_000))
        #expect(!AppModel.needsShortRecordingPrompt(durationMs: 90_000))
    }
}

@MainActor
struct ActionCenterTests {
    @Test func openAndDoneGroups() throws {
        let container = try ModelContainer(
            for: Meeting.self, ActionItem.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let meeting = Meeting(title: "Sync")
        context.insert(meeting)
        context.insert(ActionItem(text: "Draft rules", meeting: meeting))
        context.insert(ActionItem(text: "Confirm wording", meeting: meeting, isDone: true))

        let grouped = AppModel.groupActions(meeting.actions)
        #expect(grouped.open.map(\.text) == ["Draft rules"])
        #expect(grouped.done.map(\.text) == ["Confirm wording"])
        #expect(meeting.openActions.count == 1)
    }

    // APP01-F052: categories, attention set, dismissal.
    @Test func categoriesAndAttention() {
        let question = ActionItem(text: "Who owns retries?", kind: .question, status: .needsReview)
        let approval = ActionItem(text: "Approve wording", kind: .approval, status: .pendingResponse)
        let done = ActionItem(text: "Old action", status: .completed)
        let dismissed = ActionItem(text: "Noise", status: .dismissed)

        let groups = AppModel.groupByKind([question, approval, done, dismissed])
        #expect(groups.map(\.kind) == [.question, .approval])
        #expect(groups.first { $0.kind == .question }?.items.count == 1)

        let attention = AppModel.needsMyAttention([question, approval, done, dismissed])
        #expect(attention.count == 2)
        #expect(!attention.contains(where: { $0.status == .completed }))
    }
}

@MainActor
struct SpeakerRenameTests {
    // APP01-F017.1/.2 scope propagation on stable IDs.
    @Test func renameScopePropagation() throws {
        let container = try ModelContainer(
            for: Meeting.self, TranscriptSegment.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let first = Meeting(title: "One")
        let second = Meeting(title: "Two")
        context.insert(first)
        context.insert(second)
        context.insert(TranscriptSegment(speakerID: "spk-1", speaker: "Speaker 1", text: "Hello", startMs: 0, endMs: 1_000, meeting: first))
        context.insert(TranscriptSegment(speakerID: "spk-1", speaker: "Speaker 1", text: "Again", startMs: 2_000, endMs: 3_000, meeting: second))
        context.insert(TranscriptSegment(speakerID: "spk-2", speaker: "Speaker 2", text: "Other", startMs: 4_000, endMs: 5_000, meeting: first))

        AppModel.renameSpeaker(context: context, meeting: first, speakerID: "spk-1", to: "Maya", scope: .thisMeeting)
        #expect(first.segments.first { $0.speakerID == "spk-1" }?.speaker == "Maya")
        #expect(second.segments.first { $0.speakerID == "spk-1" }?.speaker == "Speaker 1")

        AppModel.renameSpeaker(context: context, meeting: first, speakerID: "spk-1", to: "Maya A.", scope: .everywhere)
        #expect(second.segments.first { $0.speakerID == "spk-1" }?.speaker == "Maya A.")
        #expect(first.segments.first { $0.speakerID == "spk-2" }?.speaker == "Speaker 2")
    }
}

@MainActor
struct SearchAndTitleTests {
    // APP07-F047 + APP02-F020: search across titles, notes, transcripts with source filter.
    @Test func searchMatchesTitlesNotesAndTranscripts() {
        let meeting = Meeting(title: "Budget review")
        let segment = TranscriptSegment(speakerID: "spk-1", speaker: "Maya", text: "The deadline moves to Friday", startMs: 12_000, endMs: 15_000, meeting: meeting)
        _ = segment
        meeting.notes.append(NoteSection(heading: "Decisions", text: "Ship on Friday", order: 0, meeting: meeting))

        #expect(AppModel.search("budget", in: [meeting], source: nil).count == 1)
        #expect(AppModel.search("friday", in: [meeting], source: nil).count == 2)
        #expect(AppModel.search("friday", in: [meeting], source: .phone).isEmpty)
        #expect(AppModel.search("", in: [meeting], source: nil).isEmpty)
        #expect(AppModel.search("zzz", in: [meeting], source: nil).isEmpty)
    }

    // APP07-F045: AI title auto-applies only to fallback titles.
    @Test func titlePriorityRules() {
        let fallback = Meeting(title: "Meeting Nov 5", titleSource: .fallback)
        #expect(AppModel.shouldAutoApplyAITitle(fallback))

        let userNamed = Meeting(title: "Kickoff", titleSource: .user)
        #expect(!AppModel.shouldAutoApplyAITitle(userNamed))

        #expect(fallback.titlePriorityRank < userNamed.titlePriorityRank)
    }
}

@MainActor
struct CleanupAndExportTests {
    // APP01-F028/F029/F030: variants and patterns.
    @Test func replacementsApplyVariantsAndPatterns() {
        let rules = [
            ReplacementRule(find: "nudge notes|NudgeNotes", replaceWith: "Nudge Notes"),
            ReplacementRule(find: "meeting-(\\d+)", replaceWith: "session-$1", isPattern: true),
        ]
        #expect(AppModel.applyReplacements("nudge notes and NudgeNotes", rules: rules) == "Nudge Notes and Nudge Notes")
        #expect(AppModel.applyReplacements("see meeting-123", rules: rules) == "see session-123")
        #expect(AppModel.applyReplacements("untouched", rules: []) == "untouched")
    }

    // APP01-F023.1: Copy All excludes My Thoughts unless explicitly opted in.
    @Test func copyAllRespectsThoughtPrivacy() {
        let meeting = Meeting(title: "Sync")
        meeting.notes.append(NoteSection(heading: "Decisions", text: "Ship it", order: 0, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "My private summary", text: "secret", order: 1, isPersonal: true, meeting: meeting))

        let without = AppModel.meetingMarkdown(meeting, includeThoughts: false)
        #expect(without.contains("Decisions"))
        #expect(!without.contains("secret"))

        let with = AppModel.meetingMarkdown(meeting, includeThoughts: true)
        #expect(with.contains("secret"))
    }

    @Test func seedDataIsComplete() throws {
        let container = try ModelContainer(
            for: Meeting.self, TranscriptSegment.self, NoteSection.self,
            ActionItem.self, Bookmark.self, Thought.self,
            TranscriptVersion.self, PhotoMoment.self,
            DictionaryEntry.self, ReplacementRule.self,
            ChatContact.self, ChatConversation.self, ChatMessage.self, ChatInvitation.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let model = AppModel()
        let meeting = model.seedSampleData(context: context)

        #expect(meeting.state == .ready)
        #expect(meeting.sortedSegments.count == 5)
        #expect(meeting.sortedNotes.count == 4)
        #expect(meeting.actions.count == 3)
        #expect(meeting.bookmarks.count == 1)
        #expect(meeting.thoughts.count == 2)
        #expect(meeting.transcriptVersions.count == 1)
        #expect(meeting.photoMoments.count == 1)
        #expect(meeting.sortedNotes[3].isPersonal)
        #expect(meeting.sortedNotes[2].evidenceMs == nil)

        let rooms = try context.fetch(FetchDescriptor<ChatConversation>()).filter { $0.kind == .room }
        #expect(rooms.count == 1)
        #expect(rooms.first?.linkedMeeting?.title == "Product sync")
    }
}

@MainActor
struct TeamChatTests {
    private func makeContainer() throws -> ModelContainer {
        try ModelContainer(
            for: Meeting.self, NoteSection.self, ActionItem.self,
            ChatContact.self, ChatConversation.self, ChatMessage.self, ChatInvitation.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
    }

    // UF-02: bots respond in DMs, and in groups only when @mentioned.
    @Test func botsRespondOnlyWhenDirectOrMentioned() {
        #expect(AppModel.botShouldRespond(isDirectMessage: true, mentionsBot: false))
        #expect(!AppModel.botShouldRespond(isDirectMessage: false, mentionsBot: false))
        #expect(AppModel.botShouldRespond(isDirectMessage: false, mentionsBot: true))
    }

    // APP07-F033: 'internal' = same email domain, case-insensitive.
    @Test func internalContactsShareAnEmailDomain() {
        #expect(AppModel.isInternalContact("maya@NudgeNotes.app", myEmail: "me@nudgenotes.APP"))
        #expect(!AppModel.isInternalContact("ana@contractor.example", myEmail: "me@nudgenotes.app"))
    }

    // UF-02 audience rule: bot replies never include personal note sections.
    @Test func botSummariesHidePersonalSections() {
        let meeting = Meeting(title: "Sync")
        meeting.notes.append(NoteSection(heading: "Decisions", text: "Ship it", order: 0, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "My private summary", text: "secret wording", order: 1, isPersonal: true, meeting: meeting))

        let reply = AppModel.audienceSafeSummary(meeting)
        #expect(reply.contains("Ship it"))
        #expect(!reply.contains("secret wording"))
        #expect(reply.contains("Omitted"))
    }

    // UF-02: read-only bots; approving flows into APP01-F052, declining does not.
    @Test func approvingAProposalCreatesAnAction() throws {
        let container = try makeContainer()
        let context = ModelContext(container)
        let meeting = Meeting(title: "Sync")
        context.insert(meeting)
        let conversation = ChatConversation(kind: .group, title: "Launch crew", linkedMeeting: meeting)
        context.insert(conversation)
        let proposal = ChatMessage(kind: .botProposal, sender: .bot, senderName: "ActionBot", text: "Send the table", approvalStatus: .waiting, conversation: conversation)
        context.insert(proposal)

        let model = AppModel()
        let action = model.approveBotProposal(proposal, in: conversation, context: context)
        #expect(action != nil)
        #expect(proposal.approvalStatus == .approved)
        #expect(meeting.actions.count == 1)
        #expect(meeting.actions.first?.text == "Send the table")

        model.declineBotProposal(proposal)
        #expect(proposal.approvalStatus == .approved)
    }

    // APP02-F005: free-text bot name, 50 characters, whitespace trimmed.
    @Test func botNameIsTrimmedAndCapped() {
        #expect(AppModel.sanitiseBotName("  Notes Buddy  ") == "Notes Buddy")
        let long = String(repeating: "x", count: 80)
        #expect(AppModel.sanitiseBotName(long).count == 50)
    }

    // APP07-F032: chat share card; summary-only suggested, thoughts never auto-shared.
    @Test func chatShareScopesRespectPrivacy() {
        let meeting = Meeting(title: "Sync")
        meeting.notes.append(NoteSection(heading: "Decisions", text: "Ship it", order: 0, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "My private summary", text: "secret", order: 1, isPersonal: true, meeting: meeting))

        let summary = AppModel.chatShareCard(meeting, scope: "Summary only (suggested)")
        #expect(summary.contains("summary only"))
        #expect(!summary.contains("Ship it"))

        let notes = AppModel.chatShareCard(meeting, scope: "Notes")
        #expect(notes.contains("Ship it"))
        #expect(!notes.contains("secret"))

        let full = AppModel.chatShareCard(meeting, scope: "Full meeting")
        #expect(full.contains("Transcript"))
        #expect(!full.contains("secret"))
    }
}

@MainActor
struct MindNoteTests {
    // UF-01: personal note sections never become MindNote branches.
    @Test func branchesExcludePersonalSections() {
        let meeting = Meeting(title: "Sync")
        meeting.notes.append(NoteSection(heading: "Summary", text: "Aligned on the floor.", order: 0, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "My thoughts", text: "Maya seemed softer than expected.", order: 1, isPersonal: true, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "Action items", text: "• You — send the revised table", order: 2, meeting: meeting))

        let branches = AppModel.mindNoteBranches(meeting)
        #expect(branches.count == 2)
        #expect(!branches.contains { $0.title == "My thoughts" })
        #expect(branches[0].bullets == ["You — send the revised table"])
    }

    // UF-01.1: pinned branches sort first and pins persist with the meeting.
    @Test func pinnedBranchesSortFirstAndPersist() throws {
        let container = try ModelContainer(
            for: Meeting.self, NoteSection.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let meeting = Meeting(title: "Sync")
        meeting.notes.append(NoteSection(heading: "Summary", text: "One", order: 0, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "Key moments", text: "Two", order: 1, meeting: meeting))
        meeting.pins = [1]
        context.insert(meeting)
        try context.save()

        let fetched = try context.fetch(FetchDescriptor<Meeting>())
        #expect(fetched.first?.pins == [1])

        let branches = AppModel.mindNoteBranches(meeting)
        #expect(branches.first?.title == "Key moments")
        #expect(branches.first?.pinned == true)
    }
}

@MainActor
struct MultiMeetingReportTests {
    // APP12-F001: the report combines summaries and groups actions by owner.
    @Test func reportCombinesSummariesAndGroupsActions() {
        let first = Meeting(title: "Product sync")
        first.notes.append(NoteSection(heading: "Summary", text: "Held the floor at 12%.", order: 0, meeting: first))
        first.notes.append(NoteSection(heading: "Action items", text: "• You — send revised pricing table\n• Legal — approve discount ladder", order: 1, meeting: first))
        let second = Meeting(title: "Customer interview")
        second.notes.append(NoteSection(heading: "Summary", text: "First-run checklist is skipped.", order: 0, meeting: second))
        second.notes.append(NoteSection(heading: "Action items", text: "• You — revisit checklist copy", order: 1, meeting: second))

        let report = AppModel.multiMeetingReport([first, second])
        #expect(report.contains("Held the floor at 12%."))
        #expect(report.contains("First-run checklist is skipped."))
        #expect(report.contains("### You"))
        #expect(report.contains("send revised pricing table (from Product sync)"))
        #expect(report.contains("revisit checklist copy (from Customer interview)"))
        #expect(report.contains("### Legal"))
    }

    // APP12-F001 honesty rule: personal note sections never enter a report.
    @Test func reportExcludesPersonalSections() {
        let meeting = Meeting(title: "Sync")
        meeting.notes.append(NoteSection(heading: "Summary", text: "Shared summary.", order: 0, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "My thoughts", text: "Private doubt about renewals.", order: 1, isPersonal: true, meeting: meeting))

        let report = AppModel.multiMeetingReport([meeting])
        #expect(report.contains("Shared summary."))
        #expect(!report.contains("Private doubt about renewals"))
    }
}

@MainActor
struct Wave789Tests {
    private func makeMeeting() -> Meeting {
        let meeting = Meeting(title: "Product sync")
        meeting.segments.append(TranscriptSegment(speakerID: "s1", speaker: "Maya", text: "Pricing floor discussion", startMs: 0, endMs: 30_000, meeting: meeting))
        meeting.segments.append(TranscriptSegment(speakerID: "s1", speaker: "Maya", text: "Second long statement about pricing and renewals", startMs: 60_000, endMs: 90_000, meeting: meeting))
        meeting.segments.append(TranscriptSegment(speakerID: "s2", speaker: "You", text: "Agreed", startMs: 120_000, endMs: 135_000, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "Action items", text: "• You — send the revised table\n• Legal — approve the ladder", order: 0, meeting: meeting))
        meeting.notes.append(NoteSection(heading: "My thoughts", text: "Private observation", order: 1, isPersonal: true, meeting: meeting))
        return meeting
    }

    // APP13-F002: talk-time shares come from the transcript, ordered by share.
    @Test func talkTimeSharesComputeAndOrder() {
        let shares = AppModel.talkTimeShares(makeMeeting())
        #expect(shares.count == 2)
        #expect(shares.first?.name == "Maya")
        #expect(shares.first!.percent > shares.last!.percent)
        #expect(shares.allSatisfy { $0.percent >= 0 && $0.percent <= 100 })
    }

    // APP13-F002: owners parsed from "Owner — task" bullets; personal excluded.
    @Test func actionOwnersParseAndExcludePersonal() {
        let owners = AppModel.actionOwners(makeMeeting())
        #expect(owners.count == 2)
        #expect(owners.contains { $0.owner == "You" && $0.task == "send the revised table" })
        #expect(owners.contains { $0.owner == "Legal" })
    }

    // APP07-F051: preview states safeguards; Local Only is optional.
    @Test func migrationPreviewStatesSafeguards() {
        let local = AppModel.migrationPreview(source: "Otter", includeTranscripts: true, includeTags: false, localOnly: true)
        #expect(local.contains("meetings & notes, full transcripts"))
        #expect(local.contains("Local Only"))
        #expect(local.contains("Duplicate-safe"))
        #expect(local.contains("source label"))
        #expect(local.contains("Private by default"))

        let cloud = AppModel.migrationPreview(source: "Granola", includeTranscripts: false, includeTags: true, localOnly: false)
        #expect(cloud.contains("tags & folders"))
        #expect(!cloud.contains("Local Only"))
        #expect(!cloud.contains("full transcripts"))
    }

    // APP10-F003: slots respect minimum notice and working hours.
    @Test func bookingSlotRules() {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "UTC")!
        let now = calendar.date(from: DateComponents(year: 2025, month: 6, day: 2, hour: 10))!

        let noon = calendar.date(from: DateComponents(year: 2025, month: 6, day: 2, hour: 12))!
        #expect(AppModel.isBookable(noon, now: now, minNoticeMinutes: 120, workingHours: 9...18, calendar: calendar))

        let late = calendar.date(from: DateComponents(year: 2025, month: 6, day: 2, hour: 20))!
        #expect(!AppModel.isBookable(late, now: now, minNoticeMinutes: 120, workingHours: 9...18, calendar: calendar))

        let soon = calendar.date(from: DateComponents(year: 2025, month: 6, day: 2, hour: 11))!
        #expect(!AppModel.isBookable(soon, now: now, minNoticeMinutes: 120, workingHours: 9...18, calendar: calendar))

        let slots = AppModel.bookingSlots(from: now, days: 3, hours: [13, 9, 10], calendar: calendar)
        #expect(slots.count == 9)
        #expect(slots == slots.sorted())
    }
}

@MainActor
struct Wave101112Tests {
    // APP07-F017.2: instructions and clashes never authorise the bot.
    @Test func delegationNeverAuthorises() {
        #expect(!AppModel.delegationAuthorises(instructions: "Focus on pricing"))
        #expect(!AppModel.delegationAuthorises(instructions: nil))
    }

    // APP07-F017.2: Coming up spans today plus the next four days.
    @Test func upcomingDaysSpanTodayPlusFour() {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "UTC")!
        let now = calendar.date(from: DateComponents(year: 2025, month: 6, day: 2, hour: 10))!
        let days = AppModel.upcomingDays(from: now, count: 5, calendar: calendar)
        #expect(days.count == 5)
        #expect(days == days.sorted())
        #expect(calendar.isDateInToday(days[0]))
    }

    // APP07-F017.4: alerts carry only the specific recorded causes.
    @Test func botFailureCausesAreSpecific() {
        #expect(AppModel.botFailureCauses.count == 6)
        #expect(AppModel.botFailureCauses.contains("Not admitted from the room"))
        #expect(AppModel.botFailureCauses.contains("Insufficient credits"))
    }

    // APP05-F003: impact covers all surfaces.
    @Test func redactionImpactCoversSurfaces() {
        #expect(AppModel.redactionImpactSurfaces.count == 10)
        #expect(AppModel.redactionImpactSurfaces.contains("Audio"))
        #expect(AppModel.redactionImpactSurfaces.contains("NanoBots"))
    }

    // APP05-F003.1: suggestions flag credentials and card numbers, never delete.
    @Test func aiSuggestionsFlagButNeverDelete() {
        let text = "key sk-abcdefgh12 and card 4242 4242 4242"
        let suggestions = AppModel.aiSensitiveSuggestions(text)
        #expect(suggestions.count == 2)
        #expect(text.contains("sk-abcdefgh12"))
    }

    // APP05-F003: redaction records persist with a status.
    @Test func redactionRecordPersists() throws {
        let container = try ModelContainer(
            for: Meeting.self, RedactionRecord.self,
            configurations: ModelConfiguration(isStoredInMemoryOnly: true)
        )
        let context = ModelContext(container)
        let meeting = Meeting(title: "Sync")
        context.insert(meeting)
        let record = RedactionRecord(reason: "Financial details", passageCount: 2, meeting: meeting)
        context.insert(record)
        try context.save()
        let fetched = try context.fetch(FetchDescriptor<RedactionRecord>())
        #expect(fetched.first?.status.label == "Protected · cleanup pending")
        #expect(fetched.first?.passageCount == 2)
    }

    // APP09-F001: health assessment bounds and issues.
    @Test func audioHealthAssessmentBoundsAndIssues() {
        let moderate = AppModel.audioHealthAssessment(noisePercent: 62, echoPercent: 34, loudnessPercent: 12)
        #expect(moderate.score > 0 && moderate.score < 100)
        #expect(moderate.issues.contains("Some noise"))
        #expect(moderate.issues.contains("Mild to strong reverb"))
        #expect(!moderate.issues.contains("Uneven loudness"))
        let clean = AppModel.audioHealthAssessment(noisePercent: 5, echoPercent: 5, loudnessPercent: 5)
        #expect(clean.issues.isEmpty)
        #expect(clean.score == 100)
    }

    // APP08-F002: five wrong attempts lock the link; correct password before that passes.
    @Test func recapPasswordAttemptsLock() {
        #expect(AppModel.recapLinkAllows(correctPassword: true, wrongAttempts: 4))
        #expect(!AppModel.recapLinkAllows(correctPassword: true, wrongAttempts: 5))
        #expect(!AppModel.recapLinkAllows(correctPassword: false, wrongAttempts: 0))
    }
}
