import { checkEgress, type EgressPolicy, type EgressRequest } from '@/data/net/egress-gate';

const openPolicy: EgressPolicy = {
  localOnly: false,
  hasConsent: () => true,
  telemetryOptIn: false,
  backupOptIn: false,
};

const localOnlyPolicy: EgressPolicy = {
  localOnly: true,
  hasConsent: () => true,
  telemetryOptIn: false,
  backupOptIn: false,
};

describe('egress gate', () => {
  it('denies a cloud adapter call without a consent record for that meeting (S-010)', () => {
    const policy: EgressPolicy = { ...openPolicy, hasConsent: () => false };
    const decision = checkEgress(policy, {
      target: 'cloud-adapter',
      meetingId: 'm-1',
      vendor: 'AssemblyAI',
    });
    expect(decision).toEqual({ allowed: false, reason: 'consent-required' });
  });

  it('denies a cloud adapter call in local-only mode even with consent', () => {
    const decision = checkEgress(localOnlyPolicy, {
      target: 'cloud-adapter',
      meetingId: 'm-1',
      vendor: 'AssemblyAI',
    });
    expect(decision).toEqual({ allowed: false, reason: 'local-only' });
  });

  it('allows a cloud adapter call with a consent record outside local-only mode', () => {
    const decision = checkEgress(openPolicy, {
      target: 'cloud-adapter',
      meetingId: 'm-1',
      vendor: 'AssemblyAI',
    });
    expect(decision).toEqual({ allowed: true });
  });

  it('allows a user-started model download even in local-only mode (the one exception)', () => {
    const decision = checkEgress(localOnlyPolicy, {
      target: 'model-download',
      userStarted: true,
    });
    expect(decision).toEqual({ allowed: true });
  });

  it('denies a background model download in local-only mode', () => {
    const decision = checkEgress(localOnlyPolicy, { target: 'model-download' });
    expect(decision).toEqual({ allowed: false, reason: 'local-only' });
  });

  it('allows a model download outside local-only mode', () => {
    expect(checkEgress(openPolicy, { target: 'model-download' })).toEqual({ allowed: true });
  });

  it('denies telemetry without opt-in and always in local-only mode', () => {
    expect(checkEgress(openPolicy, { target: 'telemetry' })).toEqual({
      allowed: false,
      reason: 'target-denied',
    });
    const optedIn: EgressPolicy = { ...openPolicy, telemetryOptIn: true };
    expect(checkEgress(optedIn, { target: 'telemetry' })).toEqual({ allowed: true });
    expect(checkEgress({ ...localOnlyPolicy, telemetryOptIn: true }, { target: 'telemetry' })).toEqual({
      allowed: false,
      reason: 'local-only',
    });
  });

  it('denies backup without opt-in and always in local-only mode', () => {
    expect(checkEgress(openPolicy, { target: 'backup' })).toEqual({
      allowed: false,
      reason: 'target-denied',
    });
    const optedIn: EgressPolicy = { ...openPolicy, backupOptIn: true };
    expect(checkEgress(optedIn, { target: 'backup' })).toEqual({ allowed: true });
    expect(checkEgress({ ...localOnlyPolicy, backupOptIn: true }, { target: 'backup' })).toEqual({
      allowed: false,
      reason: 'local-only',
    });
  });

  it('denies update checks in local-only mode only', () => {
    expect(checkEgress(openPolicy, { target: 'update-check' })).toEqual({ allowed: true });
    expect(checkEgress(localOnlyPolicy, { target: 'update-check' })).toEqual({
      allowed: false,
      reason: 'local-only',
    });
  });

  it('refuses a cloud adapter request that omits the meeting id', () => {
    const decision = checkEgress(openPolicy, {
      target: 'cloud-adapter',
      vendor: 'AssemblyAI',
    } as EgressRequest);
    expect(decision).toEqual({ allowed: false, reason: 'consent-required' });
  });
});
