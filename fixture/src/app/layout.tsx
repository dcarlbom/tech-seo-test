import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SITE_ORIGIN } from '@/lib/seo-config';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: 'FjordCraft — Modular Alpine & Backcountry Gear',
    template: '%s | FjordCraft',
  },
  description:
    'Field-tested hardshells, ultralight bivy shelters, and alpine climbing packs engineered in Scandinavia.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
