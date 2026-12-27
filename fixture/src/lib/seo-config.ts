export const SITE_ORIGIN = 'https://fjordcraft.example';
export const SITEMAP_ORIGIN = 'http://www.fjordcraft.example';
export const LEGACY_WWW_ORIGIN = 'http://www.fjordcraft.example';
export const SITEMAP_INDEX_URL = `${SITE_ORIGIN}/sitemap-index.xml`;

export const BUILD_ASSET_BLOCK = '/_next/';

export const STAGING_BLOCKED_PATHS: readonly string[] = [
  '/sv-se/guides',
];

export const PRIVATE_ROBOTS_PATHS: readonly string[] = [
  '/api/',
  '/*/account',
  '/*/preview/',
];
