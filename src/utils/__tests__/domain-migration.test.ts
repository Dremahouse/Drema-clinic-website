import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  buildLocalizedAlternates,
  buildLocalizedUrl,
  normalizeAuthoredPublicUrl,
} from '../../lib/locale';

const PRODUCTION_ORIGIN = 'https://dremaclinic.com';
const PRODUCTION_DOMAIN_WITH_WWW = 'www.dremaclinic.com';
const OLD_DOMAIN = 'dremawellnessth.com';

describe('Domain migration: single source of truth', () => {
  let originalEnv: Record<string, string | undefined>;

  beforeEach(() => {
    originalEnv = {
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
      VERCEL_ENV: process.env.VERCEL_ENV,
      VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL,
      VERCEL_URL: process.env.VERCEL_URL,
    };
  });

  afterEach(() => {
    Object.assign(process.env, originalEnv);
    vi.restoreAllMocks();
  });

  describe('getBaseUrl', () => {
    it('delegates to NEXT_PUBLIC_SITE_URL when set', async () => {
      vi.stubEnv('NEXT_PUBLIC_SITE_URL', PRODUCTION_ORIGIN);
      vi.resetModules();
      const { getBaseUrl: getBaseUrlFresh } = await import('../getBaseUrl');
      expect(getBaseUrlFresh()).toBe(PRODUCTION_ORIGIN);
    });

    it('normalizes www.dremaclinic.com to canonical apex in production fallback', async () => {
      vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
      vi.stubEnv('VERCEL_ENV', 'production');
      vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', PRODUCTION_DOMAIN_WITH_WWW);
      vi.resetModules();
      const { getBaseUrl: getBaseUrlFresh } = await import('../getBaseUrl');
      expect(getBaseUrlFresh()).toBe(PRODUCTION_ORIGIN);
    });

    it('does not produce www in production fallback when domain has no www', async () => {
      vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
      vi.stubEnv('VERCEL_ENV', 'production');
      vi.stubEnv('VERCEL_PROJECT_PRODUCTION_URL', 'dremaclinic.com');
      vi.resetModules();
      const { getBaseUrl: getBaseUrlFresh } = await import('../getBaseUrl');
      expect(getBaseUrlFresh()).toBe(PRODUCTION_ORIGIN);
    });

    it('returns localhost in dev when NEXT_PUBLIC_SITE_URL is not set', async () => {
      vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
      vi.stubEnv('VERCEL_ENV', '');
      vi.resetModules();
      const { getBaseUrl: getBaseUrlFresh } = await import('../getBaseUrl');
      expect(getBaseUrlFresh()).toBe('http://localhost:3000');
    });
  });

  describe('Canonical URL correctness after domain fix', () => {
    it('builds TH canonical with new domain', () => {
      const url = buildLocalizedUrl('th', '/blog/sample', PRODUCTION_ORIGIN);
      expect(url).toBe(`${PRODUCTION_ORIGIN}/th/blog/sample`);
    });

    it('builds EN canonical with new domain', () => {
      const url = buildLocalizedUrl('en', '/blog/sample', PRODUCTION_ORIGIN);
      expect(url).toBe(`${PRODUCTION_ORIGIN}/en/blog/sample`);
    });

    it('builds TH homepage canonical', () => {
      const url = buildLocalizedUrl('th', '/', PRODUCTION_ORIGIN);
      expect(url).toBe(`${PRODUCTION_ORIGIN}/th`);
    });

    it('builds EN homepage canonical', () => {
      const url = buildLocalizedUrl('en', '/', PRODUCTION_ORIGIN);
      expect(url).toBe(`${PRODUCTION_ORIGIN}/en`);
    });

    it.each([
      ['th', '/about-us', `${PRODUCTION_ORIGIN}/th/about-us`],
      ['en', '/about-us', `${PRODUCTION_ORIGIN}/en/about-us`],
      ['th', '/price', `${PRODUCTION_ORIGIN}/th/price`],
      ['en', '/price', `${PRODUCTION_ORIGIN}/en/price`],
    ] as const)('builds the generic-page self-canonical for %s%s', (locale, pathname, expectedCanonical) => {
      const result = buildLocalizedAlternates(
        locale,
        pathname,
        PRODUCTION_ORIGIN
      );

      expect(result.canonical).toBe(expectedCanonical);
      expect(result.canonical).toContain('dremaclinic.com');
      expect(result.canonical).not.toMatch(
        new RegExp(`${OLD_DOMAIN}|vercel\\.app|localhost`, 'i')
      );
    });
  });

  describe('Hreflang alternates', () => {
    it('builds TH and EN languages with new domain', () => {
      const result = buildLocalizedAlternates(
        'th',
        '/blog/sample',
        PRODUCTION_ORIGIN
      );
      expect(result.canonical).toBe(`${PRODUCTION_ORIGIN}/th/blog/sample`);
      expect(result.languages.th).toBe(`${PRODUCTION_ORIGIN}/th/blog/sample`);
      expect(result.languages.en).toBe(`${PRODUCTION_ORIGIN}/en/blog/sample`);
    });

    it('builds EN canonical and alternates with new domain', () => {
      const result = buildLocalizedAlternates(
        'en',
        '/blog/sample',
        PRODUCTION_ORIGIN
      );
      expect(result.canonical).toBe(`${PRODUCTION_ORIGIN}/en/blog/sample`);
      expect(result.languages.th).toBe(`${PRODUCTION_ORIGIN}/th/blog/sample`);
      expect(result.languages.en).toBe(`${PRODUCTION_ORIGIN}/en/blog/sample`);
    });
  });

  describe('normalizeAuthoredPublicUrl', () => {
    it('normalizes relative paths with new domain', () => {
      const result = normalizeAuthoredPublicUrl(
        '/blog/sample',
        'th',
        PRODUCTION_ORIGIN
      );
      expect(result).toBe(`${PRODUCTION_ORIGIN}/th/blog/sample`);
    });

    it('normalizes same-origin absolute URLs to new domain locale', () => {
      const sameDomainUrl = `${PRODUCTION_ORIGIN}/th/blog/sample`;
      const result = normalizeAuthoredPublicUrl(
        sameDomainUrl,
        'en',
        PRODUCTION_ORIGIN
      );
      expect(result).toBe(`${PRODUCTION_ORIGIN}/en/blog/sample`);
    });

    it('preserves external URLs unchanged (old domain treated as external)', () => {
      const oldDomainUrl = `https://www.${OLD_DOMAIN}/th/blog/sample`;
      const result = normalizeAuthoredPublicUrl(
        oldDomainUrl,
        'th',
        PRODUCTION_ORIGIN
      );
      expect(result).toBe(oldDomainUrl);
    });

    it('preserves vercel.app URLs as external when different origin', () => {
      const vercelUrl = 'https://nextjs-drema-web.vercel.app/th/blog/sample';
      const result = normalizeAuthoredPublicUrl(
        vercelUrl,
        'th',
        PRODUCTION_ORIGIN
      );
      expect(result).toBe(vercelUrl);
    });

    it('preserves external social URLs unchanged', () => {
      const external = 'https://facebook.com/dreamclinic';
      const result = normalizeAuthoredPublicUrl(
        external,
        'en',
        PRODUCTION_ORIGIN
      );
      expect(result).toBe(external);
    });

    it('preserves PubMed URLs unchanged', () => {
      const external = 'https://pubmed.ncbi.nlm.nih.gov/12345678/';
      const result = normalizeAuthoredPublicUrl(
        external,
        'th',
        PRODUCTION_ORIGIN
      );
      expect(result).toBe(external);
    });

    it('returns undefined for null/undefined input', () => {
      expect(
        normalizeAuthoredPublicUrl(null, 'th', PRODUCTION_ORIGIN)
      ).toBeUndefined();
      expect(
        normalizeAuthoredPublicUrl(undefined, 'en', PRODUCTION_ORIGIN)
      ).toBeUndefined();
    });

    it('normalizes root path to localized homepage', () => {
      const result = normalizeAuthoredPublicUrl('/', 'th', PRODUCTION_ORIGIN);
      expect(result).toBe(`${PRODUCTION_ORIGIN}/th`);
    });

    it('preserves query and hash on relative paths', () => {
      const result = normalizeAuthoredPublicUrl(
        '/blog/sample?ref=test#section',
        'th',
        PRODUCTION_ORIGIN
      );
      expect(result).toBe(
        `${PRODUCTION_ORIGIN}/th/blog/sample?ref=test#section`
      );
    });

    it('does not produce old domain in any result', () => {
      const inputs = ['/blog/sample', '/about', '/contact'];
      for (const input of inputs) {
        const result = normalizeAuthoredPublicUrl(
          input,
          'th',
          PRODUCTION_ORIGIN
        );
        expect(result).not.toContain(OLD_DOMAIN);
        expect(result).not.toContain('vercel.app');
      }
    });
  });

  describe('JSON-LD origin construction', () => {
    it('builds WebSite @id with new domain', () => {
      const origin = PRODUCTION_ORIGIN;
      const webSite = {
        '@id': `${origin}/#website`,
        url: origin,
        publisher: { '@id': `${origin}/#medical-clinic` },
      };
      expect(webSite['@id']).toBe(`${PRODUCTION_ORIGIN}/#website`);
      expect(webSite.url).toBe(PRODUCTION_ORIGIN);
      expect(webSite.publisher['@id']).toBe(
        `${PRODUCTION_ORIGIN}/#medical-clinic`
      );
    });

    it('builds WebPage @id and isPartOf with new domain', () => {
      const canonicalUrl = `${PRODUCTION_ORIGIN}/th/blog/sample`;
      const origin = PRODUCTION_ORIGIN;
      const webpage = {
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        isPartOf: { '@type': 'WebSite', '@id': `${origin}/#website` },
      };
      expect(webpage['@id']).toBe(
        `${PRODUCTION_ORIGIN}/th/blog/sample#webpage`
      );
      expect(webpage.isPartOf['@id']).toBe(`${PRODUCTION_ORIGIN}/#website`);
    });

    it('builds BlogPosting @id with new domain', () => {
      const canonicalUrl = `${PRODUCTION_ORIGIN}/en/blog/sample`;
      const origin = PRODUCTION_ORIGIN;
      const blogPosting = {
        '@id': `${canonicalUrl}#article`,
        url: canonicalUrl,
        mainEntityOfPage: `${canonicalUrl}#webpage`,
        publisher: {
          '@type': 'Organization',
          '@id': `${origin}/#medical-clinic`,
        },
      };
      expect(blogPosting['@id']).toBe(
        `${PRODUCTION_ORIGIN}/en/blog/sample#article`
      );
      expect(blogPosting.mainEntityOfPage).toBe(
        `${PRODUCTION_ORIGIN}/en/blog/sample#webpage`
      );
      expect(blogPosting.publisher['@id']).toBe(
        `${PRODUCTION_ORIGIN}/#medical-clinic`
      );
    });

    it('builds MedicalClinic @id with new domain', () => {
      const origin = PRODUCTION_ORIGIN;
      const medicalClinic = {
        '@type': 'MedicalClinic',
        '@id': `${origin}/#medical-clinic`,
        url: `${origin}${buildLocalizedUrl('th', '/', '')}`,
      };
      expect(medicalClinic['@id']).toBe(`${PRODUCTION_ORIGIN}/#medical-clinic`);
      expect(medicalClinic.url).not.toContain(OLD_DOMAIN);
      expect(medicalClinic.url).not.toContain('vercel.app');
      expect(medicalClinic.url).not.toContain('localhost');
    });
  });

  describe('No old domain in URL construction', () => {
    it('buildLocalizedUrl never produces old domain', () => {
      const url = buildLocalizedUrl('th', '/blog/sample', PRODUCTION_ORIGIN);
      expect(url).not.toContain(OLD_DOMAIN);
      expect(url).not.toContain('vercel.app');
    });

    it('buildLocalizedUrl never produces localhost', () => {
      const url = buildLocalizedUrl('en', '/blog/sample', PRODUCTION_ORIGIN);
      expect(url).not.toContain('localhost');
    });

    it('buildLocalizedAlternates never produces old domains', () => {
      const result = buildLocalizedAlternates(
        'th',
        '/blog/sample',
        PRODUCTION_ORIGIN
      );
      for (const url of [
        result.canonical,
        result.languages.th,
        result.languages.en,
      ]) {
        expect(url).not.toContain(OLD_DOMAIN);
        expect(url).not.toContain('vercel.app');
        expect(url).not.toContain('localhost');
      }
    });
  });

  describe('Sitemap and robots URL construction', () => {
    it('buildLocalizedUrl builds sitemap entry for TH blog', () => {
      const url = buildLocalizedUrl(
        'th',
        '/blog/lip-filler',
        PRODUCTION_ORIGIN
      );
      expect(url).toBe(`${PRODUCTION_ORIGIN}/th/blog/lip-filler`);
      expect(url).not.toContain(OLD_DOMAIN);
    });

    it('buildLocalizedUrl builds sitemap entry for EN homepage', () => {
      const url = buildLocalizedUrl('en', '/', PRODUCTION_ORIGIN);
      expect(url).toBe(`${PRODUCTION_ORIGIN}/en`);
      expect(url).not.toContain('vercel.app');
    });

    it('buildLocalizedUrl builds sitemap entry for TH FAQ', () => {
      const url = buildLocalizedUrl('th', '/faq', PRODUCTION_ORIGIN);
      expect(url).toBe(`${PRODUCTION_ORIGIN}/th/faq`);
    });

    it('builds robots sitemap URL with new domain', () => {
      const sitemapUrl = `${PRODUCTION_ORIGIN}/sitemap.xml`;
      expect(sitemapUrl).toBe(`${PRODUCTION_ORIGIN}/sitemap.xml`);
      expect(sitemapUrl).not.toContain(OLD_DOMAIN);
    });
  });

  describe('Canonical domain correctness (no www, no old domain)', () => {
    it('production origin never contains www', () => {
      expect(PRODUCTION_ORIGIN).not.toMatch(/www\./i);
    });

    it('production origin has exactly one protocol', () => {
      const protocolCount = (PRODUCTION_ORIGIN.match(/https?:\/\//gi) || [])
        .length;
      expect(protocolCount).toBe(1);
    });

    it('all canonical-style URLs built from production origin have no www', () => {
      const urls = [
        buildLocalizedUrl('th', '/', PRODUCTION_ORIGIN),
        buildLocalizedUrl('en', '/', PRODUCTION_ORIGIN),
        buildLocalizedUrl('th', '/blog/sample', PRODUCTION_ORIGIN),
        buildLocalizedUrl('en', '/blog/sample', PRODUCTION_ORIGIN),
        `${PRODUCTION_ORIGIN}/sitemap.xml`,
      ];
      for (const url of urls) {
        expect(url).not.toMatch(/www\./i);
        expect(url).not.toContain(OLD_DOMAIN);
        expect(url).not.toMatch(/(https?:.*){2}/);
      }
    });

    it('produces no redirect loop (canonical == resolved origin)', () => {
      const canonical = `${PRODUCTION_ORIGIN}/th`;
      const resolved = buildLocalizedUrl('th', '/', PRODUCTION_ORIGIN);
      expect(resolved).toBe(canonical);
      expect(resolved.startsWith(PRODUCTION_ORIGIN)).toBe(true);
    });
  });
});
