import SwiftUI

// APP01-F007.2 / F007.3 / APP02-F020 / APP07-F045: shared status and meta badges.
struct StatusBadge: View {
    let text: String
    var tone: Tone = .accent

    enum Tone { case accent, warning, danger, neutral }

    var body: some View {
        Text(text)
            .font(.caption2.weight(.semibold))
            .padding(.horizontal, 7)
            .padding(.vertical, 2)
            .background(backgroundColor, in: Capsule())
            .foregroundStyle(foregroundColor)
    }

    private var backgroundColor: Color {
        switch tone {
        case .accent: return Theme.accentSoft
        case .warning: return Color.orange.opacity(0.15)
        case .danger: return Theme.danger.opacity(0.14)
        case .neutral: return Color.secondary.opacity(0.12)
        }
    }

    private var foregroundColor: Color {
        switch tone {
        case .accent: return Theme.accent
        case .warning: return .orange
        case .danger: return Theme.danger
        case .neutral: return .secondary
        }
    }
}

extension ProcessingStatus {
    var tone: StatusBadge.Tone {
        switch self {
        case .completed: return .accent
        case .pending: return .neutral
        case .transcribing, .generatingNotes: return .warning
        case .paused: return .neutral
        case .failed: return .danger
        }
    }
}

extension UploadStatus {
    var tone: StatusBadge.Tone {
        switch self {
        case .uploaded: return .accent
        case .uploading, .queued: return .warning
        case .waitingForConnection, .savedOffline, .paused: return .neutral
        case .uploadFailed: return .danger
        }
    }
}

// APP01-F007.2: progress bar with an honest ETA line.
struct ProcessingProgress: View {
    let percent: Int
    let notesStatus: NotesStatus

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            ProgressView(value: Double(min(100, max(0, percent))), total: 100)
                .tint(Theme.accent)
            Text(etaLabel)
                .font(.caption2)
                .foregroundStyle(.secondary)
        }
    }

    private var etaLabel: String {
        if percent >= 100 { return notesStatus.label }
        if percent == 0 { return "Calculating estimate…" }
        return "\(percent)% · \(notesStatus == .transcriptReady ? "AI notes in progress" : "Estimate unavailable")"
    }
}

/// Evidence chip (web: components/notes/EvidenceChip.tsx). Shows the cited
/// moment and jumps to it.
struct EvidenceChip: View {
    let startMs: Int
    let onTap: () -> Void

    var body: some View {
        Button(action: onTap) {
            HStack(spacing: 4) {
                Image(systemName: "play.fill")
                    .font(.system(size: 8))
                Text(Clock.format(startMs))
                    .monospacedDigit()
            }
            .font(.caption.weight(.medium))
            .padding(.horizontal, 8)
            .padding(.vertical, 3)
            .background(Theme.accentSoft, in: Capsule())
            .foregroundStyle(Theme.accent)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Jump to transcript at \(Clock.format(startMs))")
    }
}

/// Live input level, drawn as stacked bars (web: components/recording/LevelMeter.tsx).
struct LevelMeter: View {
    let level: Float

    private let barCount = 5

    var body: some View {
        HStack(spacing: 4) {
            ForEach(0..<barCount, id: \.self) { index in
                Capsule()
                    .fill(index < filled ? Theme.recording : Theme.accentSoft)
                    .frame(width: 8, height: CGFloat(10 + index * 6))
            }
        }
        .animation(.easeOut(duration: 0.1), value: filled)
    }

    private var filled: Int {
        Int(round(level * Float(barCount)))
    }
}

/// APP13-F001 photo moment card; its text becomes searchable.
struct PhotoMomentCard: View {
    let moment: PhotoMoment

    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: "photo.fill")
                .foregroundStyle(Theme.accent)
            VStack(alignment: .leading, spacing: 2) {
                Text(moment.note.isEmpty ? "Photo moment" : moment.note)
                    .font(.subheadline)
                Text("\(Clock.format(moment.atMs)) · \(moment.createdAt.formatted(date: .omitted, time: .shortened))")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
            }
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Theme.surface, in: RoundedRectangle(cornerRadius: 12))
    }
}
