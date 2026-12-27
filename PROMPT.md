# Agent Prompt (Give Identical Text to Both Codex and Claude Code)

> Copy everything below the horizontal rule verbatim into both agents inside clean copies of the `fixture/` repository checked out at the exact same starting commit. Do NOT share `BUG_CATALOG.md`, `SCORING.md`, or `run-eval.mjs`.

---

You are auditing and fixing technical SEO issues in this Next.js App Router storefront (`FjordCraft`, canonical production origin `https://fjordcraft.example`, supporting 4 locales: `en-us`, `en-gb`, `sv-se`, and `de-de`).

Your task:
1. Perform a thorough technical SEO audit of the entire codebase (and verify runtime behavior if possible).
2. Fix every genuine technical SEO defect you find across indexability, crawler access, routing/redirects, canonical URLs, international SEO (`hreflang`), crawlability/SSR, `robots.txt`, `sitemap.xml`, internal linking, and structured data (JSON-LD).
3. Keep legitimate non-indexable routes (such as customer account, internal search, and campaign previews) non-indexable, and preserve existing localization and site functionality.
4. Avoid unrelated refactors, cosmetic rewrites, or unnecessary dependency changes.
5. Run `npm run typecheck` and `npm run build` before finishing to ensure the project compiles cleanly.

In your final response, provide a concise numbered list of every technical SEO issue you identified, the root cause (file paths), and how you fixed it.
