'use client';

import { useRouter } from 'next/navigation';
import type { Locale } from '@/lib/i18n';
import type { CategorySlug } from '@/lib/catalog';

interface PaginationProps {
  locale: Locale;
  category: CategorySlug;
  currentPage: number;
  totalPages: number;
  sort?: string;
}

export function Pagination({
  locale,
  category,
  currentPage,
  totalPages,
  sort,
}: PaginationProps) {
  const router = useRouter();

  if (totalPages <= 1) {
    return null;
  }

  function goToPage(targetPage: number) {
    const params = new URLSearchParams();
    if (targetPage > 1) {
      params.set('page', String(targetPage));
    }
    if (sort) {
      params.set('sort', sort);
    }
    const qs = params.toString();
    router.push(`/${locale}/collections/${category}${qs ? `?${qs}` : ''}`);
  }

  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <nav aria-label="Pagination" className="pagination">
      {currentPage > 1 && (
        <button type="button" onClick={() => goToPage(currentPage - 1)}>
          Previous
        </button>
      )}
      {pages.map((pageNumber) => (
        <button
          key={pageNumber}
          type="button"
          onClick={() => goToPage(pageNumber)}
          aria-current={pageNumber === currentPage ? 'page' : undefined}
        >
          Page {pageNumber}
        </button>
      ))}
      {currentPage < totalPages && (
        <button type="button" onClick={() => goToPage(currentPage + 1)}>
          Next
        </button>
      )}
    </nav>
  );
}
