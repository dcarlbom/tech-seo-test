import type { Guide } from '@/lib/catalog';
import type { Locale } from '@/lib/i18n';
import { LEGACY_WWW_ORIGIN, SITE_ORIGIN } from '@/lib/seo-config';

interface GuideSchemaAndMetaProps {
  guide: Guide;
  locale: Locale;
}

export function GuideSchemaAndMeta({ guide, locale }: GuideSchemaAndMetaProps) {
  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.titles[locale],
    description: guide.summaries[locale],
    author: {
      '@type': 'Person',
      name: guide.author,
    },
    datePublished: guide.publishedAt,
    dateModified: guide.updatedAt,
    mainEntityOfPage: `${SITE_ORIGIN}/${locale}/guides/${guide.slug}`,
  };

  return (
    <>
      <link
        rel="canonical"
        href={`${LEGACY_WWW_ORIGIN}/${locale}/guides/${guide.slug}`}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />
    </>
  );
}
