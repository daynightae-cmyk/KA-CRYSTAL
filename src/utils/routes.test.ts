import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PRIORITY_A_SLUGS,
  PRODUCTS,
  SITE_INFO,
  getProductAnglePaths,
} from '../data/siteData';
import {
  STATIC_ROUTE_PAGES,
  STATIC_ROUTE_PATHS,
  productPath,
  resolveRoute,
} from '../routes';

/**
 * U1 route smoke tests: the route table, catalog data, primary navigation
 * and generated sitemap must all agree. A product added to data/products.json
 * without a reachable detail page (or a nav link to nowhere) fails loudly.
 */

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PUBLIC_DIR = path.join(ROOT, 'public');

test('every static route resolves to its declared page', () => {
  for (const [routePath, expectedPage] of Object.entries(STATIC_ROUTE_PAGES)) {
    const resolved = resolveRoute(routePath);
    assert.equal(resolved.page, expectedPage, `${routePath} resolved to ${resolved.page}`);
  }
  assert.equal(STATIC_ROUTE_PATHS.length, 11, 'Expected 11 static routes in the route map.');
});

test('every catalog product resolves to its own detail route', () => {
  assert.ok(PRODUCTS.length >= 17, 'Expected at least 17 catalog products.');
  const seen = new Set<string>();

  for (const product of PRODUCTS) {
    const path = productPath(product);
    assert.match(
      path,
      /^\/collections\/[a-z]+\/[a-z0-9-]+\/$/,
      `Unexpected product path shape: ${path}`
    );
    assert.ok(!seen.has(path), `Duplicate product route: ${path}`);
    seen.add(path);

    const resolved = resolveRoute(path);
    assert.equal(resolved.page, 'product', `${path} did not resolve to a product page.`);
    assert.equal(resolved.product?.id, product.id, `${path} resolved to the wrong product.`);
  }

  assert.equal(seen.size, PRODUCTS.length);
});

test('routes without a trailing slash normalize to the same page', () => {
  assert.equal(resolveRoute('/collections').page, 'store');
  assert.equal(resolveRoute('/about').page, 'about');
  assert.equal(resolveRoute('/faq').page, 'faq');
  assert.equal(resolveRoute('/collections/blocks/crystal-block-130').page, 'product');
  assert.equal(resolveRoute('').page, 'home');
});

test('unknown, incomplete and mismatched product paths resolve to notfound', () => {
  const unknown = [
    '/nope/',
    '/collections/blocks/',
    '/collections/blocks/does-not-exist/',
    '/collections/unknown-collection/crystal-block-130/',
    '/collections/blocks/crystal-block-130/extra/',
    '/studio/extra/',
  ];
  for (const routePath of unknown) {
    assert.equal(resolveRoute(routePath).page, 'notfound', `${routePath} should be a 404.`);
  }
});

test('primary navigation and CTA point at reachable routes', () => {
  const hrefs = [...SITE_INFO.nav.map((item: { href: string }) => item.href), SITE_INFO.nav_cta.href];
  assert.ok(hrefs.length >= 7, 'Expected primary navigation plus CTA.');

  for (const href of hrefs) {
    const resolved = resolveRoute(href);
    assert.notEqual(resolved.page, 'notfound', `Navigation link "${href}" resolves to 404.`);
  }
});

test('public/sitemap.xml covers every route and contains no dead URLs', () => {
  const sitemapPath = path.join(PUBLIC_DIR, 'sitemap.xml');
  assert.ok(fs.existsSync(sitemapPath), 'public/sitemap.xml is missing — run `npm run catalog`.');
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 28, `Sitemap looks too small (${locs.length} URLs).`);

  const sitemapPaths = new Set<string>();
  for (const loc of locs) {
    const url = new URL(loc);
    // Collection filter links (/?c=blocks) share the /collections/ page path.
    const p = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
    sitemapPaths.add(p);
    assert.notEqual(
      resolveRoute(p).page,
      'notfound',
      `Sitemap URL ${loc} resolves to notfound.`
    );
  }

  for (const staticPath of STATIC_ROUTE_PATHS) {
    assert.ok(sitemapPaths.has(staticPath), `Sitemap is missing static route ${staticPath}.`);
  }
  for (const product of PRODUCTS) {
    const p = productPath(product);
    assert.ok(sitemapPaths.has(p), `Sitemap is missing product route ${p}.`);
  }
});

test('advertised 1200px masters actually exist on disk', () => {
  for (const slug of PRIORITY_A_SLUGS) {
    const product = PRODUCTS.find((p) => p.slug === slug);
    assert.ok(product, `PRIORITY_A_SLUGS contains unknown slug: ${slug}`);
    for (const master of getProductAnglePaths(slug).masters) {
      const rel = master.replace(/^\//, '');
      assert.ok(
        fs.existsSync(path.join(PUBLIC_DIR, rel)),
        `Advertised master public/${rel} does not exist — remove the slug from PRIORITY_A_SLUGS or bake the file.`
      );
    }
  }
});

test('every product has its four 600px angle renders on disk', () => {
  for (const product of PRODUCTS) {
    const angles = getProductAnglePaths(product.slug);
    assert.equal(angles.list.length, 4);
    for (const anglePath of angles.list) {
      const rel = anglePath.replace(/^\//, '');
      const full = path.join(PUBLIC_DIR, rel);
      assert.ok(fs.existsSync(full), `Missing product render public/${rel}`);
      assert.ok(fs.statSync(full).size > 0, `Empty product render public/${rel}`);
    }
    // With no real masters in the repo, no srcset may advertise a 1200w candidate.
    if (!angles.hasMaster) {
      assert.deepEqual(angles.srcSets, [undefined, undefined, undefined, undefined]);
    }
  }
});
