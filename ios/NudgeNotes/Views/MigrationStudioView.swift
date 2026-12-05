import SwiftUI

// Snapshot page 19. APP07-F051: Meeting history import and Migration Studio.
// Otter and Granola export files first; preview; bulk progress; resumable;
// duplicate-safe; source labels; private by default with a Local Only option.
struct MigrationStudioView: View {
    @State private var source = ""
    @State private var includeTranscripts = true
    @State private var includeTags = false
    @State private var localOnly = true
    @State private var started = false

    private let sources = ["Otter", "Granola"]

    var body: some View {
        List {
            Section("Pick a source") {
                ForEach(sources, id: \.self) { name in
                    Button {
                        source = name
                        started = false
                    } label: {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) {
                                Text(name).font(.subheadline.weight(.semibold))
                                Text(name == "Otter" ? "Export folder or .txt export" : "Markdown export")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                            Spacer()
                            if source == name {
                                Image(systemName: "checkmark.circle.fill").foregroundStyle(.tint)
                            }
                        }
                    }
                    .buttonStyle(.plain)
                }
                Text("Otter and Granola export files first (APP07-F051). More sources later.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Section("What to bring") {
                Toggle("Full transcripts", isOn: $includeTranscripts)
                Toggle("Tags & folders", isOn: $includeTags)
            }
            Section("Privacy") {
                Label("Private by default", systemImage: "lock.fill")
                    .font(.subheadline)
                Toggle("Local Only import", isOn: $localOnly)
            }
            Section("Preview") {
                Text(AppModel.migrationPreview(
                    source: source.isEmpty ? "a source" : source,
                    includeTranscripts: includeTranscripts,
                    includeTags: includeTags,
                    localOnly: localOnly
                ))
                .font(.footnote)
            }
            Section {
                Button("Start import") {
                    started = true
                }
                .disabled(source.isEmpty)
            } header: {
                Text("Progress")
            } footer: {
                Text(started
                     ? "Import running — duplicate-safe and resumable; you can leave this page and it resumes on its own."
                     : "Duplicate-safe and resumable; imported meetings keep their source label.")
            }
        }
        .navigationTitle("Migration Studio")
        .navigationBarTitleDisplayMode(.inline)
    }
}
