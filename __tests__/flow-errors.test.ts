import { FlowError, mapNetworkError, mapVendorError, vendorErrorClass } from '@/data/flows/errors';

describe('vendor error mapping', () => {
  it('maps auth failures to the auth class', () => {
    expect(vendorErrorClass(401)).toBe('auth');
    expect(vendorErrorClass(403, 'Invalid API key')).toBe('auth');
  });

  it('maps payment-required to plan-state', () => {
    expect(vendorErrorClass(402)).toBe('plan-state');
  });

  it('maps 429 to rate-limit', () => {
    expect(vendorErrorClass(429)).toBe('rate-limit');
  });

  it('maps 403 quota messages to quota', () => {
    expect(vendorErrorClass(403, 'You have exceeded your monthly quota')).toBe('quota');
  });

  it('maps 403 region messages to region-denied', () => {
    expect(vendorErrorClass(403, 'Service is not available in your region')).toBe('region-denied');
  });

  it('maps concurrency messages to limit-exceeded', () => {
    expect(vendorErrorClass(429, 'Too many concurrent streams')).toBe('limit-exceeded');
  });

  it('maps unsupported messages to unsupported-capability', () => {
    expect(vendorErrorClass(400, 'Unsupported file format')).toBe('unsupported-capability');
    expect(vendorErrorClass(422, 'Invalid audio')).toBe('unsupported-capability');
  });

  it('maps retired-model messages to model-retired', () => {
    expect(vendorErrorClass(400, 'This model has been deprecated and is no longer available')).toBe('model-retired');
    expect(vendorErrorClass(404, 'The requested model was retired')).toBe('model-retired');
  });

  it('maps server and timeout statuses to transient', () => {
    expect(vendorErrorClass(500)).toBe('transient');
    expect(vendorErrorClass(503)).toBe('transient');
    expect(vendorErrorClass(408)).toBe('transient');
    expect(vendorErrorClass(418, 'something unexpected')).toBe('transient');
  });

  it('produces a FlowError with recovery text for every class', () => {
    for (const status of [401, 402, 403, 400, 429, 500]) {
      const error = mapVendorError(status, 'vendor said no');
      expect(error).toBeInstanceOf(FlowError);
      expect(error.recoveryTitle.length).toBeGreaterThan(0);
      expect(error.recoveryText.length).toBeGreaterThan(0);
      expect(typeof error.retryable).toBe('boolean');
      expect(error.message).toContain('vendor said no');
    }
  });

  it('marks only transient classes retryable', () => {
    expect(mapVendorError(500).retryable).toBe(true);
    expect(mapVendorError(429).retryable).toBe(true);
    expect(mapVendorError(401).retryable).toBe(false);
    expect(mapVendorError(402).retryable).toBe(false);
  });

  it('wraps network failures as transient', () => {
    const error = mapNetworkError(new Error('Network request failed'));
    expect(error.errorClass).toBe('transient');
    expect(error.retryable).toBe(true);
  });
});
