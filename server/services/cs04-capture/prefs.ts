import 'server-only';
import { getSettings } from '@/server/services/cs01-identity/settings';

/** The capture-related subset of user settings handed to the recorder (cached on the device). */
export function capturePrefsFor(userId: string) {
  const s = getSettings(userId);
  return {
    feedbackProfile: s.feedbackProfile,
    uploadPreference: s.uploadPreference,
    autoResumeShortInterruptions: s.autoResumeShortInterruptions,
    autoResumeThresholdSeconds: s.autoResumeThresholdSeconds,
    maxRecordingMinutes: s.maxRecordingMinutes,
    silencePromptMinutes: s.silencePromptMinutes,
    stillRecordingTimeoutSeconds: s.stillRecordingTimeoutSeconds,
    shortRecordingSeconds: s.shortRecordingSeconds,
    resumeWindowDays: s.resumeWindowDays,
    defaultEngine: s.defaultEngine,
    defaultProcessing: s.defaultProcessing,
    defaultTemplateId: s.defaultTemplateId,
  };
}

export type CapturePrefsDto = ReturnType<typeof capturePrefsFor>;
