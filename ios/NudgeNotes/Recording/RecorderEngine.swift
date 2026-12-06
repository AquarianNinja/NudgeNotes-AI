import AVFoundation
import Foundation
import os

/// Captures microphone audio into an .m4a file, tracks elapsed time across
/// pauses, and exposes a live input level for the meter.
///
/// The tap closure runs on the audio render thread, so mutable state is
/// guarded by locks. Everything else is called from the main actor.
final class RecorderEngine: @unchecked Sendable {

    struct PauseTracker {
        private(set) var accumulatedMs: Int = 0
        private var segmentStart: Date?

        mutating func beginSegment(at date: Date = Date()) {
            guard segmentStart == nil else { return }
            segmentStart = date
        }

        mutating func endSegment(at date: Date = Date()) {
            guard let start = segmentStart else { return }
            accumulatedMs += Int(date.timeIntervalSince(start) * 1000)
            segmentStart = nil
        }

        var elapsedMs: Int {
            guard let start = segmentStart else { return accumulatedMs }
            return accumulatedMs + Int(Date().timeIntervalSince(start) * 1000)
        }

        var isRunning: Bool { segmentStart != nil }
    }

    private let engine = AVAudioEngine()
    private var file: AVAudioFile?
    private let lock = OSAllocatedUnfairLock<Worker>(initialState: Worker())

    struct Worker {
        var paused = false
        var level: Float = 0
        var tracker = PauseTracker()
    }

    private(set) var outputURL: URL?

    var isRecording: Bool { engine.isRunning }

    func start(into url: URL) throws {
        let session = AVAudioSession.sharedInstance()
        try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker])
        try session.setActive(true)

        let input = engine.inputNode
        let format = input.outputFormat(forBus: 0)
        let settings: [String: Any] = [
            AVFormatIDKey: kAudioFormatMPEG4AAC,
            AVSampleRateKey: format.sampleRate,
            AVNumberOfChannelsKey: max(1, format.channelCount),
            AVEncoderAudioQualityKey: AVAudioQuality.high.rawValue,
        ]
        let audioFile = try AVAudioFile(forWriting: url, settings: settings)
        lock.withLock {
            $0.paused = false
            $0.level = 0
            $0.tracker = PauseTracker()
        }
        file = audioFile
        outputURL = url

        input.installTap(onBus: 0, bufferSize: 4096, format: format) { [weak self] buffer, _ in
            guard let self else { return }
            self.lock.withLock { worker in
                if !worker.paused {
                    try? audioFile.write(from: buffer)
                }
                worker.level = Self.rmsLevel(of: buffer)
            }
        }
        engine.prepare()
        try engine.start()
        lock.withLock { $0.tracker.beginSegment() }
    }

    func pause() {
        engine.pause()
        lock.withLock { $0.tracker.endSegment() }
    }

    func resume() {
        try? engine.start()
        lock.withLock { $0.tracker.beginSegment() }
    }

    func stop() {
        engine.stop()
        engine.inputNode.removeTap(onBus: 0)
        lock.withLock { $0.tracker.endSegment() }
        file = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    var elapsedMs: Int {
        lock.withLock { $0.tracker.elapsedMs }
    }

    var isPaused: Bool {
        lock.withLock { !$0.tracker.isRunning }
    }

    var level: Float {
        lock.withLock { $0.level }
    }

    static func rmsLevel(of buffer: AVAudioPCMBuffer) -> Float {
        guard let channel = buffer.floatChannelData?[0] else { return 0 }
        let frames = Int(buffer.frameLength)
        guard frames > 0 else { return 0 }
        var sum: Float = 0
        for i in 0..<frames {
            let sample = channel[i]
            sum += sample * sample
        }
        let rms = sqrt(sum / Float(frames))
        return min(1, max(0, rms * 8))
    }
}
