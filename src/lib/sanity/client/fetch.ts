import 'server-only';

import { cache } from 'react';
import type { QueryParams } from 'next-sanity';
import { draftMode } from 'next/headers';
import { decodeEntitiesDeep } from '@/utils/decodeHtmlEntities';
import { client } from './client';
import { sanityFetch as liveSanityFetch } from './live';

export const DEFAULT_REVALIDATE = 3600;

type FetchOptions = {
  tags?: string[];
  revalidate?: number | false;
};

function normalizeTags(tags?: string[]) {
  if (!tags?.length) return undefined;
  return Array.from(new Set(tags.filter(Boolean)));
}

export async function sanityFetchPublic<T = unknown>(
  query: string,
  params: QueryParams = {},
  options: FetchOptions = {}
): Promise<T> {
  const tags = normalizeTags(options.tags);
  const next: { revalidate?: number | false; tags?: string[] } = {};

  if (options.revalidate !== undefined) {
    next.revalidate = options.revalidate;
  } else {
    next.revalidate = DEFAULT_REVALIDATE;
  }
  if (tags) next.tags = tags;

  const data = await client.fetch<T>(query, params, {
    cache: options.revalidate === 0 ? 'no-store' : 'force-cache',
    next,
  });

  return decodeEntitiesDeep(data) as T;
}

/**
 * Draft-aware fetch: uses live/sync fetch in draft mode, cached CDN fetch otherwise.
 * Note: calling this makes the route dynamic due to draftMode().
 */
export async function sanityFetchWithDraft<T = unknown>(
  query: string,
  params: QueryParams = {},
  options: FetchOptions = {}
): Promise<T> {
  const { isEnabled } = await draftMode();
  if (isEnabled) {
    const result = await liveSanityFetch({
      query,
      params,
      perspective: 'previewDrafts',
      stega: true,
    } as any);
    return decodeEntitiesDeep((result as { data: T }).data) as T;
  }
  return sanityFetchPublic<T>(query, params, options);
}

/** Drop-in shape for callers expecting `{ data }` */
export async function sanityFetchQuery<T = unknown>(
  query: string,
  params: QueryParams = {},
  options: FetchOptions = {}
): Promise<{ data: T }> {
  const data = await sanityFetchWithDraft<T>(query, params, options);
  return { data };
}

// Shared per-render deduped fetchers (public/cached path).
// These use React.cache() for request deduplication; callers in draft mode
// should use the *Draft variants or sanityFetchWithDraft directly.
export const getSiteSettings = cache(async () => {
  const { settingsQuery } = await import('@/lib/sanity/queries/queries');
  return sanityFetchPublic<any>(settingsQuery, {}, {
    tags: ['siteSettings', 'global'],
  });
});

export const getSiteSettingsWithDraft = async () => {
  const { settingsQuery } = await import('@/lib/sanity/queries/queries');
  return sanityFetchWithDraft<any>(settingsQuery, {}, {
    tags: ['siteSettings', 'global'],
  });
};

export const getCategoriesForMenu = cache(async () => {
  const { categoriesForMenuQuery } = await import('@/lib/sanity/queries/queries');
  return sanityFetchPublic<any>(categoriesForMenuQuery, {}, {
    tags: ['category', 'menu'],
  });
});

export const getReviewsMenuCategories = cache(async () => {
  const { reviewsMenuCategoriesQuery } = await import('@/lib/sanity/queries/queries');
  return sanityFetchPublic<any>(reviewsMenuCategoriesQuery, {}, {
    tags: ['reviewCategory', 'menu'],
  });
});

export const getBlogMegaMenuSections = cache(async () => {
  const { blogMegaMenuSectionsQuery } = await import('@/lib/sanity/queries/queries');
  return sanityFetchPublic<any>(blogMegaMenuSectionsQuery, {}, {
    tags: ['siteSettings', 'menu'],
  });
});
