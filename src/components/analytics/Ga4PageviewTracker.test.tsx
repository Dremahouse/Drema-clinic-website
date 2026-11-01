import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Ga4PageviewTracker, { isPublicWebsiteRoute } from './Ga4PageviewTracker';

const { mockEnv, mockRouter, mockConsentState } = vi.hoisted(() => ({
  mockEnv: {
    NEXT_PUBLIC_GA_MEASUREMENT_ID: 'G-TEST123',
    NEXT_PUBLIC_GTM_ID: '',
    NEXT_PUBLIC_META_PIXEL_ID: '',
    NEXT_PUBLIC_TIKTOK_PIXEL_ID: '',
    NEXT_PUBLIC_SANITY_PROJECT_ID: '',
    NEXT_PUBLIC_SANITY_DATASET: '',
    NEXT_PUBLIC_SANITY_API_VERSION: '',
    NEXT_PUBLIC_SITE_URL: 'http://localhost:3000',
    NEXT_PUBLIC_SANITY_STUDIO_URL: '',
  },
  mockRouter: { pathname: '/th' },
  mockConsentState: {
    preferences: {
      necessary: true as const,
      functionality: false,
      analytics: true,
      advertising: false,
    },
    hasInteracted: true,
    draftPreferences: {
      necessary: true as const,
      functionality: false,
      analytics: true,
      advertising: false,
    },
    isModalOpen: false,
    acceptAll: vi.fn(),
    rejectNonEssential: vi.fn(),
    openPreferences: vi.fn(),
    closePreferences: vi.fn(),
    savePreferences: vi.fn(),
    setDraftPreference: vi.fn(),
  },
}));

vi.mock('next/navigation', () => ({
  usePathname: () => mockRouter.pathname,
}));

vi.mock('@/components/consent/ConsentProvider', () => ({
  useConsentManager: () => mockConsentState,
}));

vi.mock('@/env/clientEnv', () => ({
  clientEnv: mockEnv,
}));

describe('isPublicWebsiteRoute', () => {
  it('returns true for /th root route', () => {
    expect(isPublicWebsiteRoute('/th')).toBe(true);
  });

  it('returns true for /en root route', () => {
    expect(isPublicWebsiteRoute('/en')).toBe(true);
  });

  it('returns true for nested Thai routes', () => {
    expect(isPublicWebsiteRoute('/th/about')).toBe(true);
    expect(isPublicWebsiteRoute('/th/blog/my-post')).toBe(true);
    expect(isPublicWebsiteRoute('/th/services/botox')).toBe(true);
    expect(isPublicWebsiteRoute('/th/category/skin')).toBe(true);
  });

  it('returns true for nested English routes', () => {
    expect(isPublicWebsiteRoute('/en/about')).toBe(true);
    expect(isPublicWebsiteRoute('/en/blog/my-post')).toBe(true);
    expect(isPublicWebsiteRoute('/en/services/botox')).toBe(true);
    expect(isPublicWebsiteRoute('/en/category/skin')).toBe(true);
  });

  it('returns false for /studio and nested Studio routes', () => {
    expect(isPublicWebsiteRoute('/studio')).toBe(false);
    expect(isPublicWebsiteRoute('/studio/settings')).toBe(false);
    expect(isPublicWebsiteRoute('/studio/content/blog')).toBe(false);
  });

  it('returns false for /api routes', () => {
    expect(isPublicWebsiteRoute('/api/draft-mode/enable')).toBe(false);
  });

  it('returns false for non-locale public routes', () => {
    expect(isPublicWebsiteRoute('/')).toBe(false);
    expect(isPublicWebsiteRoute('/about')).toBe(false);
    expect(isPublicWebsiteRoute('')).toBe(false);
  });

  it('returns false for paths that merely start with locale-like chars', () => {
    expect(isPublicWebsiteRoute('/thailand')).toBe(false);
    expect(isPublicWebsiteRoute('/energy')).toBe(false);
  });
});

describe('Ga4PageviewTracker — page_view emission', () => {
  const gtagMock = vi.fn();

  beforeEach(() => {
    gtagMock.mockClear();
    mockRouter.pathname = '/th';
    mockConsentState.hasInteracted = true;
    mockConsentState.preferences = {
      necessary: true,
      functionality: false,
      analytics: true,
      advertising: false,
    };
    mockEnv.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'G-TEST123';

    Object.defineProperty(window, 'gtag', {
      value: gtagMock,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window, 'dataLayer', {
      value: [],
      configurable: true,
      writable: true,
    });
    Object.defineProperty(document, 'title', {
      value: 'Test Page',
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends page_view on initial load for /th with consent', () => {
    mockRouter.pathname = '/th';
    render(<Ga4PageviewTracker />);

    expect(gtagMock).toHaveBeenCalledTimes(1);
    expect(gtagMock).toHaveBeenCalledWith('event', 'page_view', {
      page_title: 'Test Page',
      page_location: expect.any(String),
      page_path: '/th',
    });
  });

  it('sends page_view for /en routes with consent', () => {
    mockRouter.pathname = '/en';
    render(<Ga4PageviewTracker />);

    expect(gtagMock).toHaveBeenCalledWith('event', 'page_view', {
      page_title: 'Test Page',
      page_location: expect.any(String),
      page_path: '/en',
    });
  });

  it('sends page_view for nested routes with locale prefix', () => {
    mockRouter.pathname = '/en/blog/my-article';
    render(<Ga4PageviewTracker />);

    expect(gtagMock).toHaveBeenCalledWith('event', 'page_view', {
      page_title: 'Test Page',
      page_location: expect.any(String),
      page_path: '/en/blog/my-article',
    });
  });

  it('tracks client-side navigation between Thai and English routes', () => {
    mockRouter.pathname = '/th';
    const { rerender } = render(<Ga4PageviewTracker />);
    expect(gtagMock).toHaveBeenCalledTimes(1);

    mockRouter.pathname = '/en';
    rerender(<Ga4PageviewTracker />);
    expect(gtagMock).toHaveBeenCalledTimes(2);
    expect(gtagMock).toHaveBeenLastCalledWith('event', 'page_view', {
      page_title: 'Test Page',
      page_location: expect.any(String),
      page_path: '/en',
    });

    mockRouter.pathname = '/th/blog';
    rerender(<Ga4PageviewTracker />);
    expect(gtagMock).toHaveBeenCalledTimes(3);
    expect(gtagMock).toHaveBeenLastCalledWith('event', 'page_view', {
      page_title: 'Test Page',
      page_location: expect.any(String),
      page_path: '/th/blog',
    });
  });

  it('sends page_view when consent transitions from denied to granted', () => {
    mockRouter.pathname = '/th';
    mockConsentState.hasInteracted = false;
    mockConsentState.preferences = {
      necessary: true,
      functionality: false,
      analytics: false,
      advertising: false,
    };

    const { rerender } = render(<Ga4PageviewTracker />);
    expect(gtagMock).not.toHaveBeenCalled();

    mockConsentState.hasInteracted = true;
    mockConsentState.preferences = {
      necessary: true,
      functionality: true,
      analytics: true,
      advertising: false,
    };
    rerender(<Ga4PageviewTracker />);

    expect(gtagMock).toHaveBeenCalledTimes(1);
    expect(gtagMock).toHaveBeenCalledWith('event', 'page_view', {
      page_title: 'Test Page',
      page_location: expect.any(String),
      page_path: '/th',
    });
  });

  it('does NOT send duplicate page_view for the same pathname', () => {
    mockRouter.pathname = '/th';
    const { rerender } = render(<Ga4PageviewTracker />);
    expect(gtagMock).toHaveBeenCalledTimes(1);

    mockConsentState.hasInteracted = false;
    rerender(<Ga4PageviewTracker />);
    expect(gtagMock).toHaveBeenCalledTimes(1);

    mockConsentState.hasInteracted = true;
    rerender(<Ga4PageviewTracker />);
    expect(gtagMock).toHaveBeenCalledTimes(1);
  });

  it('does NOT send page_view when analytics consent is denied', () => {
    mockRouter.pathname = '/th';
    mockConsentState.preferences = {
      necessary: true,
      functionality: true,
      analytics: false,
      advertising: true,
    };
    render(<Ga4PageviewTracker />);
    expect(gtagMock).not.toHaveBeenCalled();
  });

  it('does NOT send page_view when hasInteracted is false', () => {
    mockRouter.pathname = '/th';
    mockConsentState.hasInteracted = false;
    mockConsentState.preferences = {
      necessary: true,
      functionality: true,
      analytics: true,
      advertising: false,
    };
    render(<Ga4PageviewTracker />);
    expect(gtagMock).not.toHaveBeenCalled();
  });

  it('does NOT send page_view for /studio routes', () => {
    mockRouter.pathname = '/studio';
    render(<Ga4PageviewTracker />);
    expect(gtagMock).not.toHaveBeenCalled();
  });

  it('does NOT send page_view for /studio nested routes', () => {
    mockRouter.pathname = '/studio/settings';
    render(<Ga4PageviewTracker />);
    expect(gtagMock).not.toHaveBeenCalled();
  });

  it('does NOT send page_view for /api routes', () => {
    mockRouter.pathname = '/api/draft-mode/enable';
    render(<Ga4PageviewTracker />);
    expect(gtagMock).not.toHaveBeenCalled();
  });

  it('does NOT send page_view when gtag is not available', () => {
    mockRouter.pathname = '/th';
    const originalGtag = window.gtag;
    delete (window as { gtag?: unknown }).gtag;

    render(<Ga4PageviewTracker />);
    expect(gtagMock).not.toHaveBeenCalled();

    Object.defineProperty(window, 'gtag', {
      value: originalGtag,
      configurable: true,
      writable: true,
    });
  });

  it('does NOT send page_view when GA measurement ID is missing', () => {
    mockRouter.pathname = '/th';
    mockEnv.NEXT_PUBLIC_GA_MEASUREMENT_ID = '';

    render(<Ga4PageviewTracker />);
    expect(gtagMock).not.toHaveBeenCalled();

    mockEnv.NEXT_PUBLIC_GA_MEASUREMENT_ID = 'G-TEST123';
  });

  it('includes page_title from document.title', () => {
    mockRouter.pathname = '/th/about';
    Object.defineProperty(document, 'title', {
      value: 'About Us — Drema Clinic',
      configurable: true,
      writable: true,
    });

    render(<Ga4PageviewTracker />);
    expect(gtagMock).toHaveBeenCalledWith('event', 'page_view', {
      page_title: 'About Us — Drema Clinic',
      page_location: expect.any(String),
      page_path: '/th/about',
    });
  });
});
