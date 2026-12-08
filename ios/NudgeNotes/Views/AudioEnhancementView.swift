import SwiftUI

// Snapshot page 23. APP09-F001: audio health assessment and enhancement.
// The original is always kept (except authorised redaction); enhancement may
// be skipped entirely. APP08-F002: recap share links can require a password;
// five wrong attempts lock the link and public links stay summary-only.
struct AudioEnhancementView: View {
    let meeting: Meeting

    private static let modes = [
        "Automatic", "Voice focus", "Room cleanup", "Phone call", "Music room", "Keep original"
    ]

    @State private var audioMode = "Automatic"
    @State private var requirePassword = false
    @State private var enhanced = false

    private var assessment: (score: Int, issues: [String]) {
        AppModel.audioHealthAssessment(noisePercent: 62, echoPercent: 34, loudnessPercent: 12)
    }

    var body: some View {
        List {
            Section("Health assessment") {
                HStack(spacing: 14) {
                    ZStack {
                        Circle().stroke(Color.secondary.opacity(0.2), lineWidth: 6)
                        Circle()
                            .trim(from: 0, to: Double(assessment.score) / 100)
                            .stroke(Theme.accent, style: StrokeStyle(lineWidth: 6, lineCap: .round))
                            .rotationEffect(.degrees(-90))
                    }
                    .frame(width: 56, height: 56)
                    Text("\(assessment.score)")
                        .font(.title2.weight(.semibold))
                    VStack(alignment: .leading, spacing: 2) {
                        ForEach(assessment.issues, id: \.self) { issue in
                            Text(issue).font(.caption)
                        }
                    }
                    .foregroundStyle(.secondary)
                }
            }

            Section("Enhancement mode (APP09-F001)") {
                ForEach(Self.modes, id: \.self) { mode in
                    Button {
                        audioMode = mode
                        enhanced = mode != "Keep original"
                    } label: {
                        HStack {
                            Text(mode)
                            Spacer()
                            if audioMode == mode {
                                Image(systemName: "checkmark.circle.fill").foregroundStyle(.tint)
                            }
                        }
                    }
                    .buttonStyle(.plain)
                }
                Text("Cleaner sound is not always a better transcript — voices can sound unnatural even when the transcript improves.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            Section("Before and after") {
                Label("Original — always kept (except authorised redaction).", systemImage: "waveform")
                    .font(.subheadline)
                Label(enhanced ? "Enhanced (\(audioMode)) — clearly labelled as enhanced."
                                : "Enhanced — skipped; the original stays as-is.",
                      systemImage: "waveform.badge.plus")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
            }

            Section("Quality report") {
                Text("Noise: moderate to strong · Reverb: mild to strong · Loudness: fairly even")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }

            Section("Share recap (APP08-F002)") {
                Toggle("Require password for this link", isOn: $requirePassword)
                if requirePassword {
                    Text("Recipients must enter the password. Five wrong attempts lock the link; public links never unlock more than summary-only.")
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            } footer: {
                Text("The original audio is always kept; enhancement may be skipped entirely.")
            }
        }
        .navigationTitle("Audio")
        .navigationBarTitleDisplayMode(.inline)
    }
}
