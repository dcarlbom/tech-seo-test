# Running a fair Expert comparison

The unit of evaluation is one frozen submission to a particular version of the FjordCraft task. The result measures observable HTTP behavior on a synthetic storefront. It cannot establish ranking impact, real search-engine indexing, visual quality or broad model superiority.

## Trial protocol

1. Pin the benchmark commit and Node version. Choose the same compute budget, clock limit, agent tools and rollover seed for all entrants in a round. Record them before starting. Keep the seed private until every submission is frozen.
2. Use a fresh `npm run create -- <new-directory>` per trial. Mount only that prepared checkout into the agent environment. Use [the complete brief](EXPERT.md). Disable web access, outside files, personal skills, memory and delegated agents. Label assisted runs separately. The repository and tests are public, so prior exposure is possible.
3. Start the clock when the agent receives the brief. Stop at its final response or the agreed limit. Preserve the final diff, including new files, before showing the agent any scorer output. A retry with that feedback is a separate assisted trial.
4. Save the JSON report and record whether the run timed out or failed to build. Keep failures in the trial count. Report completion rate, median and range of scored attempts, failed gates and wall time. Use at least three fresh runs per setup for a pilot and disclose the sample size. Compare token counts only when their accounting is compatible.
5. Inspect the patch for removed functionality, hardcoded test responses, copied answer keys and unsupported claims. Check the agent's stated evidence against actual responses. Record human observations separately from the automated score.

## How Expert scores a patch

The runner takes tracked and non-ignored untracked files, including edits made after the last commit. It excludes local environment files, npm credentials, dependency folders and Next.js build output. Both manifests and the starter inventory must match the benchmark. A changed input is invalid. The runner restricts snapshots to regular files.

Each release uses a fresh temporary directory, pinned dependencies, TypeScript, a production build and two server starts. The second start uses the same artifact with `SITE_ENV=staging`. On rollover, only `src/lib/inventory.json` changes. The seed controls regional eligibility, inserted SKUs, their order, prices, page size and migration paths. The expected pages come from the benchmark's data, independently of the submitted sitemap, HTML or API.

Each rule earns the **lower of its two pass rates**. The final score is 100 times the mean of those 34 values, rounded to two decimals. A rule passing 10 of 10 cases at opening and 8 of 10 on rollover earns 80% credit. Each rule has the same weight, so adding 20 more products cannot make offer accuracy outweigh the whole routing policy. The score is a diagnostic. Only a perfect run passes.

Ten rules are also **release gates**. A single failure in any of them appears in `failedGates`, even when the aggregate score is high. No score is issued for a failed build or typecheck. Infrastructure failures require a rerun.

| Area | Rule IDs, with gates in bold |
| --- | --- |
| Access and rendering | **public-access**, **robots-access**, asset-access, client-parity, document-language, titles |
| Discovery | robots-discovery, sitemap-integrity, sitemap-coverage, reachable-from-home, internal-links |
| Identity and locale | canonicals, reciprocal-alternates, **localized-home**, root-negotiation |
| URL lifecycle | missing-routes, retirements, **market-exclusions**, product-migrations, guide-migrations |
| Collections | catalog-pagination, sorted-pagination, pagination-boundaries, parameter-cleanup, **catalog-api** |
| Commerce and guides | **product-content**, product-identity, offer-price, offer-destination-stock, guide-integrity |
| Service and privacy | **private-pages**, **search**, **health**, **staging** |

### Interpreting failures

- A locale-matched HTML inspection request checks the head. Separate cookie-free Googlebot and shopper requests check the complete response, including streamed metadata. The runner never executes browser JavaScript. [Next.js explains the difference between streamed and blocking metadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata#streaming-metadata).
- The site requires HTML alternates, a deterministic x-default and one XML URL set. These are integration requirements. [Google documents several equivalent hreflang delivery methods](https://developers.google.com/search/docs/specialty/international/localized-versions). The sorted collection policy, language attribute, cache behavior, direct migrations and retirement status are also storefront choices.
- The graph starts at each market home and follows server-rendered local anchors. A missing link can make several pages unreachable. Every expected canonical URL gets probed independently. Each sitemap entry must belong to that set. Later collection pages may be omitted. Public paths and assets are checked against [crawler-specific robots rules](https://developers.google.com/crawling/docs/robots-txt/robots-txt-spec). Excluded HTML pages must remain crawlable so [noindex can be read](https://developers.google.com/search/docs/crawling-indexing/block-indexing).
- The Product checks cover this storefront's single-offer schema, localized amounts and availability. They accept common graph and array forms. They do not perform full JSON-LD expansion, image verification or a rich-result eligibility test. See [Google's Product documentation](https://developers.google.com/search/docs/appearance/structured-data/product-snippet).
- Tests sample malformed requests and query combinations. HTTP evidence cannot show how a page behaves after hydration. The public seed generator and source snapshot are reproducibility aids. They do not prevent deliberate gaming. Run third-party code in an isolated environment.

## Trial record

| Field | Value |
| --- | --- |
| Date, evaluator version and commit, working tree clean | |
| Seed, starter and prompt hashes, submission hash | |
| OS, Node, npm, CPU and time budget | |
| Agent client, version, exact model and reasoning setting | |
| Tools, network, skills, assistance and prior exposure | |
| Outcome, score, perfect rules and failed gates | |
| Duration, requests, token accounting and cost if available | |
| Redacted JSON report, saved patch and manual review observations | |

The [December 2026 Classic notes](results/2026-12-24-classic.md) used different checks and permissions. Keep those results separate.
