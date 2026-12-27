import Link from 'next/link';

export default function LocaleNotFound() {
  return (
    <section className="panel">
      <h1>404 — Page Not Found</h1>
      <p>The requested storefront resource does not exist.</p>
      <Link href="/en-us">Back to storefront</Link>
    </section>
  );
}
