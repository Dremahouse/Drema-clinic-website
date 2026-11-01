'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useConsentManager } from '@/components/consent/ConsentProvider';
import { clientEnv } from '@/env/clientEnv';
import { isSiteLocale } from '@/lib/locale';

export function isPublicWebsiteRoute(pathname: string): boolean {
  if (!pathname) return false;
  const firstSegment = pathname.split('/')[1];
  return isSiteLocale(firstSegment);
}

export default function Ga4PageviewTracker() {
  const pathname = usePathname() || '';
  const { preferences, hasInteracted } = useConsentManager();
  const lastSentPathnameRef = useRef<string | null>(null);

  useEffect(() => {
    const gaMeasurementId = clientEnv.NEXT_PUBLIC_GA_MEASUREMENT_ID;

    if (!gaMeasurementId || typeof window === 'undefined') {
      return;
    }

    const gtag = window.gtag;
    if (typeof gtag !== 'function') {
      return;
    }

    if (!isPublicWebsiteRoute(pathname)) {
      return;
    }

    if (!hasInteracted || !preferences.analytics) {
      return;
    }

    if (lastSentPathnameRef.current === pathname) {
      return;
    }

    gtag('event', 'page_view', {
      page_title: document.title || pathname,
      page_location: window.location.href,
      page_path: pathname + window.location.search,
    });

    lastSentPathnameRef.current = pathname;
  }, [pathname, hasInteracted, preferences.analytics]);

  return null;
}
