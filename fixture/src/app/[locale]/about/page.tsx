import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCopy, isValidLocale } from '@/lib/i18n';

interface AboutPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: AboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    return {};
  }

  const copy = getCopy(locale);

  return {
    title: copy.aboutHeading,
    description: copy.aboutBody,
  };
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const copy = getCopy(locale);

  return (
    <article className="panel">
      <h1>{copy.aboutHeading}</h1>
      <p>{copy.aboutBody}</p>
      <p>
        Every FjordCraft shell carries a lifetime seam-tape warranty and modular
        zipper assemblies that can be serviced in the field or at our regional
        workshops.
      </p>
    </article>
  );
}
