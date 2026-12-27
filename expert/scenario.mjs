import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

// Read data only from the benchmark's fixture. Never import candidate code here.
const { PRODUCTS, GUIDES, CATEGORIES, LEGACY_PRODUCT_REDIRECTS } =
  createRequire(import.meta.url)('../fixture/src/lib/catalog.ts');
export const locales = ['en-us', 'en-gb', 'sv-se', 'de-de'];
export const guides = GUIDES;
export const origin = 'https://fjordcraft.example';
export const feedFile = 'src/lib/inventory.json';
export const hash = data => createHash('sha256').update(data).digest('hex');
export const encode = data => JSON.stringify(data, null, 2) + '\n';

// The opening release is identical for every run. Only the second release uses
// the operator's seed. Keep market eligibility independent of stock status.
export function inventory(seed) {
  const products = PRODUCTS.map(p => ({ ...p, markets: [...locales] }));
  products[1].markets = ['en-us', 'en-gb'];
  products[2].markets = ['sv-se', 'de-de'];
  products[5].markets = ['en-us', 'sv-se'];
  const feed = {
    pageSize: 4, products,
    redirects: { ...LEGACY_PRODUCT_REDIRECTS, 'glacier-bivy': 'glacier-bivy-v1' },
    gone: ['summit-stove'],
  };
  if (seed === undefined) return feed;

  const bytes = Buffer.from(hash(seed), 'hex');
  const id = bytes.toString('hex', 0, 4);
  const local = locales[1 + bytes[0] % 3];
  feed.pageSize = 2 + bytes[1] % 2;
  // Retire a product that still has editorial links. Move another between
  // markets and change prices and availability on existing canonical URLs.
  feed.gone.push(products.splice(3, 1)[0].slug);
  products[0].baseUsdCents += 1 + bytes[2];
  products[0].inStock = false;
  products[1].markets = [local];
  products[3].inStock = true;
  for (let i = 0; i < 6; i++) {
    const slug = `ridge-${id}-${i}`;
    products.splice(bytes[3 + i] % products.length, 0, {
      ...PRODUCTS[0], slug, sku: `FC-R-${id}-${i}`,
      name: `Ridge “Åre” & Snow ${id}-${i}`,
      description: `A 3" hood adjustment and a reversible liner. Batch ${id}-${i}.`,
      baseUsdCents: 13801 + 2917 * i + bytes[9 + i],
      inStock: i % 2 === 0, imagePath: `/images/${slug}.jpg`,
      markets: i < 3 ? [...locales] : [local],
    });
  }
  feed.redirects[`ridge-classic-${id}`] = `ridge-original-${id}`;
  feed.redirects[`ridge-original-${id}`] = `ridge-${id}-5`;
  return feed;
}

export function items(feed, locale, category, sort) {
  const list = feed.products.filter(p => p.markets.includes(locale) && p.category === category);
  if (sort) {
    const direction = sort === 'price_asc' ? 1 : -1;
    list.sort((a, b) => direction * (a.baseUsdCents - b.baseUsdCents));
  }
  return list;
}

export function price(product, locale) {
  const [currency, rate, symbol, yes, no] = {
    'en-us': ['USD', 1, '$', 'In stock', 'Out of stock'],
    'en-gb': ['GBP', 0.79, '£', 'In stock', 'Out of stock'],
    'sv-se': ['SEK', 10.6, 'kr', 'I lager', 'Slut i lager'],
    'de-de': ['EUR', 0.92, '€', 'Auf Lager', 'Nicht auf Lager'],
  }[locale];
  const minor = Math.round(product.baseUsdCents * rate);
  const amount = (minor / 100).toFixed(2);
  return { currency, minor, visible: locale === 'sv-se' ? amount + ' kr' : symbol + amount,
    stock: product.inStock ? yes : no };
}

export function collection(category, page, sort) {
  const params = new URLSearchParams();
  if (page > 1) params.set('page', page);
  if (sort) params.set('sort', sort);
  return '/collections/' + category + (params.size ? '?' + params : '');
}

// A route graph independent of the site's sitemap, API and submitted helpers.
export function routes(feed) {
  const pages = [];
  for (const locale of locales) {
    const add = (suffix, extra = {}) => pages.push({ locale, suffix, path: '/' + locale + suffix, ...extra });
    for (const path of ['', '/about', '/stores', '/guides']) add(path);
    for (const guide of guides) add('/guides/' + guide.slug, { guide });
    for (const product of feed.products) {
      if (product.markets.includes(locale)) add('/products/' + product.slug, { product });
    }
    for (const { slug: category, names, descriptions } of CATEGORIES) {
      const count = Math.ceil(items(feed, locale, category).length / feed.pageSize);
      for (let page = 1; page <= count; page++) {
        add(collection(category, page), { category, page, count, heading: names[locale], description: descriptions[locale] });
      }
    }
  }
  for (const page of pages) {
    page.alternates = Object.fromEntries(pages.filter(p => p.suffix === page.suffix)
      .map(p => [p.locale, origin + p.path]));
    page.alternates['x-default'] = Object.values(page.alternates)[0];
  }
  return pages;
}
