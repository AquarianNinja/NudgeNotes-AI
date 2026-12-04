import SwiftUI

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
