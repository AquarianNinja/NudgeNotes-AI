import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { mockMeetingsRepository, sampleEngines } from '@/data/mock/mock-meetings';
import type { ConsentRecord, Engine, Meeting } from '@/data/types';

type KeyStatus = 'none' | 'validating' | 'invalid' | 'stored';

type AppState = {
  meetings: Meeting[];
  loading: boolean;
  loadError: boolean;
  refresh: () => void;
  engines: Engine[];
  localOnly: boolean;
  setLocalOnly: (value: boolean) => void;
  keyStatus: KeyStatus;
  keyFingerprint: string | null;
  validateKey: (key: string) => Promise<boolean>;
  deleteKey: () => void;
  consents: ConsentRecord[];
  grantConsent: (meetingId: string, vendor: string) => void;
  declineConsent: (meetingId: string) => void;
  keepRecording: (title: string) => void;
  discardRecording: () => void;
  pendingRecordingId: string | null;
  signIn: () => void;
  signedIn: boolean;
};

const AppStoreContext = createContext<AppState | null>(null);

const vendorName = 'AssemblyAI';
const retentionNote = 'Training on by default on the US endpoint; you can opt out in your vendor account.';

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [localOnly, setLocalOnly] = useState(false);
  const [keyStatus, setKeyStatus] = useState<KeyStatus>('none');
  const [keyFingerprint, setKeyFingerprint] = useState<string | null>(null);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [pendingRecordingId, setPendingRecordingId] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);

  const refresh = useCallback(() => {
    setLoading(true);
    setLoadError(false);
    mockMeetingsRepository
      .list()
      .then((rows) => {
        setMeetings(rows);
        setLoading(false);
      })
      .catch(() => {
        setLoadError(true);
        setLoading(false);
      });
  }, []);

  const grantConsent = useCallback((meetingId: string, vendor: string) => {
    setConsents((rows) => [
      ...rows.filter((row) => row.meetingId !== meetingId),
      {
        meetingId,
        vendor,
        grantedAt: new Date().toISOString(),
        purpose: 'Transcribe this recording',
        retentionNote,
      },
    ]);
  }, []);

  const declineConsent = useCallback((meetingId: string) => {
    setConsents((rows) => rows.filter((row) => row.meetingId !== meetingId));
  }, []);

  const validateKey = useCallback(async (key: string) => {
    setKeyStatus('validating');
    const valid = key.trim().length >= 20;
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (valid) {
      const fingerprint = `…${key.slice(-4)}`;
      setKeyStatus('stored');
      setKeyFingerprint(fingerprint);
      return true;
    }
    setKeyStatus('invalid');
    return false;
  }, []);

  const deleteKey = useCallback(() => {
    setKeyStatus('none');
    setKeyFingerprint(null);
  }, []);

  const keepRecording = useCallback((title: string) => {
    const id = `m-${Date.now()}`;
    setPendingRecordingId(id);
    setMeetings((rows) => [
      {
        id,
        title,
        recordedAt: new Date().toISOString(),
        durationMs: 1_200_000,
        transcript: null,
      },
      ...rows,
    ]);
    setTimeout(() => {
      setMeetings((rows) =>
        rows.map((row) =>
          row.id === id
            ? {
                ...row,
                transcript: {
                  id: `t-${id}`,
                  engineId: 'moonshine-base',
                  engineModelId: 'moonshine-ai/moonshine-base',
                  speakerAttributed: false,
                  segments: [
                    { id: 's-a', speakerId: 'sp-0', text: 'This is a sample transcript from the on-device engine.', startMs: 0, endMs: 3200 },
                    { id: 's-b', speakerId: 'sp-0', text: 'Real transcripts arrive with the development phase.', startMs: 3300, endMs: 7000 },
                  ],
                },
              }
            : row,
        ),
      );
      setPendingRecordingId(null);
    }, 1500);
  }, []);

  const discardRecording = useCallback(() => {
    setPendingRecordingId(null);
  }, []);

  const signIn = useCallback(() => setSignedIn(true), []);

  const value = useMemo<AppState>(
    () => ({
      meetings,
      loading,
      loadError,
      refresh,
      engines: sampleEngines,
      localOnly,
      setLocalOnly,
      keyStatus,
      keyFingerprint,
      validateKey,
      deleteKey,
      consents,
      grantConsent,
      declineConsent,
      keepRecording,
      discardRecording,
      pendingRecordingId,
      signIn,
      signedIn,
    }),
    [
      meetings,
      loading,
      loadError,
      refresh,
      localOnly,
      keyStatus,
      keyFingerprint,
      validateKey,
      deleteKey,
      consents,
      grantConsent,
      declineConsent,
      keepRecording,
      discardRecording,
      pendingRecordingId,
      signIn,
      signedIn,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

export function useAppStore(): AppState {
  const store = useContext(AppStoreContext);
  if (!store) throw new Error('useAppStore must be used inside AppStoreProvider');
  return store;
}

export { vendorName, retentionNote };
