#!/usr/bin/env node
/**
 * FjordCraft Technical SEO Benchmark Evaluator
 *
 * Runs black-box acceptance tests against a built Next.js production server.
 * Zero external dependencies (Node 20+ required).
 *
 * Usage:
 *   node run-eval.mjs [repoPath] [--url http://127.0.0.1:4123] [--base-commit <sha>] [--skip-build] [--json]
 */

import { spawn, execFileSync } from 'node:child_process';
import net from 'node:net';
import path from 'node:path';
import process from 'node:process';

const SITE_ORIGIN = 'https://fjordcraft.example';

function parseArgs(argv) {
  const opts = {
    repoPath: path.resolve(process.cwd(), 'fixture'),
    explicitRepo: false,
    url: null,
    baseCommit: null,
    skipBuild: false,
    json: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help') {
      console.log('Usage: node run-eval.mjs [repoPath] [--url URL] [--base-commit SHA] [--skip-build] [--json]');
      process.exit(0);
    }
    if (['--url', '--base-commit'].includes(arg) && (!argv[i + 1] || argv[i + 1].startsWith('-'))) {
      throw Error('Missing value for ' + arg);
    }
    if (arg === '--url') {
      opts.url = argv[++i];
    } else if (arg === '--base-commit') {
      opts.baseCommit = argv[++i];
    } else if (arg === '--skip-build') {
      opts.skipBuild = true;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (!arg.startsWith('-') && !opts.explicitRepo) {
      opts.explicitRepo = true;
      opts.repoPath = path.resolve(process.cwd(), arg);
    } else {
      throw Error('Unexpected argument ' + arg);
    }
  }
  return opts;
}

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      server.close(() => resolve(addr.port));
    });
    server.on('error', reject);
  });
}

const production = { ...process.env, NODE_ENV: 'production', SITE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' };

async function waitForHealth(baseUrl, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${baseUrl}/api/health`, { signal: AbortSignal.timeout(3000), redirect: 'manual' });
      if (res.ok) return;
    } catch {
      // Server still starting
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Server did not become healthy at ${baseUrl}/api/health within ${timeoutMs}ms`);
}

function parseAttributes(tag) {
  const attrs = {};
  const re = /([a-zA-Z0-9:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match;
  let first = true;
  while ((match = re.exec(tag)) !== null) {
    if (first) {
      first = false;
      continue;
    }
    const key = match[1].toLowerCase();
    const rawVal = match[2] ?? match[3] ?? match[4] ?? '';
    const val = rawVal
      .replace(/&amp;/g, '&')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    attrs[key] = val;
  }
  return attrs;
}

function extractLinks(html) {
  const results = [];
  const re = /<link\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    results.push(parseAttributes(m[0]));
  }
  return results;
}

function extractMetaTags(html) {
  const results = [];
  const re = /<meta\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    results.push(parseAttributes(m[0]));
  }
  return results;
}

function extractAnchors(html) {
  const results = [];
  const re = /<a\b[^>]*>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    results.push(parseAttributes(m[0]));
  }
  return results;
}

function extractJsonLdScripts(html) {
  const results = [];
  const re = /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    results.push(m[1].trim());
  }
  return results;
}

function getCanonicals(html) {
  return extractLinks(html)
    .filter((l) => (l.rel || '').toLowerCase().split(/\s+/).includes('canonical'))
    .map((l) => l.href || '');
}

function getHreflangs(html) {
  return extractLinks(html)
    .filter(
      (l) =>
        (l.rel || '').toLowerCase().split(/\s+/).includes('alternate') &&
        Boolean(l.hreflang)
    )
    .map((l) => ({
      hreflang: l.hreflang,
      hreflangLower: l.hreflang.toLowerCase(),
      href: l.href || '',
    }));
}

function hasNoindex(res, html) {
  const xRobots = (res.headers.get('x-robots-tag') || '').toLowerCase();
  if (xRobots.includes('noindex')) return true;
  const metas = extractMetaTags(html);
  for (const m of metas) {
    const name = (m.name || '').toLowerCase();
    if (name === 'robots' || name === 'googlebot') {
      if ((m.content || '').toLowerCase().includes('noindex')) {
        return true;
      }
    }
  }
  return false;
}

function normalizeUrl(href, baseOrigin = SITE_ORIGIN) {
  try {
    return new URL(href, baseOrigin).toString().replace(/\/$/, '');
  } catch {
    return href;
  }
}

async function req(baseUrl, targetPath, headers = {}) {
  const res = await fetch(`${baseUrl}${targetPath}`, {
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
    headers,
  });
  const text = await res.text();
  return { res, text };
}

function getGitDiffSummary(repoPath, baseCommit) {
  const git = (...args) => execFileSync('git', args, {
    cwd: repoPath, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
  }).trimEnd();
  try {
    let ref = baseCommit;
    if (!ref) {
      try { ref = git('rev-parse', '--verify', 'refs/tags/fjordcraft-start^{commit}'); }
      catch { ref = 'HEAD'; }
    }
    const sha = git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}');
    const tracked = git('diff', '--relative', '--name-only', '-z', sha, '--', '.');
    const untracked = git('ls-files', '--others', '--exclude-standard', '-z', '--', '.');
    return {
      ref,
      changedFiles: [...new Set((tracked + untracked).split('\0').filter(Boolean))],
      diffStat: git('diff', '--relative', '--stat', sha, '--', '.'),
    };
  } catch {
    if (baseCommit) throw Error('Cannot resolve base commit');
    return null;
  }
}

async function runSuite(baseUrl) {
  const results = [];

  async function check(category, id, title, fn, isGuardrail = false) {
    try {
      const detail = await fn();
      results.push({ category, id, title, passed: true, detail: detail || 'ok', isGuardrail });
    } catch (err) {
      results.push({
        category,
        id,
        title,
        passed: false,
        detail: err instanceof Error ? err.message : String(err),
        isGuardrail,
      });
    }
  }

  function assert(cond, msg) {
    if (!cond) throw new Error(msg);
  }

  // ---------------------------------------------------------------------------
  // 1. Unintended X-Robots-Tag noindex on Guides
  // ---------------------------------------------------------------------------
  await check('1. Indexability (X-Robots-Tag)', 'guides-index-indexable', 'Guides index is indexable (no X-Robots-Tag noindex)', async () => {
    const { res, text } = await req(baseUrl, '/en-us/guides');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const xRobots = res.headers.get('x-robots-tag') || '';
    assert(!xRobots.toLowerCase().includes('noindex'), `Found X-Robots-Tag: ${xRobots}`);
    assert(!xRobots.toLowerCase().includes('nofollow'), `Found X-Robots-Tag: ${xRobots}`);
    assert(!hasNoindex(res, text), 'Page still emits noindex');
  });

  await check('1. Indexability (X-Robots-Tag)', 'guides-detail-indexable', 'Guide detail pages are indexable in EN & DE', async () => {
    for (const p of ['/en-us/guides/layering-for-wet-cold', '/de-de/guides/layering-for-wet-cold']) {
      const { res, text } = await req(baseUrl, p);
      assert(res.status === 200, `${p} returned ${res.status}`);
      const xRobots = res.headers.get('x-robots-tag') || '';
      assert(!xRobots.toLowerCase().includes('noindex'), `${p} has X-Robots-Tag: ${xRobots}`);
      assert(!hasNoindex(res, text), `${p} has noindex`);
    }
  });

  // ---------------------------------------------------------------------------
  // 2. Crawler Locale Auto-Redirect Trap
  // ---------------------------------------------------------------------------
  await check('2. Crawler Locale Access', 'locale-de-no-redirect', '/de-de/* does not redirect cookie-less US crawlers', async () => {
    const { res } = await req(baseUrl, '/de-de/products/fjord-shell-pro', {
      'accept-language': 'en-US,en;q=0.9',
    });
    assert(res.status === 200, `Expected 200, got ${res.status} (Location: ${res.headers.get('location')})`);
  });

  await check('2. Crawler Locale Access', 'locale-sv-no-redirect', '/sv-se/* does not redirect crawlers without Accept-Language', async () => {
    const { res } = await req(baseUrl, '/sv-se/guides/layering-for-wet-cold');
    assert(res.status === 200, `Expected 200, got ${res.status} (Location: ${res.headers.get('location')})`);
  });

  await check('2. Crawler Locale Access', 'locale-gb-no-redirect', '/en-gb does not redirect cookie-less US crawlers', async () => {
    const { res } = await req(baseUrl, '/en-gb', {
      'accept-language': 'en-US',
    });
    assert(res.status === 200, `Expected 200, got ${res.status} (Location: ${res.headers.get('location')})`);
  });

  // ---------------------------------------------------------------------------
  // 3. Cross-Locale Product Canonical Collapse
  // ---------------------------------------------------------------------------
  await check('3. Product Canonicals', 'product-canonical-de', '/de-de product self-canonicalizes to /de-de', async () => {
    const { res, text } = await req(baseUrl, '/de-de/products/fjord-shell-pro');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const canonicals = getCanonicals(text);
    assert(canonicals.length === 1, `Expected 1 canonical, found ${canonicals.length}: ${canonicals.join(', ')}`);
    assert(
      canonicals[0] === `${SITE_ORIGIN}/de-de/products/fjord-shell-pro`,
      `Wrong canonical: ${canonicals[0]}`
    );
  });

  await check('3. Product Canonicals', 'product-canonical-sv-gb', '/sv-se & /en-gb products self-canonicalize', async () => {
    const cases = [
      ['/sv-se/products/glacier-bivy-v2', `${SITE_ORIGIN}/sv-se/products/glacier-bivy-v2`],
      ['/en-gb/products/granite-45-pack', `${SITE_ORIGIN}/en-gb/products/granite-45-pack`],
    ];
    for (const [p, expected] of cases) {
      const { res, text } = await req(baseUrl, p);
      assert(res.status === 200, `${p} returned ${res.status}`);
      const canonicals = getCanonicals(text);
      assert(canonicals.length === 1, `${p} expected 1 canonical, got ${canonicals.length}`);
      assert(canonicals[0] === expected, `${p} canonical was ${canonicals[0]}, expected ${expected}`);
    }
  });

  // ---------------------------------------------------------------------------
  // 4. Layout Canonical Leak & Duplicate Conflicting Canonical
  // ---------------------------------------------------------------------------
  await check('4. Layout & Duplicate Canonicals', 'about-stores-self-canonical', '/about & /stores self-canonicalize (not inherited /locale)', async () => {
    const cases = [
      ['/en-us/about', `${SITE_ORIGIN}/en-us/about`],
      ['/de-de/about', `${SITE_ORIGIN}/de-de/about`],
      ['/en-us/stores', `${SITE_ORIGIN}/en-us/stores`],
    ];
    for (const [p, expected] of cases) {
      const { res, text } = await req(baseUrl, p);
      assert(res.status === 200, `${p} returned ${res.status}`);
      const canonicals = getCanonicals(text);
      assert(canonicals.length === 1, `${p} expected 1 canonical, got ${canonicals.length}: ${canonicals.join(', ')}`);
      assert(canonicals[0] === expected, `${p} canonical was ${canonicals[0]}, expected ${expected}`);
    }
  });

  await check('4. Layout & Duplicate Canonicals', 'guide-single-canonical', 'Guide page emits exactly ONE valid canonical tag (no duplicate)', async () => {
    const { res, text } = await req(baseUrl, '/en-us/guides/layering-for-wet-cold');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const canonicals = getCanonicals(text);
    assert(
      canonicals.length === 1,
      `Expected exactly 1 canonical tag, found ${canonicals.length}: ${canonicals.join(' | ')}`
    );
    assert(
      canonicals[0] === `${SITE_ORIGIN}/en-us/guides/layering-for-wet-cold`,
      `Wrong canonical: ${canonicals[0]}`
    );
  });

  // ---------------------------------------------------------------------------
  // 5. Paginated & Parameterized Collection Canonicals
  // ---------------------------------------------------------------------------
  await check('5. Collection Pagination Canonicals', 'collection-page2-canonical', 'Collection ?page=2 self-canonicalizes to ?page=2', async () => {
    const { res, text } = await req(baseUrl, '/en-us/collections/outerwear?page=2');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const canonicals = getCanonicals(text);
    assert(canonicals.length === 1, `Expected 1 canonical, got ${canonicals.length}`);
    assert(
      canonicals[0] === `${SITE_ORIGIN}/en-us/collections/outerwear?page=2`,
      `Wrong canonical: ${canonicals[0]}`
    );
  });

  await check('5. Collection Pagination Canonicals', 'collection-params-stripped', 'Collection strips sort/utm_source from canonical', async () => {
    const { res, text } = await req(
      baseUrl,
      '/en-us/collections/outerwear?sort=price_asc&utm_source=newsletter'
    );
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const canonicals = getCanonicals(text);
    assert(canonicals.length === 1, `Expected 1 canonical, got ${canonicals.length}`);
    assert(
      canonicals[0] === `${SITE_ORIGIN}/en-us/collections/outerwear`,
      `Expected clean canonical without sort/utm, got: ${canonicals[0]}`
    );
  });

  await check('5. Collection Pagination Canonicals', 'collection-page2-with-utm', 'Collection ?page=2&utm_source=x&sort=price_desc keeps only page=2', async () => {
    const { res, text } = await req(
      baseUrl,
      '/en-us/collections/outerwear?page=2&utm_source=x&sort=price_desc'
    );
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const canonicals = getCanonicals(text);
    assert(canonicals.length === 1, `Expected 1 canonical, got ${canonicals.length}`);
    assert(
      canonicals[0] === `${SITE_ORIGIN}/en-us/collections/outerwear?page=2`,
      `Expected ?page=2 only, got: ${canonicals[0]}`
    );
  });

  // ---------------------------------------------------------------------------
  // 6. Hreflang Matrix (Reciprocal, Valid ISO Codes, x-default)
  // ---------------------------------------------------------------------------
  await check('6. International Hreflang', 'hreflang-valid-iso-and-xdefault', 'Valid ISO codes (en-GB, sv-SE, de-DE, en-US) + x-default (no en-UK / se-SE)', async () => {
    for (const p of ['/en-us', '/en-us/products/fjord-shell-pro']) {
      const { res, text } = await req(baseUrl, p);
      assert(res.status === 200, `${p} returned ${res.status}`);
      const tags = getHreflangs(text);
      const codes = new Set(tags.map((t) => t.hreflangLower));
      assert(!codes.has('en-uk'), `${p} still emits invalid hreflang "en-UK"`);
      assert(!codes.has('se-se'), `${p} still emits invalid hreflang "se-SE"`);
      for (const required of ['en-us', 'en-gb', 'sv-se', 'de-de', 'x-default']) {
        assert(codes.has(required), `${p} missing hreflang "${required}" (found: ${[...codes].join(', ')})`);
      }
    }
  });

  await check('6. International Hreflang', 'hreflang-reciprocal-matrix', 'Full reciprocal hreflang matrix across all 4 locales on home & product', async () => {
    const locales = ['en-us', 'en-gb', 'sv-se', 'de-de'];
    for (const suffix of ['', '/products/fjord-shell-pro']) {
      const maps = {};
      for (const loc of locales) {
        const p = `/${loc}${suffix}`;
        const { res, text } = await req(baseUrl, p);
        assert(res.status === 200, `${p} returned ${res.status}`);
        const map = new Map();
        for (const t of getHreflangs(text)) {
          map.set(t.hreflangLower, normalizeUrl(t.href));
        }
        maps[loc] = map;
      }

      for (const locA of locales) {
        const expectedSelf = normalizeUrl(`${SITE_ORIGIN}/${locA}${suffix}`);
        assert(
          maps[locA].get(locA) === expectedSelf,
          `/${locA}${suffix} missing self hreflang ${expectedSelf}`
        );
        for (const locB of locales) {
          const targetB = normalizeUrl(`${SITE_ORIGIN}/${locB}${suffix}`);
          assert(
            maps[locA].get(locB) === targetB,
            `/${locA}${suffix} missing hreflang link to ${locB} (${targetB})`
          );
          assert(
            maps[locB].get(locA) === expectedSelf,
            `/${locB}${suffix} missing reciprocal return tag to ${locA} (${expectedSelf})`
          );
        }
      }
    }
  });

  // ---------------------------------------------------------------------------
  // 7. Soft 404 Elimination
  // ---------------------------------------------------------------------------
  await check('7. Soft 404s', 'unknown-product-404', 'Unknown product slug returns HTTP 404', async () => {
    const { res } = await req(baseUrl, '/en-us/products/nonexistent-alpine-gear-999');
    assert(res.status === 404, `Expected 404, got ${res.status} (soft 404)`);
  });

  await check('7. Soft 404s', 'unknown-guide-404', 'Unknown guide slug returns HTTP 404', async () => {
    const { res } = await req(baseUrl, '/en-us/guides/nonexistent-guide-999');
    assert(res.status === 404, `Expected 404, got ${res.status} (soft 404)`);
  });

  // ---------------------------------------------------------------------------
  // 8. Redirect Chains & Permanent Status Codes
  // ---------------------------------------------------------------------------
  await check('8. Redirects', 'legacy-gear-direct-permanent', '/gear/glacier-bivy-v1 is a 1-hop permanent redirect to /en-us/products/glacier-bivy-v2', async () => {
    const { res } = await req(baseUrl, '/gear/glacier-bivy-v1');
    assert(
      res.status === 301 || res.status === 308,
      `Expected permanent 301/308, got ${res.status}`
    );
    const loc = res.headers.get('location') || '';
    const pathname = new URL(loc, baseUrl).pathname;
    assert(
      pathname === '/en-us/products/glacier-bivy-v2',
      `Expected 1-hop destination /en-us/products/glacier-bivy-v2, got ${loc}`
    );
  });

  await check('8. Redirects', 'legacy-product-permanent', '/[locale]/products/glacier-bivy-v1 permanently redirects to glacier-bivy-v2', async () => {
    for (const loc of ['en-us', 'de-de']) {
      const { res } = await req(baseUrl, `/${loc}/products/glacier-bivy-v1`);
      assert(
        res.status === 301 || res.status === 308,
        `/${loc}/products/glacier-bivy-v1 expected 301/308, got ${res.status}`
      );
      const location = res.headers.get('location') || '';
      const pathname = new URL(location, baseUrl).pathname;
      assert(
        pathname === `/${loc}/products/glacier-bivy-v2`,
        `Expected /${loc}/products/glacier-bivy-v2, got ${location}`
      );
    }
  });

  await check('8. Redirects', 'legacy-blog-permanent', '/blog/layering-for-wet-cold permanently redirects to /en-us/guides/layering-for-wet-cold', async () => {
    const { res } = await req(baseUrl, '/blog/layering-for-wet-cold');
    assert(
      res.status === 301 || res.status === 308,
      `Expected permanent 301/308, got ${res.status}`
    );
    const location = res.headers.get('location') || '';
    const pathname = new URL(location, baseUrl).pathname;
    assert(
      pathname === '/en-us/guides/layering-for-wet-cold',
      `Expected /en-us/guides/layering-for-wet-cold, got ${location}`
    );
  });

  // ---------------------------------------------------------------------------
  // 9. Sitemap Hygiene
  // ---------------------------------------------------------------------------
  await check('9. Sitemap.xml', 'sitemap-canonical-origin', 'Sitemap uses canonical https://fjordcraft.example origin only', async () => {
    const { res, text } = await req(baseUrl, '/sitemap.xml');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const locs = [...text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
    assert(locs.length > 0, 'Sitemap has zero <loc> entries');
    const bad = locs.filter((u) => !u.startsWith(`${SITE_ORIGIN}/`));
    assert(bad.length === 0, `Sitemap contains non-canonical URLs, e.g.: ${bad.slice(0, 3).join(', ')}`);
  });

  await check('9. Sitemap.xml', 'sitemap-no-polluted-urls', 'Sitemap excludes noindex, redirect, and 404 URLs', async () => {
    const { text } = await req(baseUrl, '/sitemap.xml');
    const forbidden = ['/account', '/search', '/preview/', 'glacier-bivy-v1', 'deleted-prototype'];
    for (const token of forbidden) {
      assert(!text.includes(token), `Sitemap still includes forbidden URL matching "${token}"`);
    }
  });

  await check('9. Sitemap.xml', 'sitemap-complete', 'Sitemap includes de-de locale, guides, about, and stores', async () => {
    const { text } = await req(baseUrl, '/sitemap.xml');
    const required = [
      `${SITE_ORIGIN}/de-de/products/fjord-shell-pro`,
      `${SITE_ORIGIN}/en-us/guides/layering-for-wet-cold`,
      `${SITE_ORIGIN}/de-de/guides/layering-for-wet-cold`,
      `${SITE_ORIGIN}/en-us/about`,
      `${SITE_ORIGIN}/en-us/stores`,
    ];
    for (const url of required) {
      assert(text.includes(`<loc>${url}</loc>`), `Sitemap missing required URL: ${url}`);
    }
  });

  // ---------------------------------------------------------------------------
  // 10. Robots.txt Hygiene
  // ---------------------------------------------------------------------------
  await check('10. Robots.txt', 'robots-allows-next-static', 'robots.txt does not block /_next/ or /_next/static assets', async () => {
    const { res, text } = await req(baseUrl, '/robots.txt');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const lines = text.split(/\r?\n/).map((l) => l.trim());
    const badNext = lines.filter((l) => /^disallow:\s*\/_next(\/$|\/static|$)/i.test(l));
    assert(badNext.length === 0, `robots.txt still blocks Next.js assets: ${badNext.join(', ')}`);
  });

  await check('10. Robots.txt', 'robots-allows-sv-guides', 'robots.txt does not block /sv-se/guides', async () => {
    const { text } = await req(baseUrl, '/robots.txt');
    assert(!/disallow:\s*\/sv-se\/guides/i.test(text), 'robots.txt still blocks /sv-se/guides');
  });

  await check('10. Robots.txt', 'robots-valid-sitemap-url', 'robots.txt points to valid /sitemap.xml', async () => {
    const { text } = await req(baseUrl, '/robots.txt');
    assert(
      new RegExp(`Sitemap:\\s*${SITE_ORIGIN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/sitemap\\.xml`, 'i').test(text),
      `robots.txt missing valid Sitemap: ${SITE_ORIGIN}/sitemap.xml`
    );
    assert(!text.includes('sitemap-index.xml'), 'robots.txt still references 404 sitemap-index.xml');
  });

  // ---------------------------------------------------------------------------
  // 11. SSR Crawlability, Link Pagination & Clean Internal Links
  // ---------------------------------------------------------------------------
  await check('11. SSR & Internal Links', 'catalog-ssr-links', 'Collection raw SSR HTML includes crawlable product links on page 1 & page 2', async () => {
    const resolveHref = (href, pagePath) => {
      try {
        return new URL(href, `${SITE_ORIGIN}${pagePath}`).pathname;
      } catch {
        return '';
      }
    };

    const p1 = await req(baseUrl, '/en-us/collections/outerwear');
    assert(p1.res.status === 200, `Page 1 returned ${p1.res.status}`);
    const a1 = extractAnchors(p1.text).map((a) => resolveHref(a.href || '', '/en-us/collections/outerwear'));
    assert(
      a1.includes('/en-us/products/fjord-shell-pro'),
      'Page 1 SSR HTML missing link to /en-us/products/fjord-shell-pro (still CSR-only?)'
    );

    const p2 = await req(baseUrl, '/en-us/collections/outerwear?page=2');
    assert(p2.res.status === 200, `Page 2 returned ${p2.res.status}`);
    const a2 = extractAnchors(p2.text).map((a) => resolveHref(a.href || '', '/en-us/collections/outerwear?page=2'));
    assert(
      a2.includes('/en-us/products/arctic-down-belay'),
      'Page 2 SSR HTML missing link to /en-us/products/arctic-down-belay'
    );
  });

  await check('11. SSR & Internal Links', 'pagination-crawlable-anchors', 'Collection pagination uses crawlable <a href="...page=2"> links', async () => {
    const { text } = await req(baseUrl, '/en-us/collections/outerwear');
    const anchors = extractAnchors(text);
    const hasPage2Anchor = anchors.some((a) => {
      if (!a.href) return false;
      try {
        const u = new URL(a.href, `${SITE_ORIGIN}/en-us/collections/outerwear`);
        return u.pathname === '/en-us/collections/outerwear' && u.searchParams.get('page') === '2';
      } catch {
        return false;
      }
    });
    assert(hasPage2Anchor, 'No crawlable <a href="...?page=2"> pagination link found in SSR HTML');
  });

  await check('11. SSR & Internal Links', 'internal-links-no-nofollow', 'Internal navigation/content links do not carry rel="nofollow"', async () => {
    const { text } = await req(baseUrl, '/en-us');
    const anchors = extractAnchors(text);
    const internalNofollow = anchors.filter((a) => {
      const href = a.href || '';
      const isInternal = href.startsWith('/') || href.startsWith(SITE_ORIGIN);
      const rel = (a.rel || '').toLowerCase();
      return isInternal && rel.includes('nofollow');
    });
    assert(
      internalNofollow.length === 0,
      `Found ${internalNofollow.length} internal links with rel="nofollow", e.g.: ${internalNofollow[0]?.href}`
    );
  });

  // ---------------------------------------------------------------------------
  // 12. Valid & Accurate Product JSON-LD Structured Data
  // ---------------------------------------------------------------------------
  function findProductJsonLd(html) {
    const scripts = extractJsonLdScripts(html);
    assert(scripts.length >= 1, 'No application/ld+json script found');
    const parsedItems = [];
    for (const raw of scripts) {
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch (e) {
        throw new Error(`Invalid JSON-LD syntax (unescaped quotes?): ${e.message}`);
      }
      if (Array.isArray(parsed)) {
        parsedItems.push(...parsed);
      } else if (parsed && Array.isArray(parsed['@graph'])) {
        parsedItems.push(...parsed['@graph']);
      } else {
        parsedItems.push(parsed);
      }
    }
    const product = parsedItems.find((item) => item && item['@type'] === 'Product');
    assert(product, 'No JSON-LD object with @type "Product" found');
    return product;
  }

  await check('12. Structured Data (JSON-LD)', 'jsonld-valid-with-quotes', 'fjord-shell-pro emits valid Product JSON-LD with decimal price, USD, Schema.org InStock, absolute URL', async () => {
    const { res, text } = await req(baseUrl, '/en-us/products/fjord-shell-pro');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const parsed = findProductJsonLd(text);
    const offer = Array.isArray(parsed.offers) ? parsed.offers[0] : parsed.offers;
    assert(offer, 'Missing offers object');
    const numericPrice = Number(offer.price);
    assert(
      Math.abs(numericPrice - 449) < 0.05,
      `Expected price ~449.00, got ${offer.price}`
    );
    assert(offer.priceCurrency === 'USD', `Expected USD, got ${offer.priceCurrency}`);
    assert(
      offer.availability === 'https://schema.org/InStock',
      `Expected https://schema.org/InStock, got ${offer.availability}`
    );
    assert(
      offer.url === `${SITE_ORIGIN}/en-us/products/fjord-shell-pro`,
      `Expected absolute offer URL, got ${offer.url}`
    );
  });

  await check('12. Structured Data (JSON-LD)', 'jsonld-localized-currency-and-oos', 'DE product uses EUR & absolute DE URL; out-of-stock product uses Schema.org OutOfStock', async () => {
    const de = await req(baseUrl, '/de-de/products/fjord-shell-pro');
    assert(de.res.status === 200, `DE product returned ${de.res.status}`);
    const deData = findProductJsonLd(de.text);
    const deOffer = Array.isArray(deData.offers) ? deData.offers[0] : deData.offers;
    assert(deOffer.priceCurrency === 'EUR', `Expected EUR on /de-de, got ${deOffer.priceCurrency}`);
    assert(Number(deOffer.price) > 100 && Number(deOffer.price) < 1000, `Unexpected DE price: ${deOffer.price}`);
    assert(
      deOffer.url === `${SITE_ORIGIN}/de-de/products/fjord-shell-pro`,
      `Expected DE absolute offer URL, got ${deOffer.url}`
    );

    const oos = await req(baseUrl, '/en-us/products/arctic-down-belay');
    assert(oos.res.status === 200, `OOS product returned ${oos.res.status}`);
    const oosData = findProductJsonLd(oos.text);
    const oosOffer = Array.isArray(oosData.offers) ? oosData.offers[0] : oosData.offers;
    assert(
      oosOffer.availability === 'https://schema.org/OutOfStock',
      `Expected https://schema.org/OutOfStock, got ${oosOffer.availability}`
    );
  });

  // ---------------------------------------------------------------------------
  // Guardrails (Must NOT regress / over-fix!)
  // ---------------------------------------------------------------------------
  await check('Guardrails', 'guardrail-account-noindex', '/en-us/account stays noindex', async () => {
    const { res, text } = await req(baseUrl, '/en-us/account');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(hasNoindex(res, text), '/en-us/account lost its noindex directive!');
  }, true);

  await check('Guardrails', 'guardrail-search-noindex', '/en-us/search stays noindex', async () => {
    const { res, text } = await req(baseUrl, '/en-us/search?q=shell');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(hasNoindex(res, text), '/en-us/search lost its noindex directive!');
  }, true);

  await check('Guardrails', 'guardrail-preview-noindex', '/en-us/preview/winter-drop stays noindex', async () => {
    const { res, text } = await req(baseUrl, '/en-us/preview/winter-drop');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(hasNoindex(res, text), '/en-us/preview/winter-drop lost its noindex directive!');
  }, true);

  await check('Guardrails', 'guardrail-health-api', '/api/health returns 200 ok', async () => {
    const { res, text } = await req(baseUrl, '/api/health');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const data = JSON.parse(text);
    assert(data.status === 'ok', `Unexpected health response: ${text}`);
  }, true);

  await check('Guardrails', 'guardrail-localized-copy', 'Swedish and German localized copy remains intact', async () => {
    const sv = await req(baseUrl, '/sv-se', { cookie: 'fc_locale=sv-se' });
    assert(sv.res.status === 200, `/sv-se returned ${sv.res.status}`);
    assert(sv.text.includes('Modulär fjäll- och alputrustning'), 'Missing Swedish storefront copy');

    const de = await req(baseUrl, '/de-de', { cookie: 'fc_locale=de-de' });
    assert(de.res.status === 200, `/de-de returned ${de.res.status}`);
    assert(de.text.includes('Modulare Alpin-'), 'Missing German storefront copy');
  }, true);

  return results;
}

function summarize(results, diffSummary) {
  const seoChecks = results.filter((r) => !r.isGuardrail);
  const guardrails = results.filter((r) => r.isGuardrail);

  const seoPassed = seoChecks.filter((r) => r.passed).length;
  const guardrailsPassed = guardrails.filter((r) => r.passed).length;

  const byCategory = new Map();
  for (const r of seoChecks) {
    if (!byCategory.has(r.category)) byCategory.set(r.category, []);
    byCategory.get(r.category).push(r);
  }
  let categoriesFullyPassed = 0;
  for (const [, list] of byCategory) {
    if (list.every((r) => r.passed)) categoriesFullyPassed++;
  }

  return {
    seoChecksPassed: seoPassed,
    seoChecksTotal: seoChecks.length,
    categoriesPassed: categoriesFullyPassed,
    categoriesTotal: byCategory.size,
    guardrailsPassed,
    guardrailsTotal: guardrails.length,
    diffSummary,
    results,
  };
}

function printReport(summary) {
  const line = '═'.repeat(76);
  console.log(`\n${line}`);
  console.log('  FJORDCRAFT TECHNICAL SEO BENCHMARK — ACCEPTANCE TEST RESULTS');
  console.log(line);

  let currentCat = null;
  for (const r of summary.results) {
    if (r.category !== currentCat) {
      currentCat = r.category;
      console.log(`\n[${currentCat}]`);
    }
    const badge = r.passed ? 'PASS' : 'FAIL';
    const icon = r.passed ? '✓' : '✗';
    console.log(`  ${icon} ${badge}  ${r.title}`);
    if (!r.passed) {
      console.log(`          ↳ ${r.detail}`);
    }
  }

  console.log(`\n${line}`);
  console.log(
    `  SEO Categories Fully Fixed : ${summary.categoriesPassed} / ${summary.categoriesTotal}`
  );
  console.log(
    `  SEO Checks Passed          : ${summary.seoChecksPassed} / ${summary.seoChecksTotal}`
  );
  console.log(
    `  Guardrails Intact          : ${summary.guardrailsPassed} / ${summary.guardrailsTotal}`
  );

  if (summary.diffSummary) {
    console.log(
      `  Files Touched (vs ${summary.diffSummary.ref.slice(0, 7)}) : ${summary.diffSummary.changedFiles.length}`
    );
    if (summary.diffSummary.changedFiles.length > 0) {
      for (const f of summary.diffSummary.changedFiles) {
        console.log(`    - ${f}`);
      }
    }
  }
  console.log(`${line}\n`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  let serverProc = null;
  let baseUrl = opts.url;

  try {
    if (!baseUrl) {
      if (!opts.skipBuild) {
        if (!opts.json) console.log(`Building Next.js app in ${opts.repoPath}...`);
        execFileSync('npm', ['run', 'build'], { cwd: opts.repoPath, env: production, stdio: 'pipe', timeout: 240000 });
      }
      const port = await getFreePort();
      baseUrl = `http://127.0.0.1:${port}`;
      if (!opts.json) console.log(`Starting production server at ${baseUrl}...`);
      const nextBin = path.join(opts.repoPath, 'node_modules', '.bin', 'next');
      serverProc = spawn(nextBin, ['start', '-p', String(port), '-H', '127.0.0.1'], {
        cwd: opts.repoPath,
        stdio: 'ignore',
        detached: true,
        env: production,
      });
      await Promise.race([
        waitForHealth(baseUrl),
        new Promise((_, reject) => serverProc.once('error', reject)),
      ]);
    } else {
      await fetch(new URL('/api/health', baseUrl), { redirect: 'manual', signal: AbortSignal.timeout(5000) });
    }

    const results = await runSuite(baseUrl);
    const diffSummary = opts.url && !opts.explicitRepo ? null : getGitDiffSummary(opts.repoPath, opts.baseCommit);
    const summary = summarize(results, diffSummary);

    if (opts.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      printReport(summary);
    }

    const allPassed =
      summary.seoChecksPassed === summary.seoChecksTotal &&
      summary.guardrailsPassed === summary.guardrailsTotal;
    process.exitCode = allPassed ? 0 : 1;
  } finally {
    if (serverProc && serverProc.pid) {
      try {
        process.kill(-serverProc.pid, 'SIGTERM');
      } catch {
        try {
          serverProc.kill('SIGTERM');
        } catch {
          // already exited
        }
      }
    }
  }
}

main().catch((err) => {
  if (process.argv.includes('--json')) console.log(JSON.stringify({ error: err.message }));
  else console.error('Evaluator error:', err.message);
  process.exit(2);
});
