import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { SQLiteDatabase } from 'expo-sqlite';
import { openDatabase } from '@/data/db/database';
import {
  consentsRepository,
  enginesRepository,
  flowsRepository,
  hasConsentRow,
  insertRecording,
  meetingsRepository,
  outboxRepository,
  saveTranscript,
  settingsRepository,
} from '@/data/db/repositories';
import { mockMeetingsRepository, sampleEngines } from '@/data/mock/mock-meetings';
import { transcribeOnDevice, ON_DEVICE_ENGINE_ID } from '@/data/net/adapter-local';
import { transcribeWithCloud } from '@/data/net/adapter-cloud';
import { gateTransport, type EgressPolicy } from '@/data/net/egress-gate';
import { MockVendorApi } from '@/data/net/mock-backend';
import { makeIdempotencyKey, processOutbox, type OutboxItem } from '@/data/outbox/outbox';
import { isFlowError } from '@/data/flows/errors';
import { sendEvent } from '@/data/flows/machine';
import { RECORD_FLOW_UNSAFE_STATES, recordMachine, sendRecordEvent, type RecordEvent, type RecordState } from '@/data/flows/record-flow';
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
  const [localOnly, setLocalOnlyState] = useState(false);
  const [keyStatus, setKeyStatus] = useState<KeyStatus>('none');
  const [keyFingerprint, setKeyFingerprint] = useState<string | null>(null);
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [pendingRecordingId, setPendingRecordingId] = useState<string | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const dbRef = useRef<SQLiteDatabase | null>(null);
  const localOnlyRef = useRef(false);

  const loadAll = useCallback(async (db: SQLiteDatabase) => {
    const meetingRepo = meetingsRepository(db);
    const rows = await meetingRepo.list();
    setMeetings(rows);
    setConsents(await consentsRepository(db).list());
    const settings = settingsRepository(db);
    setLocalOnlyState((await settings.get('localOnly')) === 'true');
    setKeyStatus((await settings.get('keyFingerprint')) ? 'stored' : 'none');
    setKeyFingerprint(await settings.get('keyFingerprint'));
    setSignedIn((await settings.get('signedIn')) === 'true');
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const db = await openDatabase();
        if (cancelled) return;
        dbRef.current = db;
        await enginesRepository(db).seed(sampleEngines);
        await loadAll(db);
        await scanCheckpoints(db, setPendingRecordingId, loadAll);
        setLoading(false);
      } catch {
        if (!cancelled) {
          try {
            const rows = await mockMeetingsRepository.list();
            setMeetings(rows);
          } catch {
            setMeetings([]);
          }
          setLoadError(true);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [loadAll]);

  const setLocalOnly = useCallback((value: boolean) => {
    setLocalOnlyState(value);
    localOnlyRef.current = value;
    const db = dbRef.current;
    if (db) void settingsRepository(db).set('localOnly', String(value));
  }, []);

  const refresh = useCallback(() => {
    const db = dbRef.current;
    if (!db) return;
    setLoading(true);
    setLoadError(false);
    meetingsRepository(db)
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
    const db = dbRef.current;
    const record: ConsentRecord = {
      meetingId,
      vendor,
      grantedAt: new Date().toISOString(),
      purpose: 'Transcribe this recording',
      retentionNote,
    };
    setConsents((rows) => [...rows.filter((row) => row.meetingId !== meetingId), record]);
    if (db) void consentsRepository(db).grant(record);
  }, []);

  const declineConsent = useCallback((meetingId: string) => {
    const db = dbRef.current;
    setConsents((rows) => rows.filter((row) => row.meetingId !== meetingId));
    if (db) void consentsRepository(db).revokeForMeeting(meetingId);
    void runRecordEvent(db, { type: 'fail' });
  }, []);

  const validateKey = useCallback(async (key: string) => {
    setKeyStatus('validating');
    const db = dbRef.current;
    const valid = key.trim().length >= 20;
    await new Promise((resolve) => setTimeout(resolve, 400));
    if (valid) {
      const fingerprint = `…${key.slice(-4)}`;
      setKeyStatus('stored');
      setKeyFingerprint(fingerprint);
      if (db) void settingsRepository(db).set('keyFingerprint', fingerprint);
      return true;
    }
    setKeyStatus('invalid');
    return false;
  }, []);

  const deleteKey = useCallback(() => {
    setKeyStatus('none');
    setKeyFingerprint(null);
    const db = dbRef.current;
    if (db) void settingsRepository(db).remove('keyFingerprint');
  }, []);

  const keepRecording = useCallback((title: string) => {
    const db = dbRef.current;
    if (!db) return;
    const meetingId = `m-${Date.now()}`;
    void (async () => {
      const flowStore = flowsRepository<RecordState>(db, 'record');
      const flowId = pendingRecordingId ?? meetingId;
      const snapshot = await flowStore.load(flowId);
      await sendRecordEvent(
        flowStore,
        flowId,
        { type: 'keep' },
        new Date().toISOString(),
        meetingId,
      );
      if (!snapshot || RECORD_FLOW_UNSAFE_STATES.includes(snapshot.state) || snapshot.state === 'review' || snapshot.state === 'failed') {
        const meeting: Meeting = {
          id: meetingId,
          title,
          recordedAt: new Date().toISOString(),
          durationMs: 1_200_000,
          state: 'processing',
          transcript: null,
        };
        await meetingsRepository(db).insert(meeting);
        await insertRecording(db, {
          id: `rec-${meetingId}`,
          meetingId,
          fileUri: `file://recordings/${meetingId}.wav`,
          format: 'wav',
          bytes: 1_200_000,
        });
        setPendingRecordingId(null);
        await loadAll(db);
        await runTranscription(db, meetingId, consents, localOnlyRef.current, loadAll);
      }
    })().catch(() => setLoadError(true));
  }, [consents, loadAll, pendingRecordingId]);

  const discardRecording = useCallback(() => {
    const db = dbRef.current;
    setPendingRecordingId(null);
    if (!db) return;
    void (async () => {
      const flowStore = flowsRepository<RecordState>(db, 'record');
      const flowId = pendingRecordingId;
      if (flowId) await sendRecordEvent(flowStore, flowId, { type: 'discard' }, new Date().toISOString());
      await loadAll(db);
    })().catch(() => undefined);
  }, [loadAll, pendingRecordingId]);

  const signIn = useCallback(() => {
    setSignedIn(true);
    const db = dbRef.current;
    if (db) void settingsRepository(db).set('signedIn', 'true');
  }, []);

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
      meetings, loading, loadError, refresh, localOnly, setLocalOnly, keyStatus, keyFingerprint,
      validateKey, deleteKey, consents, grantConsent, declineConsent, keepRecording,
      discardRecording, pendingRecordingId, signIn, signedIn,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}

async function runRecordEvent(db: SQLiteDatabase | null, event: RecordEvent): Promise<void> {
  if (!db) return;
  const flowStore = flowsRepository<RecordState>(db, 'record');
  const flows = await flowStore.list();
  const unsafe = flows.filter((flow) => RECORD_FLOW_UNSAFE_STATES.includes(flow.state) || flow.state === 'review');
  for (const flow of unsafe) {
    await sendRecordEvent(flowStore, flow.id, event, new Date().toISOString());
  }
}

async function scanCheckpoints(
  db: SQLiteDatabase,
  setPendingRecordingId: (id: string | null) => void,
  loadAll: (db: SQLiteDatabase) => Promise<void>,
): Promise<void> {
  const flowStore = flowsRepository<RecordState>(db, 'record');
  const flows = await flowStore.list();
  for (const flow of flows) {
    if (flow.state === 'recording' || flow.state === 'paused') {
      await sendEvent(recordMachine, flowStore, flow.id, { type: 'recovered' }, new Date().toISOString());
      setPendingRecordingId(flow.id);
    } else if (flow.state === 'processing') {
      await sendEvent(recordMachine, flowStore, flow.id, { type: 'recovered' }, new Date().toISOString());
      if (flow.meetingId) {
        await runTranscription(db, flow.meetingId, await consentsRepository(db).list(), false, loadAll);
      }
    }
  }
}

async function runTranscription(
  db: SQLiteDatabase,
  meetingId: string,
  consents: ConsentRecord[],
  localOnly: boolean,
  loadAll: (db: SQLiteDatabase) => Promise<void>,
): Promise<void> {
  const engine = sampleEngines.find((candidate) => candidate.lane === 'cloud') ?? null;
  const cloudConsented = consents.some((record) => record.meetingId === meetingId);
  const flowStore = flowsRepository<RecordState>(db, 'record');

  const finish = async (result: { transcript: Parameters<typeof saveTranscript>[2] } | { error: unknown }) => {
    const flowId = meetingId;
    if ('transcript' in result) {
      await saveTranscript(db, meetingId, result.transcript);
      await meetingsRepository(db).setState(meetingId, 'ready');
      await sendEvent(recordMachine, flowStore, flowId, { type: 'transcribed' }, new Date().toISOString());
    } else {
      await meetingsRepository(db).setState(meetingId, 'failed');
      await sendEvent(recordMachine, flowStore, flowId, { type: 'fail' }, new Date().toISOString());
    }
    await loadAll(db);
  };

  const useCloud = engine !== null && cloudConsented && !localOnly;
  if (useCloud && engine) {
    const policy: EgressPolicy = {
      localOnly,
      hasConsent: (id, vendor) => hasConsentRow(db, id, vendor) as unknown as boolean,
      telemetryOptIn: false,
      backupOptIn: false,
    };
    const outbox = outboxRepository(db);
    const item: OutboxItem = {
      id: `ob-${meetingId}`,
      idempotencyKey: makeIdempotencyKey('cloud-transcribe', meetingId, 'v1'),
      kind: 'cloud-transcribe',
      payload: { meetingId },
      status: 'pending',
      attempts: 0,
      createdAt: new Date().toISOString(),
    };
    await outbox.enqueue(item);
    await processOutbox(outbox, async (queued) => {
      const payload = queued.payload as { meetingId: string };
      const transcript = await transcribeWithCloud(
        { transport: gateTransport(policy), api: new MockVendorApi({ latencyMs: 0, pollsWithRemaining: 1 }) },
        { meetingId: payload.meetingId, vendor: vendorName, fileRef: `file://recordings/${payload.meetingId}.wav`, engineModelId: 'assemblyai/stt-3.7' },
      );
      await finish({ transcript });
    }, new Date().toISOString()).catch(async (error: unknown) => {
      if (isFlowError(error)) await finish({ error });
      else await finish({ error });
    });
    return;
  }

  const transcript = await transcribeOnDevice({
    fileRef: meetingId,
    engineModelId: 'moonshine-ai/moonshine-base',
  }).catch(() => null);
  if (transcript) {
    await finish({ transcript });
  } else {
    await finish({ error: new Error('on-device engine failed') });
  }
}

export function useAppStore(): AppState {
  const store = useContext(AppStoreContext);
  if (!store) throw new Error('useAppStore must be used inside AppStoreProvider');
  return store;
}

export { vendorName, retentionNote, ON_DEVICE_ENGINE_ID };
