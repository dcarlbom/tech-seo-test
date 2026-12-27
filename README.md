# Technical SEO Benchmark: Codex vs Claude Code

A public-safe, realistic Next.js App Router technical SEO test bench designed for running an apples-to-apples head-to-head comparison between coding agents (e.g., Codex `0.180.0` vs Claude Code `2.1.354`).

## Layout

- `fixture/` — Standalone git repository (**FjordCraft**, `https://fjordcraft.example`) to clone/copy for each agent. Contains **no** spoilers, **no** bug comments, and **no** acceptance tests.
- `PROMPT.md` — Exact neutral prompt to paste verbatim into both agents.
- `run-eval.mjs` — Zero-dependency Node acceptance harness that builds the Next.js app, launches `next start` on an ephemeral port, runs 30 black-box HTTP/HTML/XML/JSON-LD SEO checks + 5 guardrail checks, and reports git diff hygiene.
- `BUG_CATALOG.md` — Private answer key documenting all 12 seeded technical SEO issue categories.
- `SCORING.md` — Structured comparison scorecard (model versions, effort settings, scores, timing, token usage, qualitative notes).

## How to Run a Fair Comparison

1. **Create two isolated working copies from the exact same commit** (so neither agent sees `run-eval.mjs`, `BUG_CATALOG.md`, or the other agent's work):

   ```bash
   git clone ./fixture /tmp/seo-run-codex
   git clone ./fixture /tmp/seo-run-claude
   cp -R ./fixture/node_modules /tmp/seo-run-codex/node_modules
   cp -R ./fixture/node_modules /tmp/seo-run-claude/node_modules
   ```

   *(Or run `npm ci` inside each clone if you prefer a fresh install.)*

2. **Record exact metadata** in `SCORING.md`:
   - Starting commit SHA (`git -C ./fixture rev-parse HEAD`)
   - Exact CLI version, model name, and reasoning/thinking effort flag for each agent
   - Same sandbox permissions and time budget

3. **Give both agents the exact prompt** from `PROMPT.md`.

4. **Score each independent run** from this root directory:

   ```bash
   node run-eval.mjs /tmp/seo-run-codex
   node run-eval.mjs /tmp/seo-run-claude
   ```

   Optional flags:
   - `--base-commit <sha>` — compute changed file count against a specific commit (defaults to `HEAD`)
   - `--skip-build` — reuse existing `.next` build
   - `--url http://127.0.0.1:3000` — test an already-running server
   - `--json` — emit machine-readable JSON results

5. **Screenshot results only after running `run-eval.mjs`** on each completed run.
