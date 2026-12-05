import SwiftUI
import SwiftData

// Snapshot page 15. UF-01 R1: MindNote with pinned branches and discussion
// evolution. Personal note sections are never part of the mind map, and the
// evolution timeline replays the transcript in order.
struct MindNoteView: View {
    @Bindable var meeting: Meeting

    var body: some View {
        List {
            Section {
                Text("Mind map generated on device · personal notes never included (UF-01)")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Section("Branches") {
                ForEach(AppModel.mindNoteBranches(meeting), id: \.index) { branch in
                    HStack(alignment: .top) {
                        VStack(alignment: .leading, spacing: 4) {
                            Text(branch.title).font(.headline)
                            ForEach(branch.bullets, id: \.self) { bullet in
                                Text("• \(bullet)")
                                    .font(.subheadline)
                            }
                        }
                        Spacer()
                        Button {
                            togglePin(branch.index)
                        } label: {
                            Image(systemName: branch.pinned ? "pin.fill" : "pin")
                        }
                        .buttonStyle(.borderless)
                        .accessibilityLabel(branch.pinned ? "Unpin branch" : "Pin branch")
                    }
                }
            }
            Section("Discussion evolution (UF-01.2)") {
                ForEach(meeting.sortedSegments) { segment in
                    VStack(alignment: .leading, spacing: 2) {
                        Text(segment.speaker).font(.subheadline.weight(.semibold))
                        Text(Clock.format(segment.startMs))
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                        Text(segment.text)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                }
            }
        }
        .navigationTitle("MindNote")
        .navigationBarTitleDisplayMode(.inline)
    }

    // UF-01.1: pinning reorders branches and persists with the meeting.
    private func togglePin(_ index: Int) {
        if let position = meeting.pins.firstIndex(of: index) {
            meeting.pins.remove(at: position)
        } else {
            meeting.pins.append(index)
        }
    }
}
