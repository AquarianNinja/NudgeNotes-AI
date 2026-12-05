import SwiftUI
import SwiftData

// Snapshot page 18. APP13-F002: one-tap static, shareable one-page visual
// summary (talk time, timeline, owners); exported via APP01-F023; complements
// UF-01 MindNote. Personal note sections are never included.
struct InfographicsView: View {
    let meeting: Meeting

    private var shares: [(name: String, percent: Int)] {
        AppModel.talkTimeShares(meeting)
    }
    private var owners: [(owner: String, task: String)] {
        AppModel.actionOwners(meeting)
    }

    var body: some View {
        List {
            Section {
                Text("One-tap visual summary · share via Export · complements MindNote (APP13-F002)")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Section("At a glance") {
                let tiles = [
                    ("Actions", owners.count),
                    ("Key moments", meeting.bookmarks.count),
                    ("Speakers", shares.count),
                    ("Exchanges", meeting.sortedSegments.count)
                ]
                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                    ForEach(tiles, id: \.0) { tile in
                        VStack(spacing: 2) {
                            Text("\(tile.1)").font(.title2.weight(.bold))
                            Text(tile.0).font(.caption2.weight(.semibold)).foregroundStyle(.secondary)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 10)
                        .background(Theme.surface, in: RoundedRectangle(cornerRadius: 12))
                    }
                }
                .listRowInsets(EdgeInsets())
            }
            Section("Talk time") {
                if shares.isEmpty {
                    Text("Talk time appears once the transcript is ready.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                ForEach(shares, id: \.name) { share in
                    VStack(alignment: .leading, spacing: 4) {
                        HStack {
                            Text(share.name).font(.subheadline.weight(.semibold))
                            Spacer()
                            Text("\(share.percent)%")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                        ProgressView(value: Double(min(share.percent, 100)), total: 100)
                    }
                }
            }
            Section("Timeline") {
                if meeting.sortedSegments.isEmpty {
                    Text("No timeline yet — shown once the meeting is processed.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                ForEach(meeting.sortedSegments.prefix(6)) { segment in
                    VStack(alignment: .leading, spacing: 2) {
                        Text("\(Clock.format(segment.startMs)) · \(segment.speaker)")
                            .font(.caption2.weight(.semibold))
                            .foregroundStyle(.secondary)
                        Text(segment.text).font(.caption)
                    }
                }
            }
            Section("Owners") {
                if owners.isEmpty {
                    Text("No action items in this meeting yet.")
                        .foregroundStyle(.secondary)
                }
                ForEach(Array(owners.enumerated()), id: \.offset) { _, item in
                    VStack(alignment: .leading, spacing: 2) {
                        Text(item.task).font(.subheadline.weight(.semibold))
                        Text("\(item.owner) · from \(meeting.title)")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                }
            }
            Section {
                Text("Static, shareable one-pager · exported via APP01-F023 · APP13-F002")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
        }
        .navigationTitle("Infographics")
        .navigationBarTitleDisplayMode(.inline)
    }
}
