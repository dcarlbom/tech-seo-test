import { load } from 'cheerio';
import { SaxesParser } from 'saxes';
import { origin } from './scenario.mjs';

export function expect(value, message) {
  if (!value) throw new Error(message);
}

export function same(actual, expected, label) {
  expect(actual === expected, `${label}: expected ${expected}, got ${String(actual).slice(0, 170)}`);
}

const tokens = value => (value ?? '').toLowerCase().split(/[\s,]+/);
const clean = value => value.replace(/\s+/g, ' ').trim();

export function documentOf({ text, headers }, path, bot = 'googlebot') {
  const $ = load(text);
  // HTML parsers ignore markup inside scripts and comments. Template content
  // and React's hidden streaming placeholders are not navigation either.
  $('template, noscript').remove();
  const links = selector => $(selector).toArray().map(node => ({
    ...node.attribs, head: $(node).parents('head').length > 0,
  }));
  const metadata = links('link');
  const scripts = links('script[src]').map(s => s.src);
  const directives = [];
  let scope = '';
  for (const part of (headers.get('x-robots-tag') ?? '').toLowerCase().split(',')) {
    const [, agent, directive] = part.trim().match(/^(?:([\w-]+):\s*)?(.*)$/s);
    if (agent && !['max-snippet', 'max-image-preview', 'max-video-preview', 'unavailable_after'].includes(agent)) scope = agent;
    if (!scope || scope === bot || scope === '*') directives.push(...tokens(directive));
  }
  for (const tag of links('meta')) {
    if (['robots', bot].includes(tag.name?.toLowerCase())) directives.push(...tokens(tag.content));
  }
  const ld = $('script').toArray()
    .filter(node => node.attribs.type?.trim().toLowerCase() === 'application/ld+json')
    .map(node => $(node).text());
  const title = $('title').not('svg title').map((_, node) => clean($(node).text())).get();
  const base = URL.parse($('base[href]').attr('href') || path, origin + path) ?? new URL(origin + path);
  // A streamed title is metadata even when delivered in the response body.
  $('script, style, title, [hidden]').remove();
  const anchors = [];
  for (const node of $('body a[href]')) {
    const { href, rel } = node.attribs;
    const url = URL.parse(href, base);
    if (url?.origin !== origin || !href.trim()) continue;
    url.searchParams.sort();
    anchors.push({ path: url.pathname + url.search, follow: !tokens(rel).includes('nofollow') });
  }
  return {
    canonicals: metadata.filter(l => tokens(l.rel).includes('canonical')),
    alternates: metadata.filter(l => tokens(l.rel).includes('alternate') && l.hreflang),
    noindex: directives.includes('noindex') || directives.includes('none'),
    nofollow: directives.includes('nofollow') || directives.includes('none'),
    lang: $('html').attr('lang')?.toLowerCase(), title, anchors, ld,
    text: clean($('body').text()), h1: clean($('h1').text()),
    assets: scripts.concat(metadata.filter(l => tokens(l.rel).includes('stylesheet')).map(l => l.href)),
  };
}

export function checkCanonical(doc, path, head = false) {
  same(doc.canonicals.length, 1, 'canonical count');
  same(doc.canonicals[0].href, origin + path, 'canonical');
  if (head) expect(doc.canonicals[0].head, 'canonical outside head');
}

export function checkAlternates(doc, alternates, head = false) {
  const seen = new Set();
  for (const tag of doc.alternates) {
    const code = tag.hreflang.toLowerCase();
    expect(!seen.has(code), 'duplicate hreflang ' + code);
    expect(Object.hasOwn(alternates, code), 'unexpected hreflang ' + code);
    same(tag.href, alternates[code], 'hreflang ' + code);
    if (head) expect(tag.head, 'hreflang outside head');
    seen.add(code);
  }
  for (const code of Object.keys(alternates)) expect(seen.has(code), 'missing hreflang ' + code);
}

export function schema(doc, type) {
  const objects = [];
  function visit(item, inherited = false) {
    if (!item || typeof item !== 'object') return;
    if (Array.isArray(item)) return item.forEach(value => visit(value, inherited));
    const valid = Object.hasOwn(item, '@context')
      ? [item['@context']].flat().some(c => /^https?:\/\/schema\.org\/?$/.test(c?.['@vocab'] ?? c))
      : inherited;
    if (valid) objects.push(item);
    Object.values(item).forEach(value => visit(value, valid));
  }
  for (const raw of doc.ld) visit(JSON.parse(raw));
  const isType = (node, name) => [node?.['@type']].flat().some(t =>
    typeof t === 'string' && t.replace(/^https?:\/\/schema\.org\//, '') === name);
  const matches = objects.filter(item => isType(item, type));
  same(matches.length, 1, type + ' count');
  const item = matches[0];
  if (type !== 'Product') return item;
  const offers = [item.offers].flat();
  same(offers.length, 1, 'Offer count');
  const offer = isType(offers[0], 'Offer') ? offers[0] :
    objects.find(o => isType(o, 'Offer') && o['@id'] && o['@id'] === offers[0]?.['@id']);
  expect(offer, 'missing Offer');
  return { item, offer };
}

export function sitemap(xml) {
  const parser = new SaxesParser({ xmlns: true });
  const ns = 'http://www.sitemaps.org/schemas/sitemap/0.9';
  const stack = [];
  const locations = [];
  let loc;
  parser.on('doctype', () => { throw Error('unexpected sitemap DTD'); });
  parser.on('opentag', tag => {
    if (stack.length === 0) expect(tag.local === 'urlset' && tag.uri === ns, 'expected sitemap urlset');
    if (stack.length === 1) {
      expect(tag.local === 'url' && tag.uri === ns, 'expected sitemap url');
      loc = undefined;
    }
    if (stack.length === 2 && tag.local === 'loc' && tag.uri === ns) {
      expect(loc === undefined, 'duplicate loc element');
      loc = '';
    }
    stack.push(tag);
  });
  const read = text => {
    if (stack.length === 3 && stack[2].local === 'loc' && stack[2].uri === ns) loc += text;
  };
  parser.on('text', read);
  parser.on('cdata', read);
  parser.on('closetag', () => {
    if (stack.length === 2) {
      expect(loc?.trim(), 'missing loc');
      locations.push(loc.trim());
    }
    stack.pop();
  });
  parser.write(xml).close();
  expect(locations.length, 'empty sitemap');
  same(new Set(locations).size, locations.length, 'unique sitemap URLs');
  return new Set(locations);
}

export function redirect(response, base, path, source = '/') {
  expect((source === '/' ? [302, 307] : [301, 308]).includes(response.status),
    'unexpected redirect status ' + response.status);
  const target = response.headers.get('location');
  expect(target, 'missing Location');
  const url = new URL(target, base + source);
  // NextRequest may serialize loopback as localhost when Next listens on 127.0.0.1.
  const local = new URL(base);
  local.hostname = 'localhost';
  expect([base, origin, local.origin].includes(url.origin) && !url.username && !url.password,
    'wrong redirect origin ' + url.origin);
  url.searchParams.sort();
  same(url.pathname + url.search + url.hash, path, 'Location');
}
