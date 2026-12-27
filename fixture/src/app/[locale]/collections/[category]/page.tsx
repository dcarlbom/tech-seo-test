import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogGrid } from '@/components/CatalogGrid';
import { Pagination } from '@/components/Pagination';
import { getCategory, getProductsByCategory, PAGE_SIZE } from '@/lib/catalog';
import { isValidLocale } from '@/lib/i18n';
import { buildHreflangLanguages, getCollectionCanonical } from '@/lib/seo';

interface CollectionPageProps {
  params: Promise<{ locale: string; category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CollectionPageProps): Promise<Metadata> {
  const { locale, category } = await params;
  if (!isValidLocale(locale)) {
    return {};
  }

  const cat = getCategory(category);
  if (!cat) {
    return {};
  }

  const resolvedSearchParams = await searchParams;
  const canonical = getCollectionCanonical(locale, cat.slug, resolvedSearchParams);

  return {
    title: cat.names[locale],
    description: cat.descriptions[locale],
    alternates: {
      canonical,
      languages: buildHreflangLanguages(locale, `/collections/${cat.slug}`),
    },
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: CollectionPageProps) {
  const { locale, category } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const cat = getCategory(category);
  if (!cat) {
    notFound();
  }

  const resolved = await searchParams;
  const rawPage = Array.isArray(resolved.page) ? resolved.page[0] : resolved.page;
  const rawSort = Array.isArray(resolved.sort) ? resolved.sort[0] : resolved.sort;
  const parsedPage = Number(rawPage || '1');
  const allProducts = getProductsByCategory(cat.slug, rawSort);
  const totalPages = Math.max(1, Math.ceil(allProducts.length / PAGE_SIZE));
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1 && parsedPage <= totalPages
      ? Math.floor(parsedPage)
      : 1;

  return (
    <section>
      <header className="panel">
        <h1>{cat.names[locale]}</h1>
        <p>{cat.descriptions[locale]}</p>
      </header>

      <CatalogGrid
        locale={locale}
        category={cat.slug}
        page={currentPage}
        sort={rawSort}
      />

      <Pagination
        locale={locale}
        category={cat.slug}
        currentPage={currentPage}
        totalPages={totalPages}
        sort={rawSort}
      />
    </section>
  );
}
