import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { PRODUCTS } from '@/lib/catalog';
import { isValidLocale } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Search Catalog',
  description: 'Search FjordCraft alpine shells, shelters, and packs.',
  robots: {
    index: false,
    follow: true,
  },
};

interface SearchPageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ q?: string }>;
}

export default async function SearchPage({
  params,
  searchParams,
}: SearchPageProps) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const { q = '' } = await searchParams;
  const trimmed = q.trim().toLowerCase();
  const matches = trimmed
    ? PRODUCTS.filter(
        (p) =>
          p.name.toLowerCase().includes(trimmed) ||
          p.description.toLowerCase().includes(trimmed)
      )
    : [];

  return (
    <section className="panel">
      <h1>Search Catalog</h1>
      <form method="get">
        <input
          type="search"
          name="q"
          defaultValue={q}
          placeholder="Search hardshells, bivy, pack..."
        />
        <button type="submit">Search</button>
      </form>
      {trimmed && (
        <ul>
          {matches.map((item) => (
            <li key={item.slug}>
              <Link href={`/${locale}/products/${item.slug}`}>{item.name}</Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
