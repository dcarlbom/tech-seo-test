import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isValidLocale } from '@/lib/i18n';

export const metadata: Metadata = {
  title: 'Customer Account',
  description: 'Manage your FjordCraft orders, warranty claims, and repair tickets.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AccountPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  return (
    <section className="panel">
      <h1>Customer Account</h1>
      <p>Sign in to view repair history, warranty registrations, and saved gear kits.</p>
    </section>
  );
}
