import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isValidLocale } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Internal Campaign Preview',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  return (
    <section className="panel">
      <h1>Draft Preview: {slug}</h1>
      <p>Internal merchandising preview environment. Not for public indexing.</p>
    </section>
  );
}
