import { parseTrustProxy } from '@/infra/config/trust-proxy';

describe('parseTrustProxy', () => {
  it('is disabled when empty or false', () => {
    expect(parseTrustProxy(undefined)).toBe(false);
    expect(parseTrustProxy('')).toBe(false);
    expect(parseTrustProxy('false')).toBe(false);
    expect(parseTrustProxy('0')).toBe(false);
  });

  it('accepts the number of proxies', () => {
    expect(parseTrustProxy('1')).toBe(1);
    expect(parseTrustProxy(' 2 ')).toBe(2);
  });

  it('accepts a list of trusted addresses', () => {
    expect(parseTrustProxy('loopback, 10.0.0.0/8')).toBe('loopback, 10.0.0.0/8');
  });

  it('rejects "true", which would trust any client', () => {
    expect(() => parseTrustProxy('true')).toThrow();
  });
});
