'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatMoney, type Locale } from '@/lib/i18n';
import type { CategorySlug } from '@/lib/catalog';

interface CatalogItem {
  slug: string;
  name: string;
  shortTagline: string;
  priceMinorUnits: number;
  inStock: boolean;
}

interface CatalogGridProps {
  locale: Locale;
  category: CategorySlug;
  page: number;
  sort?: string;
}

export function CatalogGrid({ locale, category, page, sort }: CatalogGridProps) {
  const [mounted, setMounted] = useState(false);
  const [items, setItems] = useState<CatalogItem[]>([]);

  useEffect(() => {
    setMounted(true);
    const params = new URLSearchParams({
      locale,
      category,
      page: String(page),
    });
    if (sort) {
      params.set('sort', sort);
    }

    let cancelled = false;
    fetch(`/api/catalog?${params.toString()}`)
      .then((res) => res.json())
      .then((data: { items: CatalogItem[] }) => {
        if (!cancelled) {
          setItems(data.items || []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setItems([]);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [locale, category, page, sort]);

  if (!mounted) {
    return (
      <div className="catalog-skeleton" aria-busy="true">
        <p>Loading alpine catalog...</p>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {items.map((item) => (
        <article key={item.slug} className="product-card">
          <h2>
            <Link href={`/${locale}/products/${item.slug}`}>{item.name}</Link>
          </h2>
          <p>{item.shortTagline}</p>
          <p className="price">{formatMoney(item.priceMinorUnits, locale)}</p>
          <Link href={`/${locale}/products/${item.slug}`} className="card-cta">
            View details
          </Link>
        </article>
      ))}
    </div>
  );
}
