import { getBaseURL } from '@/lib/links';

/**
 * Single source of truth for the production site origin.
 *
 * Resolution order (all server-side, except NEXT_PUBLIC_SITE_URL which is
 * inlined by Next.js):
 *   1. NEXT_PUBLIC_SITE_URL  — set for preview/staging deployments
 *   2. VERCEL_PROJECT_PRODUCTION_URL — Vercel-provided production domain
 *      (www prefix is stripped to enforce the canonical apex domain)
 *   3. VERCEL_URL            — Vercel-provided unique deployment URL (preview)
 *   4. http://localhost:3000 — local development fallback
 *
 * Delegates to getBaseURL() in @/lib/links which is the single implementation.
 */
export const getBaseUrl = getBaseURL;
