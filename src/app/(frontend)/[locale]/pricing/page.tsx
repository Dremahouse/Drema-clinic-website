import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import PricingPageContent from '@/components/pages/PricingPageContent';
import { getRouteLocale } from '@/lib/routeLocale';
import { formatMetaData } from '@/lib/sanity/client/seo';
import { getSiteSettings, sanityFetchPublic } from '@/lib/sanity/client/fetch';
import { pricingPageQuery } from '@/lib/sanity/queries/queries';

type Props = { params: Promise<{ locale: string }> };

const getPricingPage = cache(async () =>
  sanityFetchPublic<any>(pricingPageQuery, {}, { tags: ['pricingPage'] })
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [locale, data] = await Promise.all([
    getRouteLocale(params),
    getPricingPage(),
  ]);
  const pageData = data as { seo?: unknown; name?: string | null } | null;
  if (!pageData?.seo) return {};
  return formatMetaData(pageData.seo as never, pageData?.name || 'Pricing', {
    locale,
    pathname: '/pricing',
  });
}

export default async function PricingPage({ params }: Props) {
  const [locale, data, settings] = await Promise.all([
    getRouteLocale(params),
    getPricingPage(),
    getSiteSettings(),
  ]);

  if (!data) notFound();

  return (
    <PricingPageContent
      page={data as never}
      locale={locale}
      globalCta={settings as never}
      socialLinks={
        ((settings as { socialLinks?: unknown[] | null } | null)?.socialLinks ||
          []) as never
      }
    />
  );
}
