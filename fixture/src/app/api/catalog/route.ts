import { NextRequest, NextResponse } from 'next/server';
import {
  getCategory,
  getProductsByCategory,
  PAGE_SIZE,
  type CategorySlug,
} from '@/lib/catalog';
import {
  convertPriceMinorUnits,
  DEFAULT_LOCALE,
  isValidLocale,
} from '@/lib/i18n';

export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const rawCategory = searchParams.get('category') || '';
  const rawLocale = searchParams.get('locale') || DEFAULT_LOCALE;
  const sort = searchParams.get('sort') || undefined;
  const rawPage = Number(searchParams.get('page') || '1');

  const category = getCategory(rawCategory);
  if (!category) {
    return NextResponse.json({ error: 'Category not found' }, { status: 404 });
  }

  const locale = isValidLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const all = getProductsByCategory(category.slug as CategorySlug, sort);
  const start = (page - 1) * PAGE_SIZE;
  const slice = all.slice(start, start + PAGE_SIZE);

  return NextResponse.json({
    page,
    totalPages: Math.max(1, Math.ceil(all.length / PAGE_SIZE)),
    items: slice.map((product) => ({
      slug: product.slug,
      name: product.name,
      shortTagline: product.shortTagline,
      priceMinorUnits: convertPriceMinorUnits(product.baseUsdCents, locale),
      inStock: product.inStock,
    })),
  });
}
