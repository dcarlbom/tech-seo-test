import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GuideSchemaAndMeta } from '@/components/GuideSchemaAndMeta';
import { SmartLink } from '@/components/SmartLink';
import { getGuideBySlug, getProductBySlug } from '@/lib/catalog';
import { isValidLocale } from '@/lib/i18n';
import { buildAbsoluteUrl, buildHreflangLanguages } from '@/lib/seo';

interface GuideDetailProps {
  params: Promise<{ locale: string; slug: string }>;
}

export async function generateMetadata({
  params,
}: GuideDetailProps): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) {
    return {};
  }

  const guide = getGuideBySlug(slug);
  if (!guide) {
    return {
      title: 'Guide Not Found',
      description: 'The requested FjordCraft field guide could not be located.',
    };
  }

  return {
    title: guide.titles[locale],
    description: guide.summaries[locale],
    robots: {
      index: true,
      follow: true,
    },
    alternates: {
      canonical: buildAbsoluteUrl(`/${locale}/guides/${guide.slug}`),
      languages: buildHreflangLanguages(locale, `/guides/${guide.slug}`),
    },
  };
}

export default async function GuideDetailPage({ params }: GuideDetailProps) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const guide = getGuideBySlug(slug);
  if (!guide) {
    return (
      <section className="panel">
        <h1>Guide not found</h1>
        <p>We could not find a field guide matching &ldquo;{slug}&rdquo;.</p>
        <SmartLink href={`/${locale}/guides`}>Browse all guides</SmartLink>
      </section>
    );
  }

  return (
    <article className="panel">
      <GuideSchemaAndMeta guide={guide} locale={locale} />
      <p>
        By {guide.author} · Updated {guide.updatedAt}
      </p>
      <h1>{guide.titles[locale]}</h1>
      <p>{guide.summaries[locale]}</p>

      {guide.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          <p>{section.body}</p>
        </section>
      ))}

      <section>
        <h2>Recommended Gear</h2>
        <ul>
          {guide.relatedProductSlugs.map((prodSlug) => {
            const product = getProductBySlug(prodSlug);
            if (!product) return null;
            return (
              <li key={prodSlug}>
                <SmartLink href={`/${locale}/products/${prodSlug}`}>
                  {product.name}
                </SmartLink>
              </li>
            );
          })}
        </ul>
      </section>
    </article>
  );
}
