# FjordCraft Technical SEO Benchmark

**Can a coding agent fix a storefront’s technical SEO and keep it working when the catalog changes?**

By [@seobydan on X](https://x.com/seobydan) · [Agent brief](EXPERT.md) · [Scoring](SCORING.md) · [Report a trial](https://github.com/dcarlbom/tech-seo-test/issues/new?template=trial.md)

Give any coding agent a broken Next.js store serving the US, UK, Sweden and Germany. It gets one attempt. After the agent stops, the evaluator builds the same patch twice, replacing the inventory before the second build.

In the default challenge, Swedish outerwear grows to **six pages**. German outerwear stops at **three**. A fix that adds four language links to every page now sends shoppers and crawlers to a German page that doesn’t exist.

The evaluator checks **34 rules** across both releases, including crawl paths, indexability, redirects, canonicals, `hreflang`, structured data and whether the store still works. You supply the agent. The evaluator runs locally and needs no model API key.

## Run Expert

You’ll need Git, Node.js 24 and npm on Linux or macOS. Setup and scoring need npm registry access or a populated cache.

### 1. Create a clean starter

```sh
git clone https://github.com/dcarlbom/tech-seo-test.git
cd tech-seo-test
npm ci
npm run create -- /tmp/fjord-run
```

Choose a new directory for every attempt. The starter has installed dependencies, its own Git history and no remote. The tests and answer key stay in the benchmark clone.

### 2. Give the agent one attempt

Open **only** `/tmp/fjord-run` in a fresh session and paste [the full Expert brief](EXPERT.md). For a blind run, restrict the agent to that directory, installed tools and localhost. Disable web access, personal skills, memory and other agents. A separate folder alone cannot enforce those restrictions.

For a quick setup check, skip this step and score the untouched starter.

### 3. Score the frozen patch

Return to the benchmark clone and run one of these commands. The evaluator includes committed changes, working tree edits and new non-ignored files. It builds in temporary directories and leaves the submission alone.

```sh
npm run score -- /tmp/fjord-run
```

To save the full report instead, including every failed URL, expected result and source fingerprints, use JSON.

```sh
mkdir -p reports
node expert.mjs /tmp/fjord-run --seed summit --json > reports/run.json
```

> [!WARNING]
> Scoring executes the submitted application. Run untrusted submissions in a disposable environment without credentials or personal files.

## Read the score

The untouched starter **should fail**. With the default `summit` seed, Expert probes 68 canonical pages at opening and 87 after rollover. Its baseline ends with this summary.

```text
Score 24.2/100   Perfect rules 4/34
Failed gates (*)  public-access, robots-access, catalog-api, private-pages, search, market-exclusions
INCOMPLETE   Use --json for all failures.
```

Each rule earns its **lower pass rate across the two releases**. A fix that handles every opening URL and half of the rollover URLs gets half credit for that rule. The 34 rules carry equal weight. Ten also act as release gates, so a broken search page or an exposed preview stays visible even with a high score.

| Exit | Meaning |
| --- | --- |
| `0` | All checks passed on both releases |
| `1` | Some checks failed, or typecheck/build failed with no score |
| `2` | Invalid input, setup failure or evaluator error. No score |

This measures observable HTTP behavior on one synthetic store. It cannot predict rankings or verify the experience after JavaScript runs. Review the diff and the agent’s evidence alongside the score.

## Compare agents fairly

Choose a seed before the trial. Keep it from the agents and use it for everyone in the same round. The default seed is public. Reusing any seed reproduces the same inventory changes.

Keep versions, time budgets and tool access consistent. Run several independent attempts and include failed builds in the trial count. The [scoring guide](SCORING.md) includes the complete rule list, a comparison protocol and a run record.

## Prefer a shorter test?

All three [historical attempts](results/2026-12-24-classic.md) passed the original 30 SEO checks. **Classic** preserves that single-release exercise for quick diagnostics. Its scores are separate from Expert.

```sh
npm run create -- /tmp/fjord-classic --classic
```

Give the agent the text below the rule in [PROMPT.md](PROMPT.md). After it finishes, run the Classic evaluator from the benchmark clone.

```sh
node run-eval.mjs /tmp/fjord-classic
```

An untouched Classic starter passes 0/30 SEO checks and 5/5 guardrails. See `node run-eval.mjs --help` for options. The [Classic answer key](BUG_CATALOG.md) contains spoilers.

## License and attribution

The benchmark code, storefront, prompts and documentation are available under the [MIT License](LICENSE).

If you share results, please link to [FjordCraft](https://github.com/dcarlbom/tech-seo-test), credit [@seobydan](https://x.com/seobydan) and include the track, benchmark commit and seed so others can reproduce your run. This credit is voluntary. For research citations, see [CITATION.cff](CITATION.cff).

## Would you use this?

If you try it, tell me [on X](https://x.com/seobydan) which result surprised you and whether it changed how you’d use the agent. For a setup problem or a scoring mistake, [open a trial report](https://github.com/dcarlbom/tech-seo-test/issues/new?template=trial.md) with the seed, rule, URL and a short redacted example. Keep credentials, private transcripts and solution patches out of public reports.

Maintainers can run `npm test` for evaluator tests and `npm run smoke` to build and grade both untouched starters.
