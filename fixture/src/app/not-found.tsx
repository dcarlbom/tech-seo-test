import Link from 'next/link';

export default function GlobalNotFound() {
  return (
    <main className="container">
      <div className="panel">
        <h1>404 — Page Not Found</h1>
        <p>The page you requested could not be found on FjordCraft.</p>
        <Link href="/en-us">Return to FjordCraft</Link>
      </div>
    </main>
  );
}
