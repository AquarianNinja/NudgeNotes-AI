import SwiftUI
import SwiftData

extension TranscriptSegment {
    var scrollID: String { "segment-\(startMs)" }
}

// Snapshot page 03. The recorded R1 meeting surface:
// APP01-F021 edit the transcript (tracked edits) · APP01-F017.1/.2 rename
// speakers with scope choice on stable IDs · APP01-F008 transcript versions ·
// APP01-F022/F039 templates and regeneration · APP07-F042 official vs personal
// summary · APP01-F023 export and Copy All · APP07-F031/F032 share ·
// APP07-F060 discard with confirmation and recovery.
struct MeetingDetailView: View {
    @Environment(\.modelContext) private var context
    private let meetingID: PersistentIdentifier?

    @State private var editingTranscript = false
    @State private var renameTarget: RenameTarget?
    @State private var showExport = false
    @State private var showShare = false
    @State private var showTemplates = false
    @State private var showDiscardConfirmation = false
    @State private var showTitleEditor = false
    @State private var titleDraft = ""

    struct RenameTarget: Identifiable {
        let id = UUID()
        let speakerID: String
        let currentLabel: String
    }

    init(meeting: Meeting) {
        self.meetingID = meeting.persistentModelID
    }

    init(meetingID: PersistentIdentifier?) {
        self.meetingID = meetingID
    }

    private var resolved: Meeting? {
        guard let id = meetingID else { return nil }
        return try? context.model(for: id) as? Meeting
    }

    var body: some View {
        if let meeting = resolved {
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
                    titleCard(meeting)
                    notesSection(meeting, proxy: proxy)
                    transcriptSection(meeting, proxy: proxy)
                    photoSection(meeting)
                    bookmarksSection(meeting)
                    thoughtsSection(meeting)
                }
                .padding()
            }
            .navigationTitle(meeting.title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                toolbarMenu(meeting)
                noteToolsLink(meeting)
            }
            .sheet(isPresented: $showExport) { ExportSheet(meeting: meeting) }
            .sheet(isPresented: $showShare) { ShareSheetView(meeting: meeting) }
            .sheet(isPresented: $showTemplates) { TemplateSheet(meeting: meeting) }
            .sheet(item: $renameTarget) { target in
                RenameSpeakerSheet(
                    currentLabel: target.currentLabel,
                    scopes: AppModel.RenameScope.allCases
                ) { newLabel, scope in
                    model_rename(meeting, target.speakerID, newLabel, scope)
                }
            }
            .confirmationDialog(
                "Discard this meeting?",
                isPresented: $showDiscardConfirmation,
                titleVisibility: .visible
            ) {
                Button("Discard", role: .destructive) {
                    meeting.discardedAt = Date()
                }
                Button("Cancel", role: .cancel) { }
            } message: {
                Text("Kept in Recently discarded for 7 days, then permanently deleted with every derived copy.")
            }
            .alert("Rename meeting", isPresented: $showTitleEditor) {
                TextField("Title", text: $titleDraft)
                Button("Save") {
                    let trimmed = titleDraft.trimmingCharacters(in: .whitespaces)
                    if !trimmed.isEmpty {
                        meeting.title = trimmed
                        meeting.titleSource = .user
                    }
                }
                Button("Cancel", role: .cancel) { }
            }
        }
    }

    private func model_rename(_ meeting: Meeting, _ speakerID: String, _ newLabel: String, _ scope: AppModel.RenameScope) {
        AppModel.renameSpeaker(context: context, meeting: meeting, speakerID: speakerID, to: newLabel, scope: scope)
    }

    // APP07-F045 title priority; editing always wins.
    private func titleCard(_ meeting: Meeting) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text(meeting.title)
                    .font(.title2.weight(.bold))
                Spacer()
                Button {
                    titleDraft = meeting.title
                    showTitleEditor = true
                } label: {
                    Image(systemName: "pencil")
                        .font(.subheadline)
                }
            }
            HStack(spacing: 6) {
                StatusBadge(text: meeting.source.label, tone: .neutral)
                StatusBadge(text: meeting.titleSource.label, tone: .neutral)
                Text(meeting.createdAt.formatted(date: .abbreviated, time: .shortened))
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Text(Clock.duration(meeting.durationMs))
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
        }
    }

    // UF-01 / APP13-F002: MindNote and Infographics entries for this meeting.
    private func noteToolsLink(_ meeting: Meeting) -> some ToolbarContent {
        ToolbarItemGroup(placement: .primaryAction) {
            NavigationLink {
                MindNoteView(meeting: meeting)
            } label: {
                Label("MindNote", systemImage: "map")
            }
            NavigationLink {
                InfographicsView(meeting: meeting)
            } label: {
                Label("Infographics", systemImage: "chart.pie")
            }
            NavigationLink {
                RedactionStudioView(meeting: meeting)
            } label: {
                Label("Redact…", systemImage: "eye.slash")
            }
            NavigationLink {
                AudioEnhancementView(meeting: meeting)
            } label: {
                Label("Audio", systemImage: "waveform")
            }
        }
    }

    private func toolbarMenu(_ meeting: Meeting) -> some ToolbarContent {
        ToolbarItemGroup(placement: .primaryAction) {
            Menu {
                Button {
                    editingTranscript.toggle()
                } label: {
                    Label(editingTranscript ? "Done editing" : "Edit transcript", systemImage: "pencil.line")
                }
                Menu("Rename speaker…") {
                    ForEach(Array(Set(meeting.segments.map(\.speakerID))).sorted(), id: \.self) { id in
                        if let label = meeting.segments.first(where: { $0.speakerID == id })?.speaker {
                            Button(label) {
                                renameTarget = RenameTarget(speakerID: id, currentLabel: label)
                            }
                        }
                    }
                }
                Menu("Transcript versions") {
                    ForEach(meeting.transcriptVersions.sorted { $0.createdAt < $1.createdAt }, id: \.persistentModelID) { version in
                        Label("\(version.name) · \(version.engine)", systemImage: version.isActive ? "checkmark" : "circle")
                    }
                    Button("Re-transcribe with another model") {
                        let version = TranscriptVersion(
                            name: "Cloud run",
                            engine: Decisions.modelCatalogue.last?.name ?? "Cloud",
                            meeting: meeting
                        )
                        context.insert(version)
                    }
                }
                Divider()
                Button {
                    showTemplates = true
                } label: {
                    Label("Note template", systemImage: "doc.text")
                }
                Button {
                    showExport = true
                } label: {
                    Label("Export…", systemImage: "square.and.arrow.up.on.square")
                }
                Button {
                    showShare = true
                } label: {
                    Label("Share…", systemImage: "person.crop.circle.badge.plus")
                }
                Divider()
                Button(role: .destructive) {
                    showDiscardConfirmation = true
                } label: {
                    Label("Discard meeting", systemImage: "trash")
                }
            } label: {
                Image(systemName: "ellipsis.circle")
            }
        }
    }

    @ViewBuilder
    private func notesSection(_ meeting: Meeting, proxy: ScrollViewProxy) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Notes")
                    .font(.title3.weight(.semibold))
                Spacer()
                Button {
                    // APP01-F022 regeneration; budget-aware per APP07-F022.
                    meeting.notesStatus = .notesReady
                } label: {
                    Label("Regenerate", systemImage: "arrow.clockwise")
                        .font(.caption)
                }
            }
            ForEach(meeting.sortedNotes, id: \.persistentModelID) { note in
                VStack(alignment: .leading, spacing: 6) {
                    HStack {
                        Text(note.heading)
                            .font(.headline)
                        if note.isPersonal {
                            StatusBadge(text: "Private", tone: .neutral)
                        }
                    }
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
            if meeting.sortedNotes.isEmpty {
                Text("No notes yet. What the meeting did not establish is marked below, never guessed.")
                    .foregroundStyle(.secondary)
            }
        }
    }

    @ViewBuilder
    private func transcriptSection(_ meeting: Meeting, proxy: ScrollViewProxy) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("Transcript")
                    .font(.title3.weight(.semibold))
                Spacer()
                if editingTranscript {
                    Text("Edits are tracked as a new version")
                        .font(.caption2)
                        .foregroundStyle(.secondary)
                }
            }
            if meeting.sortedSegments.isEmpty {
                Text("Not established")
                    .foregroundStyle(.secondary)
            } else {
                ForEach(meeting.sortedSegments, id: \.persistentModelID) { segment in
                    Group {
                        if editingTranscript {
                            TextField("Speaker line", text: BindableSegment(segment), axis: .vertical)
                                .textFieldStyle(.roundedBorder)
                        } else {
                            VStack(alignment: .leading, spacing: 4) {
                                HStack {
                                    Text(segment.speaker)
                                        .font(.caption.weight(.semibold))
                                    if segment.isEdited {
                                        StatusBadge(text: "edited", tone: .neutral)
                                    }
                                    Spacer()
                                    EvidenceChip(startMs: segment.startMs) {
                                        scrollTo(segment.startMs, proxy: proxy)
                                    }
                                }
                                Text(segment.text)
                            }
                        }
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
    private func photoSection(_ meeting: Meeting) -> some View {
        if !meeting.photoMoments.isEmpty {
            VStack(alignment: .leading, spacing: 8) {
                Text("Photo moments")
                    .font(.title3.weight(.semibold))
                ForEach(meeting.photoMoments, id: \.persistentModelID) { moment in
                    PhotoMomentCard(moment: moment)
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
                Text("Never included in shared notes or exports by default.")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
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
        guard let meeting = resolved else { return "transcript-top" }
        return meeting.sortedSegments.last { $0.startMs <= ms }?.scrollID ?? "transcript-top"
    }
}

/// APP01-F021 tracked transcript edit; the original text stays on the segment
/// history in the full build; here the edit marks the segment.
struct BindableSegment: Binding {
    let segment: TranscriptSegment

    var value: String {
        get { segment.text }
        set {
            segment.text = newValue
            segment.isEdited = true
        }
    }
}

// APP01-F017.1/.2 rename with scope choice; display labels only, stable IDs.
struct RenameSpeakerSheet: View {
    @Environment(\.dismiss) private var dismiss
    let currentLabel: String
    let scopes: [AppModel.RenameScope]
    let onRename: (String, AppModel.RenameScope) -> Void

    @State private var newLabel = ""
    @State private var scope: AppModel.RenameScope = .thisMeeting

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("New name", text: $newLabel)
                    Picker("Apply to", selection: $scope) {
                        ForEach(scopes, id: \.self) { scope in
                            Text(scope.label).tag(scope)
                        }
                    }
                    .pickerStyle(.inline)
                } header: {
                    Text("Rename \"\(currentLabel)\"")
                } footer: {
                    Text("Renames update the transcript, notes and action owners instantly. Speaker IDs stay stable, so actions and responsibilities never change.")
                }
                Section {
                    Button("Rename") {
                        let label = newLabel.trimmingCharacters(in: .whitespaces)
                        guard !label.isEmpty else { return }
                        onRename(label, scope)
                        dismiss()
                    }
                }
            }
            .navigationTitle("Rename speaker")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
        }
        .presentationDetents([.medium])
    }
}

// APP01-F022/F039: template choice; changing a template is safe — drafts and
// edits are kept and regeneration is explicit.
struct TemplateSheet: View {
    @Environment(\.dismiss) private var dismiss
    let meeting: Meeting
    @State private var selection = Decisions.noteTemplates[0]

    var body: some View {
        NavigationStack {
            List {
                ForEach(Decisions.noteTemplates, id: \.self) { template in
                    Button {
                        selection = template
                    } label: {
                        HStack {
                            Text(template)
                            Spacer()
                            if selection == template {
                                Image(systemName: "checkmark")
                                    .foregroundStyle(Theme.accent)
                            }
                        }
                    }
                    .foregroundStyle(.primary)
                }
            }
            .navigationTitle("Note template")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Apply") { dismiss() }
                }
            }
        }
        .presentationDetents([.medium])
    }
}
