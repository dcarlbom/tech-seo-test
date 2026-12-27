import type { MetadataRoute } from 'next';
import {
  BUILD_ASSET_BLOCK,
  PRIVATE_ROBOTS_PATHS,
  SITEMAP_INDEX_URL,
  STAGING_BLOCKED_PATHS,
} from '@/lib/seo-config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          BUILD_ASSET_BLOCK,
          ...PRIVATE_ROBOTS_PATHS,
          ...STAGING_BLOCKED_PATHS,
        ],
      },
    ],
    sitemap: SITEMAP_INDEX_URL,
  };
}
