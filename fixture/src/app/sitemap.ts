import type { MetadataRoute } from 'next';
import { CATEGORIES, PRODUCTS } from '@/lib/catalog';
import { ROLLOUT_HREFLANG_LOCALES } from '@/lib/i18n';
import { SITEMAP_ORIGIN } from '@/lib/seo-config';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date('2026-12-01T00:00:00Z');
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of ROLLOUT_HREFLANG_LOCALES) {
    entries.push({
      url: `${SITEMAP_ORIGIN}/${locale}`,
      lastModified,
      changeFrequency: 'weekly',
      priority: 1,
    });

    for (const category of CATEGORIES) {
      entries.push({
        url: `${SITEMAP_ORIGIN}/${locale}/collections/${category.slug}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.8,
      });
    }

    for (const product of PRODUCTS) {
      entries.push({
        url: `${SITEMAP_ORIGIN}/${locale}/products/${product.slug}`,
        lastModified,
        changeFrequency: 'weekly',
        priority: 0.9,
      });
    }
  }

  entries.push(
    {
      url: `${SITEMAP_ORIGIN}/en-us/account`,
      lastModified,
      priority: 0.3,
    },
    {
      url: `${SITEMAP_ORIGIN}/en-us/search`,
      lastModified,
      priority: 0.3,
    },
    {
      url: `${SITEMAP_ORIGIN}/en-us/preview/winter-drop`,
      lastModified,
      priority: 0.2,
    },
    {
      url: `${SITEMAP_ORIGIN}/en-us/products/glacier-bivy-v1`,
      lastModified,
      priority: 0.5,
    },
    {
      url: `${SITEMAP_ORIGIN}/en-us/products/deleted-prototype`,
      lastModified,
      priority: 0.4,
    }
  );

  return entries;
}
