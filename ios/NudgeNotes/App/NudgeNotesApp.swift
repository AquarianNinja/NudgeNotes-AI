import SwiftUI
import SwiftData

private struct SnapshotPageKey: EnvironmentKey {
    static let defaultValue: String? = nil
}

extension EnvironmentValues {
    var snapshotPage: String? {
        get { self[SnapshotPageKey.self] }
        set { self[SnapshotPageKey.self] = newValue }
    }
}

enum Snapshot {
    static let page = ProcessInfo.processInfo.environment["SNAPSHOT_PAGE"]
    static let scheme = ProcessInfo.processInfo.environment["SNAPSHOT_SCHEME"] ?? "light"
    static var isEnabled: Bool { page != nil }

    static var colorScheme: ColorScheme { scheme == "dark" ? .dark : .light }

    /// APP_SNAPSHOT mode: render one page in one scheme to Documents/snapshots.
    @MainActor
    static func renderPage(container: ModelContainer) {
        guard let page else { return }
        let context = ModelContext(container)
        let rootView = Group {
            switch page {
            case "01-home": HomeView().environment(\.snapshotPage, page)
            case "02-meetings": MeetingsView().environment(\.snapshotPage, page)
            case "03-meeting-detail": MeetingDetailView(meetingID: sampleMeetingID(context: context))
            case "05-record": RecordView()
            case "06-action-center": ActionCenterView().environment(\.snapshotPage, page)
            case "07-settings": SettingsView()
            case "08-search": SearchView()
            case "09-diary": DiaryView()
            case "10-processing": ProcessingCenterView()
            case "11-chat": TeamChatView()
            default: HomeView()
            }
        }
        .modelContainer(container)
        .environmentObject(AppModel())
        .environment(\.colorScheme, colorScheme)
        .frame(width: 393, height: 852)
        .background(Color(uiColor: .systemGroupedBackground))

        let renderer = ImageRenderer(content: rootView)
        renderer.proposedSize = ProposedViewSize(width: 393, height: 852)
        renderer.scale = 2

        let directory = documentsSnapshotsDirectory()
        try? FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
        if let image = renderer.uiImage, let data = image.pngData() {
            let url = directory.appendingPathComponent("\(page)-\(scheme).png")
            try? data.write(to: url)
        }
        let layout = """
        {"page":"\(page)","scheme":"\(scheme)","width":393,"height":852,"scale":2}
        """
        try? layout.write(
            to: directory.appendingPathComponent("\(page)-\(scheme).json"),
            atomically: true,
            encoding: .utf8
        )
    }

    private static func sampleMeetingID(context: ModelContext) -> PersistentIdentifier? {
        var descriptor = FetchDescriptor<Meeting>()
        descriptor.fetchLimit = 1
        return (try? context.fetch(descriptor))?.first?.persistentModelID
    }

    static func documentsSnapshotsDirectory() -> URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
            .appendingPathComponent("snapshots")
    }
}

enum Tab: Hashable {
    case home, meetings, record, actions, chat, diary, settings

    var label: String {
        switch self {
        case .home: return "Home"
        case .meetings: return "Meetings"
        case .record: return "Record"
        case .actions: return "Action Center"
        case .chat: return "Team Chat"
        case .diary: return "Diary"
        case .settings: return "Settings"
        }
    }

    var icon: String {
        switch self {
        case .home: return "house"
        case .meetings: return "books.vertical"
        case .record: return "mic.fill"
        case .actions: return "checkmark.square"
        case .chat: return "bubble.left.and.bubble.right.fill"
        case .diary: return "notebook"
        case .settings: return "gearshape"
        }
    }

    static func fromSnapshotPage(_ page: String?) -> Tab {
        switch page {
        case "02-meetings": return .meetings
        case "05-record": return .record
        case "06-action-center": return .actions
        case "07-settings": return .settings
        case "09-diary": return .diary
        case "11-chat": return .chat
        default: return .home
        }
    }
}

struct RootView: View {
    @Environment(\.snapshotPage) private var snapshotPage
    @State private var selection: Tab = .home

    var body: some View {
        TabView(selection: $selection) {
            HomeView()
                .tabItem { Label(Tab.home.label, systemImage: Tab.home.icon) }
                .tag(Tab.home)
            MeetingsView()
                .tabItem { Label(Tab.meetings.label, systemImage: Tab.meetings.icon) }
                .tag(Tab.meetings)
            RecordView()
                .tabItem { Label(Tab.record.label, systemImage: Tab.record.icon) }
                .tag(Tab.record)
            ActionCenterView()
                .tabItem { Label(Tab.actions.label, systemImage: Tab.actions.icon) }
                .tag(Tab.actions)
            TeamChatView()
                .tabItem { Label(Tab.chat.label, systemImage: Tab.chat.icon) }
                .tag(Tab.chat)
            DiaryView()
                .tabItem { Label(Tab.diary.label, systemImage: Tab.diary.icon) }
                .tag(Tab.diary)
            SettingsView()
                .tabItem { Label(Tab.settings.label, systemImage: Tab.settings.icon) }
                .tag(Tab.settings)
        }
        .tint(Theme.accent)
        .onAppear {
            if let page = snapshotPage { selection = Tab.fromSnapshotPage(page) }
        }
    }
}

@main
struct NudgeNotesApp: App {
    let container: ModelContainer
    @StateObject private var model: AppModel

    init() {
        let model = AppModel()
        _model = StateObject(wrappedValue: model)
        let inMemory = Snapshot.isEnabled
        do {
            container = try ModelContainer(
                for: Meeting.self, TranscriptSegment.self, NoteSection.self,
                ActionItem.self, Bookmark.self, Thought.self,
                ChatContact.self, ChatConversation.self, ChatMessage.self, ChatInvitation.self,
                BotRun.self, RedactionRecord.self,
                configurations: ModelConfiguration(isStoredInMemoryOnly: inMemory)
            )
        } catch {
            fatalError("Could not create the store: \(error)")
        }
        if inMemory {
            let context = container.mainContext
            model.seedSampleData(context: context)
            try? context.save()
        }
    }

    var body: some Scene {
        WindowGroup {
            if Snapshot.isEnabled {
                SnapshotHost(container: container)
            } else {
                RootView()
                    .modelContainer(container)
                    .environmentObject(model)
            }
        }
    }
}

struct SnapshotHost: View {
    let container: ModelContainer

    var body: some View {
        Color(uiColor: .systemGroupedBackground)
            .ignoresSafeArea()
            .task {
                Snapshot.renderPage(container: container)
            }
    }
}
