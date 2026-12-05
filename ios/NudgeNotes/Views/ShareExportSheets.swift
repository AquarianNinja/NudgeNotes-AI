import SwiftUI
import SwiftData

// APP01-F023 unified export: audio, transcript and notes formats, Copy All,
// bookmark digest off by default for shared exports, My Thoughts opt-in for
// the owner only with a privacy reminder. Export is free on every plan.
struct ExportSheet: View {
    @Environment(\.dismiss) private var dismiss
    let meeting: Meeting

    @State private var audioFormat = "Original"
    @State private var transcriptFormat = "PDF"
    @State private var notesFormat = "PDF"
    @State private var includeKeyMoments = false
    @State private var includeThoughts = false
    @State private var copied = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Audio") {
                    Picker("Format", selection: $audioFormat) {
                        ForEach(Decisions.audioFormats, id: \.self) { Text($0) }
                    }
                }
                Section("Transcript") {
                    Picker("Format", selection: $transcriptFormat) {
                        ForEach(Decisions.transcriptFormats, id: \.self) { Text($0) }
                    }
                }
                Section("Summary and detailed notes") {
                    Picker("Format", selection: $notesFormat) {
                        ForEach(Decisions.notesFormats, id: \.self) { Text($0) }
                    }
                }
                Section("Options") {
                    Toggle("Key moments from bookmarks", isOn: $includeKeyMoments)
                    Toggle("Include My Thoughts", isOn: $includeThoughts)
                    if includeThoughts {
                        Text("My Thoughts are private. They are included only in copies you keep for yourself.")
                            .font(.footnote)
                            .foregroundStyle(Theme.danger)
                    }
                }
                Section {
                    Button {
                        UIPasteboard.general.string = AppModel.meetingMarkdown(meeting, includeThoughts: includeThoughts)
                        copied = true
                    } label: {
                        Label(copied ? "Copied" : "Copy All as Markdown", systemImage: "doc.on.doc")
                    }
                } footer: {
                    Text("No \"(You)\" labels are added by default.")
                }
            }
            .navigationTitle("Export")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
        .presentationDetents([.large])
    }
}

// APP07-F031/F032/F032.1/F033: per-part sharing, invited-only default,
// public link summary-only opt-in, recipients and revoke.
struct ShareSheetView: View {
    @Environment(\.dismiss) private var dismiss
    let meeting: Meeting

    @State private var shareAudio = false
    @State private var shareTranscript = true
    @State private var shareSummary = true
    @State private var shareNotes = true
    @State private var shareActions = false
    @State private var publicLink = false
    @State private var recipientEmail = ""

    var body: some View {
        NavigationStack {
            Form {
                Section("What recipients get") {
                    Toggle("Audio", isOn: $shareAudio)
                    Toggle("Transcript", isOn: $shareTranscript)
                    Toggle("Summary", isOn: $shareSummary)
                    Toggle("Notes", isOn: $shareNotes)
                    Toggle("Action Center", isOn: $shareActions)
                } footer: {
                    Text("Sharing one part never exposes another. Private contact names show as \"Speaker N\" to everyone else.")
                }
                Section("Link visibility") {
                    Picker("Who can open", selection: $publicLink) {
                        Text("Only people invited").tag(false)
                        Text("Anyone with the link · summary only").tag(true)
                    }
                    .pickerStyle(.inline)
                    if publicLink {
                        Text("Public links show the summary only. Transcript, audio, detailed notes and private speaker info are never included.")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
                Section("Invite by email") {
                    TextField("name@company.com", text: $recipientEmail)
                        .textInputAutocapitalization(.never)
                        .keyboardType(.emailAddress)
                    Button("Send invitation") { recipientEmail = "" }
                }
                Section("Access") {
                    Label("Access log and one-click revoke live here once recipients are added.", systemImage: "clock.arrow.circlepath")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("Share")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
        .presentationDetents([.large])
    }
}
