import { describe, expect, it } from 'vitest';
import { db } from '@/server/db';
import { makeMeeting, makeUser } from '../helpers/factories';
import { createVersion, ensureArtifact, publishVersion, restoreVersion, versionContent, getVersion } from '@/server/services/cs02-core/versioning';
import { descendants, link } from '@/server/services/cs02-core/lineage';
import { canTransition } from '@/server/services/cs02-core/state-registry';
import { scrub } from '@/server/lib/log';
import { seal, unseal } from '@/server/lib/crypto';
import { storeKey, readUserKey, listKeys } from '@/server/services/cs01-identity/vault';
import { authorize, MeteringError, proBalance, settle } from '@/server/services/cs01-identity/metering';
import { enqueue, getJob } from '@/server/services/cs05-processing/queue';
import { registerJobHandler } from '@/server/jobs/registry';
import { drainForTests } from '@/server/services/cs05-processing/worker';
import { RetryableJobError, WaitJobError } from '@/server/jobs/types';
import { nextRun } from '@/server/services/cs20-notify/scheduler';
import { notify, listNotifications } from '@/server/services/cs20-notify/notifications';
import { flagEnabled } from '@/server/config/flags';

const owner = makeUser({ name: 'Owner' });

describe('[APP01-F008][APP07-F043][X-09] artifact versioning', () => {
  it('creates immutable versions, publishes, restores, and rejects stale writes', () => {
    const m = makeMeeting(owner.id);
    const art = ensureArtifact({ meetingId: m.id, ownerId: owner.id, kind: 'notes' });
    const v1 = createVersion({ artifactId: art.id, origin: 'generate', content: { md: 'one' }, createdBy: owner.id });
    const v2 = createVersion({ artifactId: art.id, origin: 'edit', content: { md: 'two' }, createdBy: owner.id, expectedCurrentVersionId: v1.id });
    expect(v2.version_no).toBe(2);
    expect(() => createVersion({ artifactId: art.id, origin: 'edit', content: { md: 'stale' }, createdBy: owner.id, expectedCurrentVersionId: v1.id })).toThrow(/changed elsewhere/);
    publishVersion(art.id, v1.id);
    const r = restoreVersion(art.id, v1.id, owner.id);
    expect(versionContent<{ md: string }>(getVersion(r.id))).toEqual({ md: 'one' });
    expect(r.version_no).toBe(3);
  });
});

describe('[X-13] lineage graph', () => {
  it('walks every descendant of a meeting', () => {
    const m = makeMeeting(owner.id);
    const art = ensureArtifact({ meetingId: m.id, ownerId: owner.id, kind: 'transcript' });
    const v = createVersion({ artifactId: art.id, origin: 'engine', content: {}, createdBy: null });
    link({ kind: 'artifact_version', id: v.id }, { kind: 'export', id: 'exp-1' }, 'export');
    const ds = descendants({ kind: 'meeting', id: m.id }).map((r) => `${r.kind}:${r.id}`);
    expect(ds).toContain(`artifact:${art.id}`);
    expect(ds).toContain(`artifact_version:${v.id}`);
    expect(ds).toContain('export:exp-1');
  });
});

describe('[X-05] state machine registry', () => {
  it('allows valid transitions and blocks invalid ones', () => {
    expect(canTransition('upload', 'uploaded', 'verified')).toBe(true);
    expect(canTransition('upload', 'verified', 'uploading')).toBe(false);
    expect(canTransition('deletion', 'permanently_deleted', 'active')).toBe(false);
    expect(canTransition('recording', null, 'consent_pending')).toBe(true);
    expect(canTransition('recording', null, 'recording')).toBe(false);
  });
});

describe('[T-1.3] privacy-safe logging', () => {
  it('redacts free text, emails and keys but keeps ids and codes', () => {
    expect(scrub('01a230df-c543-7bff-9947-7824d7fc2353')).toBe('01a230df-c543-7bff-9947-7824d7fc2353');
    expect(scrub('upload_failed')).toBe('upload_failed');
    expect(scrub('Our Q3 revenue was 4 million')).toMatch(/^\[redacted/);
    expect(scrub('ada@example.com')).toMatch(/^\[redacted/);
    expect(scrub('sk-ant-api03-abcdef')).toMatch(/^\[redacted/);
  });
});

describe('[APP01-F068][APP01-F005] key vault', () => {
  it('seals keys with owner-bound AAD and never lists plaintext', () => {
    const s = seal('secret', 'a');
    expect(() => unseal(s, 'b')).toThrow();
    storeKey(owner.id, 'anthropic', 'sk-ant-test-1234');
    expect(readUserKey(owner.id, 'anthropic')).toBe('sk-ant-test-1234');
    const listed = JSON.stringify(listKeys(owner.id));
    expect(listed).not.toContain('sk-ant-test');
    expect(listed).toContain('1234');
    const raw = JSON.stringify(db().all('SELECT * FROM provider_credentials'));
    expect(raw).not.toContain('sk-ant-test');
  });
});

describe('[APP07-F022][X-15] metering', () => {
  it('refuses without a configured key and never allows overage on Pro', () => {
    const u = makeUser();
    expect(() => authorize({ userId: u.id, activity: 'notes', provider: 'openai', quantities: { inputTokens: 1000 } })).toThrow(MeteringError);
    const pro = makeUser({ plan: 'pro' });
    storeKey(pro.id, 'anthropic', 'sk-ant-own-9999'); // BYOK wins over Pro
    const t = authorize({ userId: pro.id, activity: 'notes', provider: 'anthropic', quantities: { inputTokens: 1000, outputTokens: 500 } });
    expect(t.wallet).toBe('byok');
    expect(t.estimate.unit).toBe('tokens');
    settle(t, { inputTokens: 900, outputTokens: 400 });
    expect(proBalance(pro.id).granted).toBeGreaterThan(0);
  });
});

describe('[APP01-F007.1][APP01-F007.5] job queue', () => {
  it('runs handlers, retries transient errors, parks waits, and is idempotent', async () => {
    let calls = 0;
    registerJobHandler('test.flaky', async () => {
      calls++;
      if (calls === 1) throw new RetryableJobError('net', 'retry', 1);
      return { ok: true };
    });
    registerJobHandler('test.wait', async () => {
      throw new WaitJobError('needs_approval', 'approve');
    });
    const a = enqueue({ kind: 'test.flaky', userId: owner.id, idempotencyKey: 'k1' });
    const a2 = enqueue({ kind: 'test.flaky', userId: owner.id, idempotencyKey: 'k1' });
    expect(a2.id).toBe(a.id);
    const w = enqueue({ kind: 'test.wait', userId: owner.id });
    await drainForTests();
    await new Promise((r) => setTimeout(r, 30));
    await drainForTests();
    expect(getJob(a.id)!.status).toBe('completed');
    expect(calls).toBe(2);
    expect(getJob(w.id)!.status).toBe('waiting');
  });
});

describe('[X-03] scheduler rules', () => {
  it('computes next runs in a timezone', () => {
    const base = Date.UTC(2026, 11, 1, 10, 0); // Tue 1 Dec 2026 10:00 UTC
    const next = nextRun('daily@09:00', 'UTC', base)!;
    expect(new Date(next).toISOString()).toBe('2026-12-02T09:00:00.000Z');
    const wk = nextRun('weekly:fri@08:30', 'Europe/London', base)!;
    expect(new Date(wk).toISOString()).toBe('2026-12-04T08:30:00.000Z');
    expect(nextRun('weekdays@09:00', 'UTC', Date.UTC(2026, 11, 4, 12))).toBe(Date.UTC(2026, 11, 7, 9));
  });
});

describe('[X-17] notifications dedupe', () => {
  it('suppresses duplicates within the window', () => {
    notify({ userId: owner.id, kind: 'bot.failed', title: 'Bot could not join', dedupeKey: 'bot_fail:m1:not_admitted' });
    notify({ userId: owner.id, kind: 'bot.failed', title: 'Bot could not join', dedupeKey: 'bot_fail:m1:not_admitted' });
    expect(listNotifications(owner.id).filter((n) => n.kind === 'bot.failed')).toHaveLength(1);
  });
});

describe('[RG-02] release gates', () => {
  it('biometric recognition flag is off by default', () => {
    expect(flagEnabled('biometric_recognition')).toBe(false);
  });
});
