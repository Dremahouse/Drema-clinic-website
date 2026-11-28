import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import AboutPageContent from '@/components/pages/AboutPageContent';
import { getRouteLocale } from '@/lib/routeLocale';
import { formatMetaData } from '@/lib/sanity/client/seo';
import { getSiteSettings, sanityFetchPublic } from '@/lib/sanity/client/fetch';
import { aboutPageQuery } from '@/lib/sanity/queries/queries';

type AboutPageQueryData = {
  seo?: unknown;
  name?: string | null;
} | null;
type Props = { params: Promise<{ locale: string }> };

const getAboutPage = cache(async () =>
  sanityFetchPublic<any>(aboutPageQuery, {}, { tags: ['aboutPage'] })
);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [locale, page] = await Promise.all([
    getRouteLocale(params),
    getAboutPage(),
  ]);

  if (!page?.seo) {
    return { title: 'About Us' };
  }

  return formatMetaData(page.seo as never, page.name || 'About Us', {
    locale,
    pathname: '/about',
  });
}

export default async function AboutPage({ params }: Props) {
  const [locale, data, settings] = await Promise.all([
    getRouteLocale(params),
    getAboutPage(),
    getSiteSettings(),
  ]);

  if (!data) {
    notFound();
  }

  return (
    <AboutPageContent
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
