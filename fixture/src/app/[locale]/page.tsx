import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SmartLink } from '@/components/SmartLink';
import { CATEGORIES, GUIDES } from '@/lib/catalog';
import { getCopy, isValidLocale } from '@/lib/i18n';
import { buildAbsoluteUrl, buildHreflangLanguages } from '@/lib/seo';

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    return {};
  }

  const copy = getCopy(locale);

  return {
    title: `FjordCraft — ${copy.tagline}`,
    description: copy.heroBody,
    alternates: {
      canonical: buildAbsoluteUrl(`/${locale}`),
      languages: buildHreflangLanguages(locale, '/'),
    },
  };
}

export default async function LocaleHomePage({ params }: HomePageProps) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const copy = getCopy(locale);

  return (
    <>
      <section className="hero">
        <p>{copy.tagline}</p>
        <h1>{copy.heroTitle}</h1>
        <p>{copy.heroBody}</p>
      </section>

      <section>
        <h2>Collections</h2>
        <div className="product-grid">
          {CATEGORIES.map((category) => (
            <article key={category.slug} className="product-card">
              <h3>
                <SmartLink href={`/${locale}/collections/${category.slug}`}>
                  {category.names[locale]}
                </SmartLink>
              </h3>
              <p>{category.descriptions[locale]}</p>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2>{copy.guidesHeading}</h2>
        <div className="product-grid">
          {GUIDES.map((guide) => (
            <article key={guide.slug} className="product-card">
              <h3>
                <SmartLink href={`/${locale}/guides/${guide.slug}`}>
                  {guide.titles[locale]}
                </SmartLink>
              </h3>
              <p>{guide.summaries[locale]}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
