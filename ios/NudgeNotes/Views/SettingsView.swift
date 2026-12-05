import SwiftUI
import SwiftData

// Snapshot page 07. Recorded R1 settings surfaces:
// APP01-F004 Local Only Mode with expandable capabilities · APP01-F005 API
// keys · APP01-F011 dictionary categories with toggles · APP01-F028/F030
// replacements · APP01-F035 clean-up tone · APP01-F061 feedback profiles ·
// APP01-F007.3 upload preferences · APP07-F016 consent default ·
// APP02-F035/F037 AI training and retention policy · APP01-F023.3 archive.
struct SettingsView: View {
    @AppStorage("localOnlyMode") private var localOnlyMode = false
    @AppStorage("feedbackProfile") private var feedbackProfile = "Haptics only"
    @AppStorage("uploadPreference") private var uploadPreference = Decisions.uploadPreferences[0]
    @AppStorage("linkVisibility") private var linkVisibility = Decisions.linkVisibilityOptions[0]
    @AppStorage("consentRequiredEachTime") private var consentRequiredEachTime = true
    @AppStorage("cleanupTone") private var cleanupTone = "Keep my words"
    @Environment(\.modelContext) private var context
    @EnvironmentObject private var model: AppModel
    @State private var sampleLoaded = false
    @State private var newKey = ""
    @State private var showLocalOnlyDetails = false

    var body: some View {
        NavigationStack {
            Form {
                privacySection
                processingSection
                dictionarySection
                recordingSection
                dataSection
                aboutSection
            }
            .navigationTitle("Settings")
        }
    }

    private var privacySection: some View {
        Section {
            Toggle("Local Only Mode", isOn: $localOnlyMode)
            if localOnlyMode {
                Button(showLocalOnlyDetails ? "Hide covered capabilities" : "Show covered capabilities") {
                    showLocalOnlyDetails.toggle()
                }
                .font(.footnote)
                if showLocalOnlyDetails {
                    ForEach(Decisions.localOnlyCapabilities, id: \.self) { capability in
                        Label(capability, systemImage: "iphone.and.arrow.forward")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }
                Text("Defaults only — any meeting can override. These settings never lock.")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
            Toggle("Confirm consent before every recording", isOn: $consentRequiredEachTime)
            Picker("Default link visibility", selection: $linkVisibility) {
                ForEach(Decisions.linkVisibilityOptions, id: \.self) { Text($0) }
            }
        } header: {
            Text("Privacy")
        } footer: {
            Text("AI providers are zero/minimal-retention, no-training providers. AI-training policy: your content is never used to train models.")
        }
    }

    private var processingSection: some View {
        Section("Processing") {
            NavigationLink {
                ApiKeysView()
            } label: {
                Label("Your API keys", systemImage: "key")
            }
            Picker("Upload preference", selection: $uploadPreference) {
                ForEach(Decisions.uploadPreferences, id: \.self) { Text($0) }
            }
            Picker("Clean-up tone", selection: $cleanupTone) {
                ForEach(["Keep my words", "Light clean-up", "Polished"], id: \.self) { Text($0) }
            }
        }
    }

    private var dictionarySection: some View {
        Section("Dictionary and clean-up") {
            NavigationLink {
                DictionaryView()
            } label: {
                Label("Specialised vocabulary", systemImage: "book")
            }
            NavigationLink {
                ReplacementsView()
            } label: {
                Label("Word replacements", systemImage: "arrow.triangle.swap")
            }
        }
    }

    private var recordingSection: some View {
        Section("Recording") {
            Picker("Feedback", selection: $feedbackProfile) {
                ForEach(Decisions.feedbackProfiles, id: \.self) { Text($0) }
            }
            Text("Feedback fires only on confirmed state changes and never suppresses system recording indicators.")
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
    }

    private var dataSection: some View {
        Section("Data") {
            NavigationLink {
                MigrationStudioView()
            } label: {
                Label("Migration Studio", systemImage: "tray.and.arrow.down.fill")
            }
            Button("Load sample meeting") {
                model.seedSampleData(context: context)
                sampleLoaded = true
            }
            if sampleLoaded {
                Label("Sample added to your library.", systemImage: "checkmark.circle")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
            Button("Prepare full account archive") {}
            Text("Audio and data stay on this device. Nothing uploads without you.")
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
    }

    private var aboutSection: some View {
        Section("About") {
            LabeledContent("Version", value: "1.0.0")
            Text(AppWord.tagline)
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
    }
}

// APP01-F005 bring your own keys; APP01-F068 stored in the Keychain in the full build.
struct ApiKeysView: View {
    @State private var keys: [String] = []
    @State private var newKey = ""

    var body: some View {
        Form {
            Section {
                TextField("Paste an API key", text: $newKey)
                    .textInputAutocapitalization(.never)
                    .autocorrectionDisabled()
                Button("Add key") {
                    let key = newKey.trimmingCharacters(in: .whitespaces)
                    guard !key.isEmpty else { return }
                    keys.append(masked(key))
                    newKey = ""
                }
            } footer: {
                Text("Keys are stored securely on this device and never synced or included in exports.")
            }
            if !keys.isEmpty {
                Section("Your keys") {
                    ForEach(keys, id: \.self) { key in
                        Label(key, systemImage: "key.fill")
                            .font(.footnote.monospaced())
                    }
                }
            }
        }
        .navigationTitle("Your API keys")
    }

    private func masked(_ key: String) -> String {
        guard key.count > 8 else { return "••••" }
        return String(key.prefix(4)) + "••••••••" + String(key.suffix(4))
    }
}

// APP01-F011/F026/F027/F033: categories with toggles, learned words, templates.
struct DictionaryView: View {
    @Query private var entries: [DictionaryEntry]
    @Environment(\.modelContext) private var context
    @State private var newTerm = ""
    @AppStorage("dictionaryCategory") private var category = "Engineering"

    var body: some View {
        Form {
            Section("Category") {
                Picker("Vocabulary category", selection: $category) {
                    ForEach(Decisions.dictionaryCategories, id: \.self) { Text($0) }
                }
            }
            Section("Add a term") {
                TextField("Term", text: $newTerm)
                Button("Add to \(category)") {
                    let term = newTerm.trimmingCharacters(in: .whitespaces)
                    guard !term.isEmpty else { return }
                    context.insert(DictionaryEntry(term: term, category: category))
                    newTerm = ""
                    try? context.save()
                }
            }
            Section("Vocabulary") {
                if entries.isEmpty {
                    Text("No terms yet. Words you correct in transcripts are learned here after you approve them.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
                ForEach(entries, id: \.persistentModelID) { entry in
                    HStack {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(entry.term)
                            Text(entry.category + (entry.isLearned ? " · learned" : ""))
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                        Spacer()
                        Toggle("", isOn: BindableEntry(entry))
                            .labelsHidden()
                    }
                }
            }
        }
        .navigationTitle("Dictionary")
    }

    struct BindableEntry: Binding {
        let entry: DictionaryEntry
        var value: Bool {
            get { entry.isEnabled }
            set { entry.isEnabled = newValue }
        }
    }
}

// APP01-F028/F029/F030: replacements with variants and simple patterns.
struct ReplacementsView: View {
    @Query private var rules: [ReplacementRule]
    @Environment(\.modelContext) private var context
    @State private var find = ""
    @State private var replaceWith = ""
    @State private var isPattern = false

    var body: some View {
        Form {
            Section("New rule") {
                TextField(isPattern ? "Pattern (regular expression)" : "Word or variants, e.g. nudge notes|NudgeNotes", text: $find)
                    .autocorrectionDisabled()
                TextField("Replace with", text: $replaceWith)
                Toggle("Pattern rule", isOn: $isPattern)
                Button("Add rule") {
                    let f = find.trimmingCharacters(in: .whitespaces)
                    guard !f.isEmpty, !replaceWith.isEmpty else { return }
                    context.insert(ReplacementRule(find: f, replaceWith: replaceWith, isPattern: isPattern))
                    find = ""
                    replaceWith = ""
                    try? context.save()
                }
            }
            Section("Rules") {
                if rules.isEmpty {
                    Text("No rules yet.")
                        .foregroundStyle(.secondary)
                }
                ForEach(rules, id: \.persistentModelID) { rule in
                    VStack(alignment: .leading, spacing: 2) {
                        Text("\(rule.find) → \(rule.replaceWith)")
                        if rule.isPattern {
                            Text("Pattern")
                                .font(.caption2)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
            } footer: {
                Text("Replacements run before the AI step, so notes and transcripts stay consistent.")
            }
        }
        .navigationTitle("Replacements")
    }
}
