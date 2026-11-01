import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

function setVercelEnv(value: string | undefined): void {
  if (value === undefined) {
    delete process.env.VERCEL_ENV;
  } else {
    process.env.VERCEL_ENV = value;
  }
}

describe('formatMetaData robots behavior', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
    vi.resetModules();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  async function getRobots(noIndex: boolean | undefined): Promise<unknown> {
    const { formatMetaData } = await import('@/lib/sanity/client/seo');
    const seo = { noIndex, metaTitle: 'Test Title' };
    const result = formatMetaData(seo as never, 'Default Title');
    return result.robots;
  }

  describe('Production + normal page (no noIndex)', () => {
    beforeEach(() => {
      setVercelEnv('production');
    });

    it('emits index=true, follow=true', async () => {
      const robots = await getRobots(false);
      expect(robots).toEqual({ index: true, follow: true });
    });
  });

  describe('Production + seo.noIndex=true', () => {
    beforeEach(() => {
      setVercelEnv('production');
    });

    it('emits index=false, follow=false regardless of environment', async () => {
      const robots = await getRobots(true);
      expect(robots).toEqual({ index: false, follow: false });
    });
  });

  describe('Preview + normal page (no noIndex)', () => {
    beforeEach(() => {
      setVercelEnv('preview');
    });

    it('emits index=false, follow=false', async () => {
      const robots = await getRobots(false);
      expect(robots).toEqual({ index: false, follow: false });
    });
  });

  describe('Preview + seo.noIndex=true', () => {
    beforeEach(() => {
      setVercelEnv('preview');
    });

    it('emits index=false, follow=false', async () => {
      const robots = await getRobots(true);
      expect(robots).toEqual({ index: false, follow: false });
    });
  });

  describe('Local (VERCEL_ENV undefined) + normal page', () => {
    beforeEach(() => {
      setVercelEnv(undefined);
    });

    it('emits index=false, follow=false', async () => {
      const robots = await getRobots(false);
      expect(robots).toEqual({ index: false, follow: false });
    });
  });

  describe('Local (VERCEL_ENV undefined) + seo.noIndex=true', () => {
    beforeEach(() => {
      setVercelEnv(undefined);
    });

    it('emits index=false, follow=false', async () => {
      const robots = await getRobots(true);
      expect(robots).toEqual({ index: false, follow: false });
    });
  });
});
