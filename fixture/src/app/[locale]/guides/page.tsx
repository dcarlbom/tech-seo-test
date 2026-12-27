import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SmartLink } from '@/components/SmartLink';
import { GUIDES } from '@/lib/catalog';
import { getCopy, isValidLocale } from '@/lib/i18n';
import { buildAbsoluteUrl, buildHreflangLanguages } from '@/lib/seo';

interface GuidesIndexProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: GuidesIndexProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    return {};
  }

  const copy = getCopy(locale);

  return {
    title: copy.guidesHeading,
    description:
      'In-depth alpine layering, shelter selection, and waterproof membrane maintenance guides from FjordCraft.',
    robots: {
      index: true,
      follow: true,
    },
    alternates: {
      canonical: buildAbsoluteUrl(`/${locale}/guides`),
      languages: buildHreflangLanguages(locale, '/guides'),
    },
  };
}

export default async function GuidesIndexPage({ params }: GuidesIndexProps) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const copy = getCopy(locale);

  return (
    <section>
      <div className="panel">
        <h1>{copy.guidesHeading}</h1>
        <p>
          Technical equipment notes written by FjordCraft mountain guides and
          pattern engineers.
        </p>
      </div>
      <div className="product-grid">
        {GUIDES.map((guide) => (
          <article key={guide.slug} className="product-card">
            <h2>
              <SmartLink href={`/${locale}/guides/${guide.slug}`}>
                {guide.titles[locale]}
              </SmartLink>
            </h2>
            <p>{guide.summaries[locale]}</p>
            <p>By {guide.author}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
