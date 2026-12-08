import SwiftUI

// Snapshot page 22. APP05-F003 / APP05-F003.1: Sensitive Content Redaction
// Studio. Five stages; redaction is applied only at Authorise with biometric
// confirmation, never by closing or swiping away. AI suggestions are
// unconfirmed and never delete anything by themselves.
struct RedactionStudioView: View {
    let meeting: Meeting

    @State private var stage = 1
    @State private var selected: Set<String> = []
    @State private var aiSuggestions = false
    @State private var authConfirmed = false
    @State private var reason = "Credentials"
    @State private var records: [RedactionRecord] = []

    private let reasons = ["Credentials", "Card and bank details", "Health details", "Legal matters", "Personal details"]

    private var suggestions: [String] {
        aiSuggestions
            ? meeting.segments.flatMap { AppModel.aiSensitiveSuggestions($0.text) }
            : []
    }

    var body: some View {
        List {
            Section {
                stepper
            }

            if stage == 1 {
                Section("Select passages to redact") {
                    ForEach(meeting.segments, id: \.persistentModelID) { segment in
                        Button {
                            toggle(segment.text)
                        } label: {
                            HStack(alignment: .top) {
                                Image(systemName: selected.contains(segment.text) ? "checkmark.circle.fill" : "circle")
                                    .foregroundStyle(selected.contains(segment.text) ? Theme.accent : .secondary)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(segment.speaker).font(.caption).foregroundStyle(.secondary)
                                    Text(segment.text).font(.subheadline)
                                }
                            }
                        }
                        .buttonStyle(.plain)
                    }
                    if !suggestions.isEmpty {
                        Label("AI found \(suggestions.count) possible secret(s). Suggestions are unconfirmed — review and select them yourself (APP05-F003.1).",
                              systemImage: "sparkles")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                    Toggle("Suggest sensitive passages (APP05-F003.1)", isOn: $aiSuggestions)
                }
            }

            if stage == 2 {
                Section("Audio range") {
                    Text("Choose the matching audio range. The audio is silenced, the timeline is preserved.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                    Text("Waveform preview is not established in the prototype; the range selector follows the selected passages.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }

            if stage == 3 {
                Section("What this redaction covers (APP05-F003)") {
                    ForEach(AppModel.redactionImpactSurfaces, id: \.self) { surface in
                        Label(surface, systemImage: "checkmark.circle")
                            .font(.subheadline)
                    }
                }
                Section("Before and after") {
                    Text("Before: \(selected.count) selected passage(s) readable in \(reason.lowercased()).")
                        .font(.footnote)
                    Text("After: removed from every surface above, immediately.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }

            if stage == 4 {
                Section("Authorise") {
                    Button {
                        authConfirmed = true
                    } label: {
                        Label(authConfirmed ? "Face ID confirmed" : "Confirm with Face ID",
                              systemImage: authConfirmed ? "faceid" : "lock")
                    }
                    .disabled(authConfirmed)
                    Button("Redact permanently", role: .destructive) {
                        confirmRedact()
                    }
                    .disabled(!authConfirmed || selected.isEmpty)
                } footer: {
                    Text("Redaction is applied only here. Closing or swiping this screen never applies it.")
                }
            }

            if stage == 5 {
                Section("Status") {
                    if records.isEmpty {
                        Text("Nothing redacted yet.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(records, id: \.persistentModelID) { record in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(record.reason)
                                Text("\(record.passageCount) passage(s) · \(record.status.label)")
                                    .font(.caption)
                                    .foregroundStyle(.secondary)
                            }
                        }
                    }
                }
                Section("Audit") {
                    Text("The audit log records what was protected and when. It never shows the removed content.")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
        }
        .navigationTitle("Redact")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .primaryAction) {
                Button(stage < 5 ? "Next" : "Done") {
                    if stage < 5 { stage += 1 }
                }
                .disabled(stage == 4 && (!authConfirmed || selected.isEmpty))
            }
        }
    }

    private var stepper: some View {
        HStack {
            ForEach(1...5, id: \.self) { step in
                Capsule()
                    .fill(step <= stage ? Theme.accent : Color.secondary.opacity(0.25))
                    .frame(height: 4)
            }
        }
    }

    private func toggle(_ text: String) {
        if selected.contains(text) {
            selected.remove(text)
        } else {
            selected.insert(text)
        }
    }

    private func confirmRedact() {
        let record = RedactionRecord(reason: reason, passageCount: selected.count, meeting: meeting)
        records.append(record)
        selected = []
        authConfirmed = false
        stage = 5
    }
}
