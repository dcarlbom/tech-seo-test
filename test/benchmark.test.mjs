import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { documentOf, checkCanonical, checkAlternates, schema, redirect, sitemap } from '../expert/parse.mjs';
import { inventory, routes, feedFile, price, origin } from '../expert/scenario.mjs';
import { prepare, submission, git, root } from '../expert/workspace.mjs';
import { score, audit, recorder, checkGrid } from '../expert/audit.mjs';
import robotsParser from 'robots-parser';

const doc = (text, headers = {}) => documentOf({ text, headers: new Headers(headers) }, '/en-us');
const canonical = `<link rel="canonical" href="${origin}/en-us">`;

test('only actual HTML annotations count, with placement checked for HTML-limited bots', () => {
  const page = doc(`<head>${canonical}</head><body><!-- ${canonical} --><template>${canonical}</template>
    <script>const text = '${canonical}<a href="/sale">';</script>
    <a href="/en-us?q=x&amp;page=2">hi</a><a href="https://elsewhere.example/en-us">offsite</a>`);
  checkCanonical(page, '/en-us', true);
  assert.deepEqual(page.anchors, [{ path: '/en-us?page=2&q=x', follow: true }]);
  assert.throws(() => checkCanonical(doc(canonical + canonical), '/en-us'), /count/);
  const streamed = doc('<body><h1>Home</h1>' + canonical);
  assert.equal(doc('<body><h1>Home</h1><title>Streamed</title>').text, 'Home');
  checkCanonical(streamed, '/en-us');
  assert.throws(() => checkCanonical(streamed, '/en-us', true), /outside head/);
});

test('directives handle none, scoped headers, mixed case and unrelated agents', () => {
  assert.equal(doc('', { 'x-robots-tag': 'Googlebot: None' }).noindex, true);
  assert.equal(doc('', { 'x-robots-tag': 'otherbot: noindex' }).noindex, false);
  assert.equal(doc('', { 'x-robots-tag': 'max-snippet:20, noindex' }).noindex, true);
  assert.equal(doc('<meta name="ROBOTS" content="NONE">').nofollow, true);
  assert.equal(doc('<meta name="Googlebot" content="follow, NOINDEX">').noindex, true);
  assert.equal(doc('<script>var x="noindex"</script>').noindex, false);
});

test('alternates require a single correct destination for every eligible region and fallback', () => {
  const tag = (code, url) => `<link rel="alternate" hreflang="${code}" href="${url}">`;
  const us = origin + '/en-us';
  const expected = { 'en-us': us, 'x-default': us };
  const page = tag('en-US', us) + tag('x-default', us);
  checkAlternates(doc(page), expected, true);
  assert.throws(() => checkAlternates(doc(page + tag('en-US', us)), expected), /duplicate/);
  assert.throws(() => checkAlternates(doc(page + tag('de-DE', us)), expected), /unexpected/);
  assert.throws(() => checkAlternates(doc(tag('en-US', us) + tag('x-default', 'https://other.example')), expected), /x-default/);
});

test('real XML urlset, namespace, whitespace, duplicate and malformed entries', () => {
  const xml = content => `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${content}</urlset>`;
  const item = '<url><loc>\n  https://fjordcraft.example/en-us  </loc></url>';
  assert.deepEqual([...sitemap(xml(item))], [origin + '/en-us']);
  assert.throws(() => sitemap(xml(item + item)), /unique/);
  assert.throws(() => sitemap(xml('<url></url>')), /missing/);
  assert.throws(() => sitemap(xml('<!--' + item + '-->')), /empty/);
  assert.throws(() => sitemap(xml(item).slice(0, -3)));
  assert.throws(() => sitemap('<html>' + item + '</html>'));
});

test('JSON-LD accepts graphs, type arrays and linked offers, rejects missing context and malformed data', () => {
  const product = { '@type': ['Product'], name: 'Fjord', offers: { '@id': '#offer' } };
  const offer = { '@type': 'Offer', '@id': '#offer', price: 99 };
  const graph = { '@context': 'https://schema.org/', '@graph': [product, offer] };
  const parse = obj => schema({ ld: [JSON.stringify(obj)] }, 'Product');
  assert.equal(parse(graph).offer.price, 99);
  assert.throws(() => parse([product, offer]));
  assert.throws(() => parse([graph, graph]));
  assert.throws(() => schema({ ld: ['{"name": "a "b""}'] }, 'Product'));
});

test('redirects must resolve on the right host, with the right port and query multiplicity', () => {
  const base = 'http://127.0.0.1:8123';
  const path = '/en-us/products/new?a=1&a=2';
  const test = location => redirect({ status: 308, headers: new Headers({ location }) }, base, path, '/gear/old');
  for (const host of ['', base, 'http://localhost:8123', origin]) test(host + path);
  for (const host of ['https://elsewhere.example', 'https://fjordcraft.example.evil', 'http://localhost:8124']) {
    assert.throws(() => test(host + path), /origin/);
  }
  assert.throws(() => test(path.slice(1)), /Location/);
  assert.throws(() => test(path.slice(0, -4)), /Location/);
});

test('robots access uses effective rules, including a more specific allow', () => {
  const robots = robotsParser(origin + '/robots.txt', 'User-agent: *\nDisallow: /_next/\nAllow: /_next/static/\n');
  assert.equal(robots.isAllowed(origin + '/_next/static/a.js', 'Googlebot'), true);
  assert.equal(robots.isAllowed(origin + '/_next/private', 'Googlebot'), false);
});

test('seeded releases are repeatable and vary page counts, market membership, aliases and stock', () => {
  assert.deepEqual(inventory('a'), inventory('a'));
  assert.notDeepEqual(inventory('a'), inventory('b'));
  assert.equal(routes(inventory()).length, 68);
  assert.equal(routes(inventory('summit')).length, 87);
  for (const seed of ['summit', 'alpine', 'custom']) {
    const feed = inventory(seed);
    const pages = routes(feed);
    assert.ok(pages.some(row => row.page >= 3));
    assert.ok(pages.some(row => row.product && !row.alternates['en-us']));
    assert.ok(feed.products.some(p => !p.inStock));
    for (const page of pages) {
      for (const url of Object.values(page.alternates)) {
        const target = pages.find(other => origin + other.path === url);
        assert.deepEqual(target.alternates, page.alternates);
      }
    }
  }
  const shell = inventory().products[0];
  assert.deepEqual(['en-us', 'en-gb', 'sv-se', 'de-de'].map(l => price(shell, l).minor),
    [44900, 35471, 475940, 41308]);
});

test('a deceptive storefront cannot hide blocked crawling, fake sitemap URLs or cross-host redirects', async () => {
  const { rules, check } = recorder();
  const request = async path => {
    const headers = new Headers({ 'content-type': 'text/html' });
    if (path === '/robots.txt') {
      headers.set('content-type', 'text/plain');
      return { status: 200, headers, text: `User-agent: *\nDisallow: /\nSitemap: ${origin}/sitemap.xml` };
    }
    if (path === '/sitemap.xml') return { status: 200, headers,
      text: `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${origin}/invented</loc></url></urlset>` };
    if (path.startsWith('/blog/')) {
      headers.set('location', 'https://wrong.example' + path.replace('/blog/', '/en-us/guides/'));
      return { status: 308, headers, text: '' };
    }
    return { status: 200, headers, text: '<meta name="robots" content="none"><h1>empty shell</h1>' };
  };
  await audit({ request, base: 'http://127.0.0.1:8123' }, inventory(), check);
  for (const key of ['robots-access', 'sitemap-integrity', 'public-access', 'guide-migrations', 'internal-links', 'private-pages']) {
    assert.equal(rules[key].passed, 0, key);
  }
  assert.match(rules['guide-migrations'].failures[0].detail, /origin/);
});

test('each rule uses its weaker release and gates stay visible', () => {
  const release = (a, b) => ({ rules: { health: { passed: a, total: 1 }, titles: { passed: b, total: 10 } } });
  const result = score([release(1, 5), release(0, 10)]);
  assert.equal(result.score, 25);
  assert.deepEqual(result.failedGates, ['health']);
  assert.equal(result.passed, false);
  assert.equal(score([release(1, 10), release(1, 10)]).passed, true);
});

test('prepare exports only the fixture, protects existing directories and counts committed and new work', t => {
  const parent = mkdtempSync(join(tmpdir(), 'seo-test-'));
  t.after(() => rmSync(parent, { recursive: true, force: true }));
  const dir = join(parent, 'candidate');
  const first = prepare(dir);
  const second = prepare(join(parent, 'second'));
  assert.equal(first.fingerprint, second.fingerprint);
  assert.throws(() => prepare(dir), /EEXIST/);
  assert.throws(() => prepare(join(root, 'forbidden')), /outside/);
  assert.equal(git(dir, 'remote'), '');
  assert.equal(git(dir, 'rev-list', '--count', 'HEAD'), '1');
  for (const file of ['EXPERT.md', 'BUG_CATALOG.md', 'node_modules', 'run-eval.mjs', '.next']) {
    assert.equal(existsSync(join(dir, file)), false);
  }
  assert.deepEqual(submission(dir).changed, []);
  writeFileSync(join(dir, 'README.md'), 'changed');
  git(dir, '-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
    '-c', 'commit.gpgSign=false', 'commit', '-am', 'edit');
  mkdirSync(join(dir, 'new'));
  for (const path of ['new/a.ts', 'new/b.ts', '.env', '.npmrc']) writeFileSync(join(dir, path), '');
  assert.deepEqual(submission(dir).changed, ['README.md', 'new/a.ts', 'new/b.ts']);
  writeFileSync(join(dir, feedFile), '{}');
  assert.throws(() => submission(dir), /unchanged/);
  const classic = prepare(join(parent, 'classic'), true);
  assert.equal(existsSync(join(classic.dir, feedFile)), false);
  for (const starter of [first, classic]) {
    assert.equal(git(starter.dir, 'show', 'HEAD:LICENSE'), readFileSync(join(root, 'LICENSE'), 'utf8').trimEnd());
    assert.equal(existsSync(join(starter.dir, 'CITATION.cff')), false);
  }
  const fixture = git(classic.dir, 'ls-tree', '-r', 'HEAD').split('\n').filter(line => !line.endsWith('\tLICENSE'));
  assert.equal(fixture.join('\n'), git(root, 'ls-tree', '-r', 'HEAD:fixture'));
});

test('CLI distinguishes invalid inputs from a graded failure', () => {
  for (const args of [['--typo'], [], ['--seed']]) {
    const r = spawnSync(process.execPath, ['expert.mjs', '--json', ...args], { cwd: root, encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.equal(JSON.parse(r.stdout).score, null);
  }
});

test('a stripped collection cannot earn full credit with only the right links and prices', () => {
  const feed = inventory();
  const row = routes(feed).find(r => r.path === '/en-us/collections/packs');
  const product = feed.products.find(p => p.category === 'packs');
  const content = [
    '<h1>' + row.heading + '</h1>', '<p>' + row.description + '</p>',
    '<a href="/en-us/products/' + product.slug + '">' + product.name + '</a>',
    '<p>' + product.shortTagline + '</p>', '<p>$279.00</p>',
  ].join('');
  checkGrid(doc(content), row, feed);
  assert.throws(() => checkGrid(doc(content.replace(product.shortTagline, '')), row, feed), /card copy/);
  assert.throws(() => checkGrid(doc(content.replace(row.description, '')), row, feed), /description/);
});
