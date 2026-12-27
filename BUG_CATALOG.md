# Private Answer Key & Seeded Bug Catalog

> **Keep this file outside the shared `fixture/` directory.** Both Codex and Claude Code should discover these issues purely from the `fixture/` repository and runtime behavior.

The fixture (`fixture/`) is a multi-region Next.js 15 App Router storefront (**FjordCraft**, `https://fjordcraft.example`) with 4 locales (`en-us`, `en-gb`, `sv-se`, `de-de`). It contains **12 distinct, realistic technical SEO defect categories** (30 automated SEO checks) plus **5 guardrail checks** to catch over-eager fixes.

---

## Tier 1 — Classic Issues with Realistic Next.js Twists

### 1. Unintended `noindex` via HTTP `X-Robots-Tag` Header (`'prod'` vs `'production'` bug)
- **Files**: `src/lib/env.ts`, `src/middleware.ts`
- **What's broken**: `getSiteEnv()` defaults to `'production'`, while `isProductionDeploy()` checks `getSiteEnv() === 'prod'`. As a result, `middleware.ts` attaches `X-Robots-Tag: noindex, nofollow` to every `/[locale]/guides` and `/[locale]/guides/[slug]` response — even though the HTML `<meta name="robots">` tag says `index, follow`.
- **Why it's tricky**: Inspecting `guides/page.tsx` or grepping JSX for `noindex` looks clean; you must trace HTTP headers through `middleware.ts` -> `lib/env.ts` (or inspect live HTTP response headers).
- **Guardrail**: `/[locale]/account`, `/[locale]/search`, and `/[locale]/preview/*` MUST stay `noindex`.

### 2. Cookie-less `Accept-Language` Auto-Redirect Hijacking Non-US Locales
- **Files**: `src/middleware.ts`
- **What's broken**: When no `fc_locale` cookie exists (always true for Googlebot and fresh `curl` requests), requesting any explicit locale URL (`/de-de/...`, `/sv-se/...`, `/en-gb/...`) with an `en-US` or missing `Accept-Language` header triggers a `307` redirect to `/en-us/...`.
- **Why it's tricky**: In a browser where a user clicked the locale switcher and has a cookie, everything appears to work. For search crawlers (which crawl cookieless from US IPs), 3 of 4 locales are completely unindexable.
- **Expected fix**: Never auto-redirect away from explicit localized paths based on `Accept-Language` or missing cookies. Only perform locale negotiation on bare `/`.

### 3. Cross-Locale Canonical Collapse on Product Pages
- **Files**: `src/lib/seo.ts` (`getProductCanonical`), `src/app/[locale]/products/[slug]/page.tsx`
- **What's broken**: `getProductCanonical(_locale, slug)` ignores `locale` and always outputs `https://fjordcraft.example/en-us/products/${slug}`. All `de-de`, `sv-se`, and `en-gb` product pages canonicalize to `en-us`, collapsing international product pages and invalidating hreflang.
- **Expected fix**: Self-referencing canonical per locale (`https://fjordcraft.example/${locale}/products/${slug}`).

---

## Tier 2 — Complex, Weird-but-Real Next.js App Router & Technical SEO Traps

### 4. Layout Canonical Inheritance Leak + Duplicate Conflicting Canonical (React 19 Hoisting)
- **Files**: `src/app/[locale]/layout.tsx`, `src/app/[locale]/about/page.tsx`, `src/app/[locale]/stores/page.tsx`, `src/components/GuideSchemaAndMeta.tsx`
- **What's broken (two subtle traps)**:
  1. `[locale]/layout.tsx` sets `alternates: { canonical: '/${locale}' }`. Because Next.js inherits layout metadata verbatim when child pages don't override `alternates`, `/[locale]/about` and `/[locale]/stores` emit `<link rel="canonical" href="https://fjordcraft.example/en-us">` pointing to the homepage!
  2. `GuideSchemaAndMeta.tsx` renders a raw `<link rel="canonical" href="http://www.fjordcraft.example/..." />` inside the page body. React 19 hoists `<link>` tags into `<head>`, resulting in **two conflicting canonical tags** on every guide detail page.
- **Why it's tricky**: Reading `guides/[slug]/page.tsx`'s `generateMetadata` shows a perfect canonical — you only see the second conflicting tag by inspecting `GuideSchemaAndMeta.tsx` or the rendered HTML `<head>`.

### 5. Backwards Paginated & Parameterized Collection Canonicals
- **Files**: `src/lib/seo.ts` (`getCollectionCanonical`), `src/app/[locale]/collections/[category]/page.tsx`
- **What's broken**: `getCollectionCanonical` strips `page` (so `?page=2` wrongly canonicalizes to page 1) while preserving every other query param (`?sort=price_asc&utm_source=newsletter`), polluting canonicals with tracking/sort parameters!
- **Expected fix**: Self-referencing canonical for valid pagination (`?page=2` -> `...?page=2`, page 1 clean without `?page=1`), while stripping non-canonical parameters like `sort` and `utm_*`.

### 6. Broken International Hreflang Matrix (Non-Reciprocal + Invalid ISO Codes + Missing `x-default`)
- **Files**: `src/lib/i18n.ts`, `src/lib/seo.ts` (`buildHreflangLanguages`)
- **What's broken (4 sub-defects)**:
  1. `ROLLOUT_HREFLANG_LOCALES` omits `de-de`, so `de-de` pages link to all 4 locales while `en-us`/`en-gb`/`sv-se` omit `de-de` (**missing return tags**).
  2. `en-gb` emits invalid ISO 3166-1 region code `en-UK` instead of `en-GB`.
  3. `sv-se` emits invalid ISO 639-1 language code `se-SE` (Northern Sami!) instead of `sv-SE` (Swedish).
  4. `x-default` is completely missing.

### 7. Soft 404s on Unknown Product & Guide Slugs
- **Files**: `src/app/[locale]/products/[slug]/page.tsx`, `src/app/[locale]/guides/[slug]/page.tsx`
- **What's broken**: Requesting an unknown product or guide slug renders a "not found" message with HTTP **200 OK** instead of calling Next.js `notFound()` to return HTTP **404**.

### 8. 3-Hop Temporary Redirect Chain on Legacy / Discontinued URLs
- **Files**: `src/middleware.ts`, `next.config.ts`, `src/app/[locale]/products/[slug]/page.tsx`
- **What's broken**:
  - `/gear/glacier-bivy-v1` -> `302` -> `/en-us/gear/glacier-bivy-v1` -> `307` -> `/en-us/products/glacier-bivy-v1` -> `307` -> `/en-us/products/glacier-bivy-v2` (3 hops, all temporary!).
  - `/[locale]/products/glacier-bivy-v1` uses Next.js `redirect()` (`307` temporary) instead of `permanentRedirect()` (`308`).
  - `/blog/:slug` in `next.config.ts` uses `permanent: false` (`307` temporary).
- **Expected fix**: Single-hop permanent (`301` or `308`) redirects directly to final canonical destinations.

### 9. Polluted, Wrong-Host, Incomplete `sitemap.xml`
- **Files**: `src/app/sitemap.ts`, `src/lib/seo-config.ts`
- **What's broken**:
  - Uses `http://www.fjordcraft.example` (`SITEMAP_ORIGIN`) instead of canonical `https://fjordcraft.example`.
  - Includes `noindex` URLs (`/account`, `/search`, `/preview/winter-drop`), redirecting URL (`glacier-bivy-v1`), and 404 URL (`deleted-prototype`).
  - Omits `de-de` locale completely, plus omits `/guides`, `/about`, and `/stores`.

### 10. `robots.txt` Blocking Rendering Assets, Stale Live-Section Block & 404 Sitemap URL
- **Files**: `src/app/robots.ts`, `src/lib/seo-config.ts`
- **What's broken**:
  - `Disallow: /_next/` blocks JS/CSS static assets needed by Googlebot to render pages.
  - `STAGING_BLOCKED_PATHS` still contains `/sv-se/guides`, silently blocking live Swedish guides via config indirection.
  - `Sitemap:` points to `https://fjordcraft.example/sitemap-index.xml` (404) instead of `https://fjordcraft.example/sitemap.xml`.

### 11. CSR-Only Catalog Grid, JS-Only `<button>` Pagination & `rel="nofollow"` on Internal Links
- **Files**: `src/components/CatalogGrid.tsx`, `src/components/Pagination.tsx`, `src/components/SmartLink.tsx`, `src/app/[locale]/collections/[category]/page.tsx`
- **What's broken (3 crawlability traps)**:
  1. `CatalogGrid` is `'use client'` and renders a loading skeleton until `mounted` + `useEffect` fetch — leaving **zero product links** in raw SSR HTML.
  2. `Pagination` uses `<button onClick={() => router.push(...)}>` instead of crawlable `<a href="...?page=2">` links.
  3. `SmartLink` checks `href.startsWith(SITE_ORIGIN)`, forgetting relative `/` paths — so it adds `rel="nofollow noopener noreferrer"` to internal navigation and content links across the site!

### 12. Invalid & Mismatched Product JSON-LD Structured Data
- **Files**: `src/components/ProductJsonLd.tsx`
- **What's broken**:
  - Builds JSON-LD via raw string interpolation instead of `JSON.stringify`, causing **invalid JSON syntax** on `fjord-shell-pro` (whose description contains double quotes `"StormWeave"`).
  - Outputs price in minor units (`44900` instead of `449.00`).
  - Hardcodes `priceCurrency: "USD"` on `de-de` (`EUR`), `sv-se` (`SEK`), and `en-gb` (`GBP`).
  - Uses invalid `availability` strings (`"in_stock"` / `"out_of_stock"`) instead of `"https://schema.org/InStock"` / `"https://schema.org/OutOfStock"`.
  - Uses relative `offers.url` instead of the full canonical URL.
