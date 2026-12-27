import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCopy, isValidLocale } from '@/lib/i18n';

interface StoresPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({
  params,
}: StoresPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    return {};
  }

  const copy = getCopy(locale);

  return {
    title: copy.storesHeading,
    description: copy.storesBody,
  };
}

const SHOWROOMS = [
  { city: 'Seattle', address: '412 Ballard Way NW, Seattle, WA', region: 'US' },
  { city: 'London', address: '18 Redchurch St, Shoreditch, London', region: 'UK' },
  { city: 'Gothenburg', address: 'Magasinsgatan 14, Göteborg', region: 'SE' },
  { city: 'Munich', address: 'Lindwurmstraße 88, München', region: 'DE' },
];

export default async function StoresPage({ params }: StoresPageProps) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  const copy = getCopy(locale);

  return (
    <article className="panel">
      <h1>{copy.storesHeading}</h1>
      <p>{copy.storesBody}</p>
      <ul>
        {SHOWROOMS.map((store) => (
          <li key={store.city}>
            <strong>{store.city}</strong> ({store.region}) — {store.address}
          </li>
        ))}
      </ul>
    </article>
  );
}
