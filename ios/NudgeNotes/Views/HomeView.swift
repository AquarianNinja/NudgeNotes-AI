import SwiftUI
import SwiftData

// Snapshot page 01. Mirrors /home with the recorded R1 surfaces:
// needs your attention (APP01-F052), processing activity (F007.1/.2),
// recovery and continuity (F007.6), quick actions (F055/F017.2).
struct HomeView: View {
    @Query(sort: \Meeting.createdAt, order: .reverse) private var meetings: [Meeting]
    @Query private var allActions: [ActionItem]

    private var attention: [ActionItem] {
        AppModel.needsMyAttention(allActions)
    }

    var body: some View {
        NavigationStack {
            List {
                Section("Quick start") {
                    HStack(spacing: 10) {
                        NavigationLink(value: HomeDestination.record) { quickAction("mic.fill", "Record") }
                        NavigationLink(value: HomeDestination.importFiles) { quickAction("square.and.arrow.down", "Import") }
                        NavigationLink(value: HomeDestination.search) { quickAction("magnifyingglass", "Search") }
                        NavigationLink(value: HomeDestination.scheduler) { quickAction("calendar.badge.plus", "Book") }
                    }
                    .buttonStyle(.plain)
                    .listRowInsets(EdgeInsets(top: 8, leading: 12, bottom: 8, trailing: 12))
                }

                Section("Coming up (APP07-F017.2)") {
                    NavigationLink {
                        UpcomingView()
                    } label: {
                        Label("Coming up & Bot Center", systemImage: "calendar")
                    }
                }

                Section("Needs your attention") {
                    if attention.isEmpty {
                        Label("Nothing needs you right now.", systemImage: "checkmark.circle")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(attention.prefix(3)) { action in
                            VStack(alignment: .leading, spacing: 2) {
                                Text(action.text)
                                HStack(spacing: 6) {
                                    Text(action.kind.label)
                                    if let meeting = action.meeting {
                                        Text(meeting.title)
                                    }
                                }
                                .font(.caption)
                                .foregroundStyle(.secondary)
                            }
                        }
                    }
                }

                Section("Processing activity") {
                    let processing = meetings.filter { $0.state == .processing }
                    if processing.isEmpty {
                        Label("Everything is processed.", systemImage: "checkmark.seal")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(processing) { meeting in
                            NavigationLink(value: meeting) {
                                VStack(alignment: .leading, spacing: 6) {
                                    HStack {
                                        Text(meeting.title).font(.headline)
                                        Spacer()
                                        StatusBadge(text: meeting.processingStatus.label, tone: meeting.processingStatus.tone)
                                    }
                                    ProcessingProgress(percent: meeting.processingPercent, notesStatus: meeting.notesStatus)
                                    HStack(spacing: 6) {
                                        StatusBadge(text: meeting.uploadStatus.label, tone: meeting.uploadStatus.tone)
                                        Text(meeting.source.label)
                                            .font(.caption2)
                                            .foregroundStyle(.secondary)
                                    }
                                }
                                .padding(.vertical, 2)
                            }
                        }
                        NavigationLink(value: HomeDestination.processing) {
                            Label("Open Processing Center", systemImage: "arrow.forward.circle")
                        }
                    }
                }

                Section("Past meetings") {
                    if meetings.isEmpty {
                        Text("Record your first meeting from the Record tab.")
                            .foregroundStyle(.secondary)
                    } else {
                        ForEach(meetings.prefix(5)) { meeting in
                            NavigationLink(value: meeting) {
                                MeetingRow(meeting: meeting)
                            }
                        }
                    }
                }

                Section("Recovery and continuity") {
                    Label("Nothing needs recovery. Crashes and reboots are offered here first.",
                          systemImage: "arrow.clockwise.circle")
                        .font(.footnote)
                        .foregroundStyle(.secondary)
                }
            }
            .navigationTitle("Home")
            .navigationDestination(for: Meeting.self) { meeting in
                MeetingDetailView(meeting: meeting)
            }
            .navigationDestination(for: HomeDestination.self) { destination in
                switch destination {
                case .record: RecordView()
                case .importFiles: ImportView()
                case .search: SearchView()
                case .processing: ProcessingCenterView()
                case .scheduler: SchedulerView()
                }
            }
        }
    }

    private func quickAction(_ icon: String, _ label: String) -> some View {
        VStack(spacing: 6) {
            Image(systemName: icon)
                .font(.title3)
                .foregroundStyle(Theme.accent)
            Text(label)
                .font(.caption)
                .foregroundStyle(.primary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 10)
        .background(Theme.surface, in: RoundedRectangle(cornerRadius: 12))
    }
}

enum HomeDestination: Hashable {
    case record, importFiles, search, processing, scheduler
}

struct MeetingRow: View {
    let meeting: Meeting

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text(meeting.title)
                    .font(.headline)
                Spacer()
                Text(meeting.source.label)
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
            HStack(spacing: 8) {
                Text(meeting.createdAt, format: .dateTime.month().day().hour().minute())
                Text(Clock.duration(meeting.durationMs))
                Text(meeting.state.label)
                    .padding(.horizontal, 6)
                    .padding(.vertical, 1)
                    .background(Theme.accentSoft, in: Capsule())
            }
            .font(.caption)
            .foregroundStyle(.secondary)
        }
        .padding(.vertical, 2)
    }
}
