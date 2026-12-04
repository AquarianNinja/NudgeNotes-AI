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

// Design tokens from docs/DESIGN-SYSTEM.md (BAMA design-system skill).
// Views use these instead of raw values; the prototype mirrors them.
enum Grid {
    static let s1: CGFloat = 4
    static let s2: CGFloat = 8
    static let s3: CGFloat = 12
    static let s4: CGFloat = 16
    static let s5: CGFloat = 20
    static let s6: CGFloat = 28
}

enum Radius {
    static let xs: CGFloat = 6
    static let sm: CGFloat = 8
    static let row: CGFloat = 10
    static let md: CGFloat = 12
    static let lg: CGFloat = 18
    static let xl: CGFloat = 26
}

enum Motion {
    static let quick: Double = 0.12
    static let ui: Double = 0.22
    static let appear: Double = 0.32
}
