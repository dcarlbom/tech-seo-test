import Link from 'next/link';
import type { ReactNode } from 'react';
import { SITE_ORIGIN } from '@/lib/seo-config';

interface SmartLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

export function SmartLink({ href, children, className }: SmartLinkProps) {
  const isInternal = href.startsWith(SITE_ORIGIN);

  if (isInternal) {
    return (
      <Link href={href} className={className}>
        {children}
      </Link>
    );
  }

  return (
    <Link href={href} className={className} rel="nofollow noopener noreferrer">
      {children}
    </Link>
  );
}
