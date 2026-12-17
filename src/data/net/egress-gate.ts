export type EgressTarget =
  | 'cloud-adapter'
  | 'model-download'
  | 'backup'
  | 'telemetry'
  | 'update-check';

export type EgressPolicy = {
  localOnly: boolean;
  hasConsent: (meetingId: string, vendor: string) => boolean;
  telemetryOptIn: boolean;
  backupOptIn: boolean;
};

export type EgressRequest = {
  target: EgressTarget;
  meetingId?: string;
  vendor?: string;
  userStarted?: boolean;
};

export type EgressDecision =
  | { allowed: true }
  | { allowed: false; reason: 'local-only' | 'consent-required' | 'target-denied' };

export function checkEgress(policy: EgressPolicy, request: EgressRequest): EgressDecision {
  if (policy.localOnly && !(request.target === 'model-download' && request.userStarted === true)) {
    return { allowed: false, reason: 'local-only' };
  }
  if (request.target === 'cloud-adapter') {
    if (!request.meetingId || !request.vendor) return { allowed: false, reason: 'consent-required' };
    if (!policy.hasConsent(request.meetingId, request.vendor)) {
      return { allowed: false, reason: 'consent-required' };
    }
    return { allowed: true };
  }
  if (request.target === 'telemetry' && !policy.telemetryOptIn) {
    return { allowed: false, reason: 'target-denied' };
  }
  if (request.target === 'backup' && !policy.backupOptIn) {
    return { allowed: false, reason: 'target-denied' };
  }
  return { allowed: true };
}

export type Transport = <T>(request: EgressRequest, task: () => Promise<T>) => Promise<T>;

export class EgressDeniedError extends Error {
  readonly reason: Exclude<EgressDecision, { allowed: true }>['reason'];

  constructor(reason: 'local-only' | 'consent-required' | 'target-denied', detail?: string) {
    super(detail ?? `Egress denied by gate: ${reason}`);
    this.name = 'EgressDeniedError';
    this.reason = reason;
  }
}

export function gateTransport(policy: EgressPolicy): Transport {
  return async (request, task) => {
    const decision = checkEgress(policy, request);
    if (!decision.allowed) {
      if (decision.reason === 'consent-required') {
        throw new EgressDeniedError(
          'consent-required',
          'No consent record exists for this recording. The gate never falls back to the cloud on its own.',
        );
      }
      if (decision.reason === 'local-only') {
        throw new EgressDeniedError(
          'local-only',
          'Local-only mode is on. The gate denies this request.',
        );
      }
      throw new EgressDeniedError('target-denied', 'This kind of network use is disabled in the app.');
    }
    return task();
  };
}
