import SwiftUI

enum Theme {
    static let accent = Color(red: 0.0, green: 0.58, blue: 0.58)
    static let accentSoft = Color(red: 0.0, green: 0.58, blue: 0.58).opacity(0.14)
    static let danger = Color(red: 0.86, green: 0.27, blue: 0.24)
    static let surface = Color(uiColor: .secondarySystemGroupedBackground)

    static let recording = danger
}

enum AppWord {
    static let tagline = "Accurate transcripts, honest notes, private by default."
    static let notEstablished = "Not established"
}
