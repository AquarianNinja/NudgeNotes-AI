import SwiftUI

// Snapshot page 20. APP10-F003: meeting scheduler and booking links.
// Booking pages show free/busy only; spam limits; the user's personal video
// link is the default with automatic Zoom/Meet/Teams link creation where
// connected; booked meetings can carry the recording notice (APP07-F052) and
// be marked for the bot (consent per APP02-F002).
struct SchedulerView: View {
    struct BookedHold: Identifiable {
        let id = UUID()
        let slot: Date
        let recordingNotice: Bool
        let markForBot: Bool
    }

    @State private var selectedSlot: Date?
    @State private var recordingNotice = true
    @State private var markForBot = false
    @State private var bookings: [BookedHold] = []

    private var slots: [Date] {
        AppModel.bookingSlots(from: .now, days: 3, hours: [9, 10, 13, 15])
    }

    var body: some View {
        List {
            Section("Your booking link") {
                Text("nudgenotes.app/book/you")
                    .font(.subheadline.weight(.semibold))
                    .textSelection(.enabled)
                Text("Free/busy only · daily limit 5 · spam-protected")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                Text("Video link: personal link by default; Zoom, Meet and Teams links created automatically where connected.")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Section("Pick a slot") {
                ForEach(slots, id: \.self) { slot in
                    Button {
                        selectedSlot = selectedSlot == slot ? nil : slot
                    } label: {
                        HStack {
                            Text(slot.formatted(date: .abbreviated, time: .shortened))
                                .font(.subheadline)
                            Spacer()
                            if selectedSlot == slot {
                                Image(systemName: "checkmark.circle.fill").foregroundStyle(.tint)
                            }
                        }
                    }
                    .buttonStyle(.plain)
                }
                Text("Working hours 09:00–18:00 · 10 min buffer · 2 h minimum notice")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }
            Section("Booking options") {
                Toggle("Recording notice (APP07-F052)", isOn: $recordingNotice)
                Toggle("Mark for bot (APP02-F002 consent)", isOn: $markForBot)
            }
            Section {
                Button("Hold this slot") {
                    guard let slot = selectedSlot else { return }
                    bookings.insert(BookedHold(slot: slot, recordingNotice: recordingNotice, markForBot: markForBot), at: 0)
                    selectedSlot = nil
                }
                .disabled(selectedSlot == nil)
            } footer: {
                Text("Calendar write permission is requested only when you first enable scheduling (OQ-27). Reschedule and cancel live on the booking page; payments stay separate from the app subscription (APP01-F071).")
            }
            if !bookings.isEmpty {
                Section("Booked meetings") {
                    ForEach(bookings) { booking in
                        VStack(alignment: .leading, spacing: 2) {
                            Text(booking.slot.formatted(date: .abbreviated, time: .shortened))
                                .font(.subheadline.weight(.semibold))
                            Text("\(booking.recordingNotice ? "recording notice on" : "no notice") · \(booking.markForBot ? "bot joins" : "no bot")")
                                .font(.caption)
                                .foregroundStyle(.secondary)
                        }
                    }
                }
            }
        }
        .navigationTitle("Scheduler")
        .navigationBarTitleDisplayMode(.inline)
    }
}
