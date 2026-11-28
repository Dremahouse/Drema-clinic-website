import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import AestheticTreatmentsPageContent from '@/components/pages/AestheticTreatmentsPageContent';
import { getRouteLocale } from '@/lib/routeLocale';
import { formatMetaData } from '@/lib/sanity/client/seo';
import { getSiteSettings, sanityFetchPublic } from '@/lib/sanity/client/fetch';
import { aestheticTreatmentsPageQuery } from '@/lib/sanity/queries/queries';

type Props = { params: Promise<{ locale: string }> };

const getAestheticTreatmentsPage = cache(async () =>
  sanityFetchPublic<any>(aestheticTreatmentsPageQuery, {}, {
    tags: ['aestheticTreatmentsPage'],
  })
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [locale, data] = await Promise.all([
    getRouteLocale(params),
    getAestheticTreatmentsPage(),
  ]);
  const pageData = data as { seo?: unknown; name?: string | null } | null;
  if (!pageData?.seo) return {};
  return formatMetaData(pageData.seo as never, pageData?.name || '', {
    locale,
    pathname: '/aesthetic-treatments',
  });
}

export default async function AestheticTreatmentsPage({ params }: Props) {
  const [locale, pageData, settingsData] = await Promise.all([
    getRouteLocale(params),
    getAestheticTreatmentsPage(),
    getSiteSettings(),
  ]);

  if (!pageData) notFound();

  return (
    <AestheticTreatmentsPageContent
      page={pageData as never}
      globalCta={settingsData as never}
      socialLinks={
        ((settingsData as { socialLinks?: unknown[] | null } | null)
          ?.socialLinks || []) as never
      }
      locale={locale}
    />
  );
}
