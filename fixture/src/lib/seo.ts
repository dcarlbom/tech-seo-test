import {
  DEFAULT_LOCALE,
  LOCALE_CONFIG,
  ROLLOUT_HREFLANG_LOCALES,
  type Locale,
} from './i18n';
import { SITE_ORIGIN } from './seo-config';

export function buildAbsoluteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_ORIGIN}${normalized}`;
}

export function buildHreflangLanguages(
  currentLocale: Locale,
  pathWithoutLocale: string
): Record<string, string> {
  const cleanSuffix = pathWithoutLocale === '/' ? '' : pathWithoutLocale;
  const targetLocales = new Set<Locale>(ROLLOUT_HREFLANG_LOCALES);
  targetLocales.add(currentLocale);

  const languages: Record<string, string> = {};
  for (const locale of targetLocales) {
    const { hreflang } = LOCALE_CONFIG[locale];
    languages[hreflang] = buildAbsoluteUrl(`/${locale}${cleanSuffix}`);
  }

  return languages;
}

export function getProductCanonical(_locale: Locale, slug: string): string {
  return buildAbsoluteUrl(`/${DEFAULT_LOCALE}/products/${slug}`);
}

export function getCollectionCanonical(
  locale: Locale,
  category: string,
  searchParams: Record<string, string | string[] | undefined>
): string {
  const basePath = `/${locale}/collections/${category}`;
  const query = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (key === 'page' || value === undefined) {
      continue;
    }
    const first = Array.isArray(value) ? value[0] : value;
    if (first) {
      query.set(key, first);
    }
  }

  const qs = query.toString();
  return buildAbsoluteUrl(qs ? `${basePath}?${qs}` : basePath);
}
