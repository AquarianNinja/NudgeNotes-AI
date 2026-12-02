import { describe, it, expect } from 'vitest';
import { db } from '@/server/db';
import { makeUser, makeMeeting } from '../helpers/factories';
import { PLANS } from '@/server/config/plans';
import { ensureMonthlyGrant, proBalance, resolveRoute } from '@/server/services/cs01-identity/metering';
import { publish, eventsSince, latestEventId } from '@/server/lib/events';
import { canContribute, trainingEligibility, setTrainingOptIn, deidentify } from '@/server/services/cs14-consent-privacy/training';
import { PROVIDERS } from '@/server/services/cs14-consent-privacy/providers';

describe('[APP01-F071][APP01-F071.1] plans and entitlement are server-side and identical on every client', () => {
  it('Free gets no operator credits; Pro gets one idempotent monthly grant; prices are config, never hard-coded', () => {
    const free = makeUser();
    ensureMonthlyGrant(free.id);
    expect(proBalance(free.id).granted).toBe(0);
    expect(resolveRoute(free.id, 'anthropic').ok).toBe(false);

    const pro = makeUser();
    db().run("UPDATE users SET plan = 'pro' WHERE id = ?", [pro.id]);
    ensureMonthlyGrant(pro.id);
    ensureMonthlyGrant(pro.id);
    expect(proBalance(pro.id).granted).toBe(PLANS.pro.monthlyCredits);
    // Pricing research is pending: no price is displayed until configured.
    expect(PLANS.pro.priceDisplay).toBeNull();
  });
});

describe('[APP02-F015] notes refresh silently: change events reach only the owner, resumably', () => {
  it('events are stored per user and replayed after the last seen id', () => {
    const a = makeUser();
    const b = makeUser();
    const before = latestEventId(a.id);
    publish(a.id, 'artifact.updated', { meetingId: 'm1', kind: 'notes' });
    publish(b.id, 'artifact.updated', { meetingId: 'm2', kind: 'notes' });
    const seen = eventsSince(a.id, before);
    expect(seen.map((e) => e.type)).toEqual(['artifact.updated']);
    expect(JSON.stringify(seen)).not.toContain('m2');
    expect(eventsSince(a.id, latestEventId(a.id))).toEqual([]);
  });
});

describe('[APP02-F035] AI-training policy: opt-in only, never audio/voice, never Local Only', () => {
  it('refuses by default, refuses audio even when opted in, de-identifies text', () => {
    const u = makeUser();
    expect(trainingEligibility(u.id).eligible).toBe(false);
    expect(canContribute(u.id, { kind: 'feedback' }).allowed).toBe(false);
    setTrainingOptIn(u.id, true);
    expect(canContribute(u.id, { kind: 'feedback' }).allowed).toBe(true);
    for (const kind of ['audio', 'voice', 'biometric', 'recording']) expect(canContribute(u.id, { kind }).allowed).toBe(false);
    const m = makeMeeting(u.id);
    db().run('UPDATE meetings SET local_only = 1 WHERE id = ?', [m.id]);
    expect(canContribute(u.id, { kind: 'correction', meetingId: m.id })).toMatchObject({ allowed: false, reason: 'local_only' });
    expect(deidentify('Call Priya on 07700900123', ['Priya'])).not.toMatch(/Priya|07700900123/);
  });
});

describe('[APP02-F037] "Where your data goes": every provider states training and retention honestly', () => {
  it('each provider has training and retention facts; unverified facts are marked, verified ones cite a source', () => {
    expect(PROVIDERS.map((p) => p.id).sort()).toEqual(['anthropic', 'assemblyai', 'deepgram', 'google_stt', 'openai', 'recall']);
    for (const p of PROVIDERS) {
      for (const fact of [p.training, p.retention]) {
        expect(fact.text.length).toBeGreaterThan(0);
        if (fact.verified) expect(fact.source?.url).toMatch(/^https:\/\//);
        else expect(fact.text).toMatch(/verify/i);
      }
    }
  });
});
