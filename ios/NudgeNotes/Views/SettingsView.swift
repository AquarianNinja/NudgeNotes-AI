import SwiftUI
import SwiftData

/// Snapshot page 07. Local-first settings: appearance, recording defaults,
/// sample data, about.
struct SettingsView: View {
    @AppStorage("hapticsEnabled") private var hapticsEnabled = true
    @AppStorage("bookmarkLabelDefault") private var bookmarkLabelDefault = "Bookmark"
    @Environment(\.modelContext) private var context
    @EnvironmentObject private var model: AppModel
    @State private var sampleLoaded = false

    var body: some View {
        NavigationStack {
            Form {
                Section("Recording") {
                    Toggle("Haptics on bookmark", isOn: $hapticsEnabled)
                    TextField("Default bookmark label", text: $bookmarkLabelDefault)
                }
                Section("Data") {
                    Button("Load sample meeting") {
                        model.seedSampleData(context: context)
                        sampleLoaded = true
                    }
                    if sampleLoaded {
                        Label("Sample added to your library.", systemImage: "checkmark.circle")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                    Text("Audio and data stay on this device. Nothing uploads without you.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
                Section("About") {
                    LabeledContent("Version", value: "1.0.0")
                    Text(AppWord.tagline)
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("Settings")
        }
    }
}
