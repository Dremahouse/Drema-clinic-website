import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import ServicePageContent from '@/components/pages/ServicePageContent';
import { serverEnv } from '@/env/serverEnv';
import { withStaticLocales } from '@/lib/locale';
import { getRouteLocale } from '@/lib/routeLocale';
import { client } from '@/lib/sanity/client/client';
import { formatMetaData } from '@/lib/sanity/client/seo';
import { getSiteSettings, sanityFetchPublic } from '@/lib/sanity/client/fetch';
import { servicePageQuery } from '@/lib/sanity/queries/queries';

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

const servicePageSlugsQuery = `*[_type == "servicePage" && defined(slug.current)][0...$limit].slug.current`;

const getServicePage = cache(async (slug: string) =>
  sanityFetchPublic<any>(servicePageQuery, { slug }, {
    tags: ['servicePage', `servicePage:${slug}`],
  })
);

export async function generateStaticParams() {
  const slugs = await client.fetch<string[]>(servicePageSlugsQuery, {
    limit: serverEnv.MAX_STATIC_PARAMS,
  });
  return withStaticLocales(
    slugs
      .filter((slug): slug is string => Boolean(slug))
      .map((slug) => ({ slug }))
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [locale, pageData] = await Promise.all([
    getRouteLocale(params),
    getServicePage(slug),
  ]);
  if (!pageData?.seo) return {};
  return formatMetaData(pageData.seo as never, pageData?.name || '', {
    locale,
    pathname: `/services/${slug}`,
  });
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const [locale, pageData, settings] = await Promise.all([
    getRouteLocale(params),
    getServicePage(slug),
    getSiteSettings(),
  ]);

  if (!pageData) notFound();

  return (
    <ServicePageContent
      page={pageData as never}
      locale={locale}
      globalCta={settings as never}
      socialLinks={
        ((settings as { socialLinks?: unknown[] | null } | null)?.socialLinks ||
          []) as never
      }
    />
  );
}
