import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('isProduction', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('returns true when VERCEL_ENV is "production"', async () => {
    process.env.VERCEL_ENV = 'production';
    const { isProduction } = await import('../isProduction');
    expect(isProduction()).toBe(true);
  });

  it('returns false when VERCEL_ENV is "preview"', async () => {
    process.env.VERCEL_ENV = 'preview';
    const { isProduction } = await import('../isProduction');
    expect(isProduction()).toBe(false);
  });

  it('returns false when VERCEL_ENV is "development"', async () => {
    process.env.VERCEL_ENV = 'development';
    const { isProduction } = await import('../isProduction');
    expect(isProduction()).toBe(false);
  });

  it('returns false when VERCEL_ENV is undefined', async () => {
    delete process.env.VERCEL_ENV;
    const { isProduction } = await import('../isProduction');
    expect(isProduction()).toBe(false);
  });
});
