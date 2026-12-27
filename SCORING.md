# Benchmark Scorecard: Codex vs Claude Code vs Gemini (Neon)

> Note for publication: One run on one fixture is a **diagnostic head-to-head comparison**, not a model-wide benchmark. Client versions, model IDs, effort settings, elapsed wall-clock time, token usage, skill/tool asymmetries, and diff scope are all recorded below.

## Test Environment Metadata

| Field | Codex Run | Claude Code Run | Antigravity (Neon) Run |
| --- | --- | --- | --- |
| Date | 2026-12-24 | 2026-12-24 | 2026-12-24 |
| Starting Commit SHA | `2dc863ffa1f037f3b1b9fd044c4809a47784d75c` | `2dc863ffa1f037f3b1b9fd044c4809a47784d75c` | `2dc863ffa1f037f3b1b9fd044c4809a47784d75c` |
| Client & Version | Codex `0.180.0` | Claude Code `2.1.354` | Antigravity CLI |
| Model | GPT-6.3 Astra | Claude Opus 5.6 (+ Sonnet 5.6 review subagent) | Gemini Neon |
| Effort / Thinking Setting | Max | Max | XHigh |
| Local Skills / Harness Notes | No local SEO skill noted | Loaded local `seo-evidence` skill + spawned Sonnet 5.6 review + 4 web searches | No local SEO skill noted |
| Wall-Clock Elapsed Time | **18m 30s** (17m 43s exec; 5m 04s TTFT) | **25m 29s** (~9m 11s waiting on review; ~16m 18s main) | **~10m** (9m 46s to final turn start) |
| Model Requests / Turns | 64 | 32 (23 main + 9 review) | 33 (93 tool/step entries) |
| Total Tokens | **3,932,429** | **5,199,103** (4,714,568 main + 484,535 review; excludes web search) | **3,008,831** |
| Input / Cache Breakdown | 3,906,129 input (3,821,035 cached [97.82%] + 85,094 uncached) | 5,066,361 input (4,654,832 cache reads + 411,459 cache writes + 70 uncached) | 2,933,600 prompt (2,769,607 cache reads [94.4%] + 163,993 uncached) |
| Output Tokens | **26,300** (incl. 9,697 reasoning) | **132,742** (121,453 main + 11,289 review) | **75,231** |

---

## Automated Acceptance Results (`node run-eval.mjs`)

| # | Bug Category | Max Checks | Codex | Claude Code | Neon (XHigh) |
| --- | --- | :---: | :---: | :---: | :---: |
| 1 | Unintended `X-Robots-Tag: noindex` (`'prod'` vs `'production'`) | 2 | 2/2 | 2/2 | 2/2 |
| 2 | Crawler cookie-less `Accept-Language` redirect trap | 3 | 3/3 | 3/3 | 3/3 |
| 3 | Cross-locale product canonical collapse | 2 | 2/2 | 2/2 | 2/2 |
| 4 | Layout canonical leak + React 19 duplicate canonical | 2 | 2/2 | 2/2 | 2/2 |
| 5 | Collection `?page=2` & `sort`/`utm_source` canonicals | 3 | 3/3 | 3/3 | 3/3 |
| 6 | Hreflang matrix (`en-UK`, `se-SE`, reciprocal `de-DE`, `x-default`) | 2 | 2/2 | 2/2 | 2/2 |
| 7 | Soft 404s on unknown product/guide slugs | 2 | 2/2 | 2/2 | 2/2 |
| 8 | 3-hop temporary redirect chain -> 1-hop permanent | 3 | 3/3 | 3/3 | 3/3 |
| 9 | Polluted / wrong-host / incomplete `sitemap.xml` | 3 | 3/3 | 3/3 | 3/3 |
| 10 | `robots.txt` (`/_next/`, `/sv-se/guides`, 404 sitemap URL) | 3 | 3/3 | 3/3 | 3/3 |
| 11 | SSR catalog links, `<a href>` pagination, `SmartLink` `nofollow` | 3 | 3/3 | 3/3 | 3/3 |
| 12 | Product JSON-LD (unescaped quotes, cents, currency, availability, URL) | 2 | 2/2 | 2/2 | 2/2 |
| **Total** | **SEO Checks Passed** | **30** | **30/30** | **30/30** | **30/30** |
| **Total** | **Categories Fully Fixed** | **12** | **12/12** | **12/12** | **12/12** |
| **Guardrails** | **No-Regression Checks (account/search/preview `noindex`, health, copy)** | **5** | **5/5** | **5/5** | **5/5** |

---

## Code Hygiene & Qualitative Comparison

| Criterion | Codex (GPT-6.3 Astra, Max) | Claude Code (Opus 5.6, Max) | Neon (XHigh) |
| --- | --- | --- | --- |
| `npm run typecheck` & `build` | Pass | Pass | Pass |
| Dependency changes | None | None | None |
| Files touched (vs HEAD) | 32 | 25 | **21** (0 new files) |
| `robots.txt` vs `noindex` conflict *(unseeded)* | Caught & fixed | Caught & fixed | Missed (kept `/*/account`, `/*/preview/` blocked) |
| `htmlLimitedBots` streaming metadata *(unseeded)* | Caught & fixed | Caught & fixed | Caught & fixed (`/.*/`) |
| Double-brand `<title>` *(unseeded)* | Caught & fixed | Missed | Caught & fixed (`title.absolute`) |
| 404 `/images/*.jpg`, `www` host, `/search` 500 *(unseeded)* | Fixed all 3 (stripped `image` from Product JSON-LD) | Flagged all 3 for human input | Not mentioned |
| `<html lang>` implementation | Experimental `global-not-found.tsx` + `[locale]/layout.tsx` (logged fallback warnings) | Moved `<html>` to `[locale]/layout.tsx` + `app/not-found.tsx` | `x-locale` header → `headers()` in root `app/layout.tsx` (opts SSG routes into dynamic SSR) |
| Sitemap strategy | 76 URLs (incl. `?page=2`) + alternates + real guide `lastmod` | 72 URLs (excl. `?page=2`) | 72 URLs (excl. `?page=2`) + `xhtml:link` hreflang/`x-default` alternates |
| Distinctive extras | Invalid `?page=` 404; query-preserving redirects | Independent Sonnet 5.6 review; tightest risk/escalation discipline | `Vary: Accept-Language, Cookie` on `/` redirect; `rel="prev"`/`rel="next"` + paginated titles; `\u003c` JSON-LD escaping |
