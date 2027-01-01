import { parseCorsOrigins } from '@/infra/config/cors-origins';

describe('parseCorsOrigins', () => {
  it('is empty when not set', () => {
    expect(parseCorsOrigins(undefined)).toEqual([]);
    expect(parseCorsOrigins(' ')).toEqual([]);
  });

  it('accepts a comma-separated list', () => {
    expect(parseCorsOrigins('https://nexo.vercel.app, http://localhost:4173')).toEqual([
      'https://nexo.vercel.app',
      'http://localhost:4173',
    ]);
  });

  it('rejects "*", a path or a trailing slash', () => {
    expect(() => parseCorsOrigins('*')).toThrow();
    expect(() => parseCorsOrigins('https://nexo.vercel.app/')).toThrow();
    expect(() => parseCorsOrigins('https://nexo.vercel.app/app')).toThrow();
    expect(() => parseCorsOrigins('nexo.vercel.app')).toThrow();
  });
});
