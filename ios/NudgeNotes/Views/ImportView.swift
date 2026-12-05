import SwiftUI
import SwiftData
import UniformTypeIdentifiers

// APP01-F014 import audio and video files; APP01-F015 batch transcription.
struct ImportView: View {
    @Environment(\.modelContext) private var context
    @State private var showImporter = false
    @State private var importedNames: [String] = []

    private let supportedTypes: [UTType] = [.audio, .movie, .mpeg4Audio]

    var body: some View {
        List {
            Section {
                Button {
                    showImporter = true
                } label: {
                    Label("Choose audio or video files", systemImage: "square.and.arrow.down")
                }
            } footer: {
                Text("Imported meetings join your library with source \"Imported file\" and are filtered as such.")
            }
            if !importedNames.isEmpty {
                Section("Batch queue") {
                    ForEach(importedNames, id: \.self) { name in
                        HStack {
                            Text(name).font(.subheadline)
                            Spacer()
                            StatusBadge(text: "Queued", tone: .warning)
                        }
                    }
                    Text("Batch transcription processes these one after another.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
        }
        .navigationTitle("Import")
        .fileImporter(isPresented: $showImporter, allowedContentTypes: supportedTypes, allowsMultipleSelection: true) { result in
            if let urls = try? result.get() {
                for url in urls {
                    let meeting = Meeting(
                        title: url.lastPathComponent,
                        state: .processing,
                        source: .importedFile
                    )
                    meeting.processingStatus = .pending
                    context.insert(meeting)
                    importedNames.append(url.lastPathComponent)
                }
                try? context.save()
            }
        }
    }
}
