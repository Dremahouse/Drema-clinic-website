import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';

function getSecret(request: Request) {
  const url = new URL(request.url);
  const header =
    request.headers.get('x-sanity-webhook-secret') ||
    request.headers.get('x-revalidate-secret');
  const query = url.searchParams.get('secret');
  return header || query || '';
}

function tagsForType(type?: string): string[] {
  switch (type) {
    case 'settings':
      return ['siteSettings', 'global', 'menu'];
    case 'homePage':
      return ['homePage'];
    case 'aboutPage':
      return ['aboutPage'];
    case 'pricingPage':
      return ['pricingPage'];
    case 'promotionsPage':
      return ['promotionsPage'];
    case 'promotionItem':
      return ['promotionsPage', 'promotionItem'];
    case 'blogPage':
      return ['blogPage'];
    case 'post':
      return ['post', 'blogPage', 'category'];
    case 'category':
      return ['category', 'menu', 'blogPage'];
    case 'review':
      return ['review', 'reviewCategory', 'reviewsPage'];
    case 'reviewCategory':
      return ['reviewCategory', 'review', 'reviewsPage', 'menu'];
    case 'reviewsPage':
      return ['reviewsPage'];
    case 'servicePage':
      return ['servicePage', 'aestheticTreatmentsPage'];
    case 'aestheticTreatmentsPage':
      return ['aestheticTreatmentsPage'];
    case 'person':
      return ['person'];
    case 'page':
      return ['page'];
    default:
      return ['global'];
  }
}

export async function POST(request: Request) {
  const configured = process.env.SANITY_REVALIDATE_SECRET;
  if (!configured) {
    return NextResponse.json(
      { ok: false, error: 'SANITY_REVALIDATE_SECRET is not configured' },
      { status: 500 }
    );
  }

  const provided = getSecret(request);
  if (!provided || provided !== configured) {
    return NextResponse.json({ ok: false, error: 'Invalid secret' }, { status: 401 });
  }

  let body: any = null;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const type = body?._type || body?.type;
  const slug = body?.slug?.current || body?.slug;
  const tags = new Set(tagsForType(typeof type === 'string' ? type : undefined));
  if (typeof slug === 'string' && typeof type === 'string') {
    tags.add(`${type}:${slug}`);
  }

  for (const tag of tags) {
    revalidateTag(tag);
  }

  return NextResponse.json({ ok: true, revalidated: Array.from(tags), now: Date.now() });
}
