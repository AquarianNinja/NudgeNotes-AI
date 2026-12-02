# Open questions — CS-04 Capture & CS-05 Processing / Recovery

Placeholders are configurable; none of these answers was invented as a product decision.

| Ref | Question | Placeholder used | Where |
|---|---|---|---|
| OQ-31 | Silence threshold and response timeout for forgot-to-stop (APP01-F062) | `silencePromptMinutes` 15, `stillRecordingTimeoutSeconds` 300 (existing settings); "voice activity" = frame RMS ≥ 0.006 (≈ −44 dBFS) | `client/audio/policy.ts#LEVELS`, `engine.ts#tick` |
| OQ-43 | Default resume window (APP07-F023) | `resumeWindowDays` 14 (existing setting) | `sessions.ts#createRecordingSession`, `/record?resume=` |
| OQ-51 | Default threshold for automatic resume after short interruptions (APP01-F007.6) | `autoResumeThresholdSeconds` 20, switchable in the Recovery & Continuity Center | `policy.ts#interruptionDecision`, `ProcessingCenter.tsx` |
| OQ-42 | One status vocabulary | Labels come from `lib/states.ts`; "Preparing audio" for `capture.finalize` is a step label, not a new status | `cs05-processing/diagnostics.ts` |
| OQ-34 | Feature parity per client | Web build only; Watch/Live Activity/desktop capture not built | — |
| CAP-1 | What counts as "too short" vs "no meaningful audio" for the final no-Retry state (APP01-F007.5)? | < 1 s recorded audio = too short; no sample above peak 330 (≈ −40 dBFS) = no meaningful audio | `cs04-capture/config.ts` |
| CAP-2 | Silence alert window "in the first seconds" (APP01-F061.1) | 5 s; digital zeros for ≥ 2 s = microphone failure | `policy.ts#LEVELS` |
| CAP-3 | Extension step at the per-session duration limit | +30 min per "Extend"; no response within `stillRecordingTimeoutSeconds` → stop and save | `engine.ts#answerIdlePrompt` |
| CAP-4 | Join-code lifetime for adding a phone microphone | 10 minutes, same account only | `config.ts#joinCodeTtlMs` |
| CAP-5 | Segment-level discard of a resumed part: should it appear in Recently Discarded (APP01-F060.1 with APP07-F023)? | The segment is excluded and kept on the server (restorable via `POST …/segment {action:'restore'}`); no purge timer and no Recently Discarded entry (CS-16 owns that list) | `sessions.ts#discardSegment` |
| CAP-6 | Offline-started recordings: consent is confirmed on the device before capture, but the server records the grant when the device reconnects | Device confirmation time stored in `recording_sessions.context_json.consentConfirmedAtClient` | `sessions.ts`, `client/audio/recorder.ts` |
| CAP-7 | OCR assets for photo moments | tesseract.js downloads its engine and English data from its CDN (the photo itself never leaves the device for OCR). Self-hosting needs a build step copying files to `public/` (not owned here) | `client/audio/ocr.ts` |
| CAP-8 | "Save what was uploaded" when a device never returns | Explicit owner action only; missing parts become gaps; late chunks from that device are then refused | `cs05-processing/recovery.ts` |
| R-05 | Multi-device timing alignment | NTP-style offset (lowest RTT of 3–5 samples), host timeline anchor refreshed by heartbeats every 10 s, joined device re-anchors when drift > 250 ms | `policy.ts`, `engine.ts`, `sessions.ts` |
