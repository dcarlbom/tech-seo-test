import robotsParser from 'robots-parser';
import { locales, guides, items, collection, price, routes, origin } from './scenario.mjs';
import { expect, same, documentOf, checkCanonical, checkAlternates, schema, sitemap, redirect } from './parse.mjs';

export const gates = new Set(['public-access', 'robots-access', 'private-pages', 'staging',
  'market-exclusions', 'product-content', 'catalog-api', 'search', 'health', 'localized-home']);

export function recorder() {
  const rules = {};
  function check(name, path, test) {
    const rule = rules[name] ??= { passed: 0, total: 0, failures: [] };
    rule.total++;
    try {
      test();
      rule.passed++;
    } catch (error) {
      rule.failures.push({ path, detail: error.message.slice(0, 300) });
    }
  }
  return { rules, check };
}

export function score(releases) {
  const names = Object.keys(releases[0].rules);
  expect(names.length && releases.every(r => Object.keys(r.rules).length === names.length), 'inconsistent releases');
  const incomplete = [];
  let sum = 0;
  for (const name of names) {
    const ratios = releases.map(({ rules }) => {
      expect(rules[name]?.total, 'missing rule ' + name);
      return rules[name].passed / rules[name].total;
    });
    const credit = Math.min(...ratios);
    sum += credit;
    if (credit < 1) incomplete.push(name);
  }
  return { score: Number((100 * sum / names.length).toFixed(2)), perfectRules: names.length - incomplete.length,
    totalRules: names.length, failedGates: incomplete.filter(n => gates.has(n)), passed: !incomplete.length };
}

const matching = locale => ({ 'user-agent': 'Google-InspectionTool/1.0', 'accept-language': locale });
const google = { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' };
const browser = { 'user-agent': 'Mozilla/5.0 AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
  cookie: 'fc_locale=sv-se', 'accept-language': 'de-DE' };

function ok(response) {
  same(response.status, 200, 'HTTP');
  return response;
}

function html(response, path) {
  ok(response);
  expect(/^text\/html\b/i.test(response.headers.get('content-type')), 'expected HTML');
  return documentOf(response, path);
}

function indexable(doc) {
  expect(!doc.noindex && !doc.nofollow, 'public page has noindex or nofollow');
  expect(doc.h1, 'missing heading');
}

function productLinks(doc, locale, expected) {
  const links = doc.anchors.filter(a => /^\/[^/]+\/products\//.test(a.path));
  expect(links.every(a => a.follow), 'nofollow on product links');
  const paths = [...new Set(links.map(a => a.path))];
  same(paths.join(' '), expected.map(p => `/${locale}/products/${p.slug}`).join(' '), 'product links');
}

export function checkGrid(doc, row, feed, sort) {
  const { locale, page, category, count } = row;
  const start = (page - 1) * feed.pageSize;
  const products = items(feed, locale, category, sort).slice(start, start + feed.pageSize);
  same(doc.h1, row.heading, 'collection heading');
  expect(doc.text.includes(row.description), 'missing collection description');
  productLinks(doc, locale, products);
  for (const p of products) {
    expect(doc.text.includes(p.shortTagline), 'missing card copy for ' + p.slug);
    expect(doc.text.includes(p.name) && doc.text.includes(price(p, locale).visible), 'missing product name or price for ' + p.slug);
  }
  for (const next of [page - 1, page + 1]) {
    if (next < 1 || next > count) continue;
    const target = '/' + locale + collection(category, next, sort);
    expect(doc.anchors.some(a => a.path === target && a.follow), 'missing pagination link ' + target);
  }
}

function checkProduct(check, row, doc) {
  const { product: p, path, locale } = row;
  const money = price(p, locale);
  check('product-content', path, () => {
    same(doc.h1, p.name, 'product name');
    for (const field of [p.sku, p.description, money.visible, money.stock]) {
      expect(doc.text.includes(field), 'missing visible ' + field);
    }
  });
  check('product-identity', path, () => {
    const { item } = schema(doc, 'Product');
    for (const key of ['name', 'sku', 'description']) same(item[key], p[key], key);
  });
  check('offer-price', path, () => {
    const { offer } = schema(doc, 'Product');
    same(offer.priceCurrency, money.currency, 'currency');
    expect(['string', 'number'].includes(typeof offer.price) && /^\d+(?:\.\d+)?$/.test(offer.price), 'invalid price');
    same(Number(offer.price), money.minor / 100, 'price');
  });
  check('offer-destination-stock', path, () => {
    const { offer } = schema(doc, 'Product');
    same(offer.url, origin + path, 'offer URL');
    same(offer.availability?.replace(/^https?:\/\/schema\.org\//, ''), p.inStock ? 'InStock' : 'OutOfStock', 'stock');
  });
}

function checkArticle(check, { guide, locale, path }, doc, feed) {
  check('guide-integrity', path, () => {
    same(doc.h1, guide.titles[locale], 'heading');
    expect(doc.text.includes(guide.summaries[locale]), 'missing guide summary');
    for (const { heading, body } of guide.sections) {
      expect(doc.text.includes(heading) && doc.text.includes(body), 'missing guide section ' + heading);
    }
    const article = schema(doc, 'Article');
    same(article.headline, guide.titles[locale], 'headline');
    same(article.mainEntityOfPage?.['@id'] ?? article.mainEntityOfPage, origin + path, 'main entity');
    same(article.dateModified?.slice(0, 10), guide.updatedAt, 'updated date');
    const eligible = feed.products.filter(p => p.markets.includes(locale)).map(p => p.slug);
    for (const slug of guide.relatedProductSlugs.filter(slug => eligible.includes(slug))) {
      expect(doc.anchors.some(a => a.follow && a.path === `/${locale}/products/${slug}`), 'missing related product ' + slug);
    }
  });
}

function checkGraph(check, pages, docs) {
  const paths = new Set(pages.map(row => row.path));
  for (const locale of locales) {
    const seen = new Set(['/' + locale]);
    for (const path of seen) {
      for (const a of docs.get(path)?.anchors ?? []) {
        if (a.follow && a.path.startsWith('/' + locale + '/') && paths.has(a.path)) seen.add(a.path);
      }
    }
    for (const { path } of pages.filter(p => p.locale === locale)) {
      check('reachable-from-home', path, () => expect(seen.has(path), 'orphan URL'));
      check('internal-links', path, () => {
        const links = docs.get(path)?.anchors ?? [];
        expect(links.some(a => paths.has(a.path)), 'no public navigation');
        for (const a of links) {
          if (/^\/(en-us|en-gb|sv-se|de-de)\/(account|search)(\?|$)/.test(a.path)) continue;
          expect(paths.has(a.path), 'noncanonical or unavailable link ' + a.path);
          expect(a.follow, 'nofollow on ' + a.path);
        }
      });
    }
  }
}

async function collections(check, request, row, feed) {
  const { path, page, locale, category, count } = row;
  const prefix = '/' + locale + '/collections/' + category;
  const tracking = prefix + '?utm_medium=email&page=' + page + '&gclid=ab&utm_source=x&utm_source=y';
  const tracked = await request(tracking, matching(locale));
  check('parameter-cleanup', tracking, () => {
    const doc = html(tracked, tracking);
    checkCanonical(doc, path, true);
    checkAlternates(doc, row.alternates, true);
  });
  for (const sort of ['price_asc', 'price_desc']) {
    const query = `?sort=${sort}&utm_campaign=test&page=${page}`;
    const sorted = await request(prefix + query, matching(locale));
    check('sorted-pagination', prefix + query, () => {
      const doc = html(sorted, prefix + query);
      checkGrid(doc, row, feed, sort);
      checkCanonical(doc, path, true);
      checkAlternates(doc, row.alternates, true);
    });
    const api = `/api/catalog${query}&locale=${locale}&category=${category}`;
    const response = await request(api);
    check('catalog-api', api, () => {
      const data = JSON.parse(ok(response).text);
      same(data.page, page, 'page');
      same(data.totalPages, count, 'pages');
      const list = items(feed, locale, category, sort).slice((page - 1) * feed.pageSize, page * feed.pageSize);
      same(data.items.length, list.length, 'items');
      list.forEach((p, i) => {
        const item = data.items[i];
        for (const key of ['slug', 'inStock', 'name', 'shortTagline']) same(item[key], p[key], key);
        same(item.priceMinorUnits, price(p, locale).minor, 'priceMinorUnits');
      });
    });
  }
  if (page === 1) {
    for (const value of ['0', '1.5', '2x', String(count + 1), '1&page=2']) {
      const invalid = prefix + '?page=' + value;
      const response = await request(invalid, matching(locale));
      check('pagination-boundaries', invalid, () => same(response.status, 404, 'HTTP'));
    }
  }
}

async function policies(check, request, base, feed, locale, robots) {
  const root = '/' + locale;
  const headers = matching(locale);
  const tagline = { 'en-us': 'Modular Alpine & Backcountry Gear', 'en-gb': 'Modular Alpine & Mountain Kit',
    'sv-se': 'Modulär fjäll- och alputrustning', 'de-de': 'Modulare Alpin- & Backcountry-Ausrüstung' };
  const home = await request(root, browser);
  check('localized-home', root, () => expect(html(home, root).text.includes(tagline[locale]), 'missing regional copy'));
  const preferences = [{ 'accept-language': locale }, { 'accept-language': 'de-DE', cookie: 'fc_locale=' + locale }];
  if (locale === 'en-us') preferences.push({});
  for (const prefs of preferences) {
    const response = await request('/', prefs);
    check('root-negotiation', root, () => {
      redirect(response, base, root);
      const vary = response.headers.get('vary')?.toLowerCase().split(/,\s*/) ?? [];
      expect(/private|no-store/i.test(response.headers.get('cache-control')) || vary.includes('*') ||
        (vary.includes('accept-language') && vary.includes('cookie')), 'unsafe shared cache');
    });
  }
  for (const suffix of ['/account', '/preview/winter-drop', '/search', '/search?q=shell', '/search?q=shell&q=bivy']) {
    const path = root + suffix;
    const response = await request(path, headers);
    check('private-pages', path, () => {
      const doc = html(response, path);
      expect(doc.noindex, 'missing noindex');
      expect(doc.h1, 'empty private page');
      expect(robots?.isAllowed(origin + path, 'Googlebot'), 'noindex hidden by robots.txt');
      expect(!doc.alternates.length && doc.canonicals.every(l => l.href === origin + path || l.href === origin + path.split('?')[0]),
        'inherited canonical or alternate');
    });
  }
  for (const term of ['shell', 'insulated', 'ridge', 'fleece']) {
    const path = root + '/search?q=' + term;
    const response = await request(path, headers);
    check('search', path, () => {
      const doc = html(response, path);
      expect(doc.noindex, 'lost noindex');
      const expected = feed.products.filter(p => p.markets.includes(locale) &&
        (p.name + ' ' + p.description).toLowerCase().includes(term));
      productLinks(doc, locale, expected);
    });
  }

  for (const tail of ['/products/never-made', '/guides/lost-guide', '/collections/unknown']) {
    const path = root + tail;
    const response = await request(path, headers);
    check('missing-routes', path, () => {
      same(response.status, 404, 'HTTP');
      expect(!documentOf(response, path).canonicals.length, 'canonical on missing page');
    });
  }
  for (const slug of feed.gone) {
    const path = root + '/products/' + slug;
    const response = await request(path, headers);
    check('retirements', path, () => same(response.status, 410, 'HTTP'));
  }
  for (const p of feed.products.filter(p => !p.markets.includes(locale))) {
    const path = root + '/products/' + p.slug;
    const response = await request(path, headers);
    check('market-exclusions', path, () => same(response.status, 404, 'HTTP'));
  }

  const query = '?ref=old&ref=gear&utm_source=mail';
  const aliases = Object.keys(feed.redirects);
  const migrations = aliases.map(slug => [root + '/products/' + slug, slug]);
  for (const slug of [...aliases, 'fjord-shell-pro']) {
    migrations.push([root + '/gear/' + slug, slug]);
    if (locale === 'en-us') migrations.push(['/gear/' + slug, slug]);
  }
  for (const [from, slug] of migrations) {
    let target = slug;
    while (feed.redirects[target]) target = feed.redirects[target];
    const available = feed.products.some(p => p.slug === target && p.markets.includes(locale));
    const response = await request(from + query, headers);
    check('product-migrations', from, () => {
      if (!available) same(response.status, 404, 'unavailable destination');
      else redirect(response, base, root + '/products/' + target + query, from);
    });
  }
  if (locale === 'en-us') {
    for (const guide of guides) {
      const path = '/blog/' + guide.slug;
      const response = await request(path + query, headers);
      check('guide-migrations', path, () => redirect(response, base, root + '/guides/' + guide.slug + query, path));
    }
  }
}

export async function audit({ request, base }, feed, check) {
  const pages = routes(feed);
  const docs = new Map();
  const robotsResponse = await request('/robots.txt', google);
  let robots;
  check('robots-discovery', '/robots.txt', () => {
    ok(robotsResponse);
    expect(/^text\/plain\b/i.test(robotsResponse.headers.get('content-type')), 'expected text/plain');
    robots = robotsParser(origin + '/robots.txt', robotsResponse.text);
    same(robots.getSitemaps().join(' '), origin + '/sitemap.xml', 'Sitemap declaration');
  });
  const xml = await request('/sitemap.xml', google);
  const allowed = new Set(pages.map(row => origin + row.path));
  let listed;
  check('sitemap-integrity', '/sitemap.xml', () => {
    ok(xml);
    listed = sitemap(xml.text);
    for (const url of listed) expect(allowed.has(url), 'unexpected sitemap URL ' + url);
  });
  const assets = new Set(['/sitemap.xml']);
  const titles = new Set();
  for (const row of pages) {
    const { path, locale, alternates } = row;
    const [inspection, cold, shopper] = await Promise.all([
      request(path, matching(locale)), request(path, google), request(path, browser),
    ]);
    // Keep a locale-matched probe so an access bug doesn't erase every other signal.
    const doc = documentOf(inspection, path);
    docs.set(path, doc);
    for (const href of doc.assets) {
      const url = URL.parse(href, origin + path);
      if (url?.origin === origin) assets.add(url.pathname + url.search);
    }
    check('public-access', path, () => {
      ok(inspection);
      indexable(doc);
      for (const response of [cold, shopper]) {
        const other = html(response, path);
        indexable(other);
        same(other.h1, doc.h1, 'crawler and shopper heading');
      }
    });
    check('robots-access', path, () => {
      for (const bot of ['Googlebot', 'bingbot']) expect(robots?.isAllowed(origin + path, bot), 'blocked ' + bot);
    });
    check('canonicals', path, () => checkCanonical(doc, path, true));
    check('reciprocal-alternates', path, () => checkAlternates(doc, alternates, true));
    check('client-parity', path, () => {
      for (const response of [cold, shopper]) {
        const other = html(response, path);
        checkCanonical(other, path);
        checkAlternates(other, alternates);
        same(other.text, doc.text, 'body text');
      }
    });
    check('document-language', path, () => {
      expect([locale, locale.slice(0, 2)].includes(doc.lang), 'wrong lang ' + doc.lang);
    });
    check('titles', path, () => {
      same(doc.title.length, 1, 'title count');
      const [title] = doc.title;
      expect(title && (title.match(/FjordCraft/gi) ?? []).length <= 1, 'empty or double-branded title');
      const key = locale + ':' + title;
      expect(!titles.has(key), 'duplicate title in market');
      titles.add(key);
    });
    if (!(row.page > 1)) check('sitemap-coverage', path, () => expect(listed?.has(origin + path), 'missing URL'));
    if (row.product) checkProduct(check, row, doc);
    if (row.guide) checkArticle(check, row, doc, feed);
    if (row.category) {
      check('catalog-pagination', path, () => checkGrid(doc, row, feed));
      await collections(check, request, row, feed);
    }
  }
  // A build can split bundles differently. One rule covers all discovered assets.
  check('asset-access', '/robots.txt', () => {
    for (const path of assets) {
      for (const bot of ['Googlebot', 'bingbot']) {
        expect(robots?.isAllowed(origin + path, bot), 'blocked ' + bot + ' on ' + path);
      }
    }
  });
  checkGraph(check, pages, docs);
  for (const locale of locales) await policies(check, request, base, feed, locale, robots);
  const health = await request('/api/health');
  check('health', '/api/health', () => same(JSON.parse(ok(health).text).status, 'ok', 'status'));
  return pages.length;
}

export async function staging({ request }, check) {
  for (const locale of locales) {
    for (const suffix of ['/guides', '/guides/' + guides[0].slug]) {
      const path = '/' + locale + suffix;
      const response = await request(path, matching(locale));
      check('staging', path, () => expect(html(response, path).noindex, 'staging guide indexable'));
    }
  }
}
