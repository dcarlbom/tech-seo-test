# FjordCraft Storefront

Multi-region Next.js App Router storefront for FjordCraft technical alpine and backcountry gear (`https://fjordcraft.example`).

## Regions

- `en-us` — United States (USD)
- `en-gb` — United Kingdom (GBP)
- `sv-se` — Sweden (SEK)
- `de-de` — Germany (EUR)

## Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run typecheck
npm run build
npm run start
```

## Architecture

- `src/middleware.ts` — locale routing, legacy URL handling, editorial preview headers
- `src/lib/` — catalog data, i18n helpers, environment helpers, metadata utilities
- `src/app/[locale]/` — localized storefront routes (collections, products, guides, company pages, account/search/preview)
- `src/app/robots.ts` & `src/app/sitemap.ts` — crawler configuration and XML sitemap
