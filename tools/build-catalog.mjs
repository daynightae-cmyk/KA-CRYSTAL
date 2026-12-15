#!/usr/bin/env node
/**
 * KA CRYSTAL — Deterministic Catalog Validator & Sitemap Builder
 * Usage: node tools/build-catalog.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');
const PUBLIC_DIR = path.join(ROOT, 'public');
const PRODUCTS_IMG_DIR = path.join(PUBLIC_DIR, 'assets', 'products');

const FORBIDDEN_WORDS = [
  'خصم',
  'عرض',
  'شحن مجاني',
  'الأكثر مبيعًا',
  'تقييم',
  'تم الشراء',
  'أضف إلى السلة',
  'ادفع الآن',
  'متوفر',
  'غير متوفر',
];

function readJson(filename) {
  const full = path.join(DATA_DIR, filename);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

const site = readJson('site.json');
const collections = readJson('collections.json');
const productsData = readJson('products.json');
const addonsData = readJson('addons.json');

const products = productsData.items;
const addons = addonsData.items;

// 1. Validate uniqueness & schemas
const collectionIds = new Set(collections.map((c) => c.id));
if (collections.length !== 6) {
  throw new Error(`Expected 6 collections, found ${collections.length}`);
}

const seenProductIds = new Set();
const seenSlugs = new Set();
for (const p of products) {
  if (seenProductIds.has(p.id)) throw new Error(`Duplicate product id: ${p.id}`);
  if (seenSlugs.has(p.slug)) throw new Error(`Duplicate product slug: ${p.slug}`);
  if (!collectionIds.has(p.collection)) {
    throw new Error(`Product ${p.slug} references unknown collection ${p.collection}`);
  }
  if (!Number.isInteger(p.price_aed) || p.price_aed <= 0) {
    throw new Error(`Invalid price_aed for ${p.slug}: ${p.price_aed}`);
  }
  seenProductIds.add(p.id);
  seenSlugs.add(p.slug);
}

for (const a of addons) {
  if (!Number.isInteger(a.price_aed) || a.price_aed <= 0) {
    throw new Error(`Invalid addon price_aed for ${a.id}: ${a.price_aed}`);
  }
  for (const col of a.collections) {
    if (!collectionIds.has(col)) {
      throw new Error(`Addon ${a.id} references unknown collection ${col}`);
    }
  }
}

// 2. Validate zero forbidden words in JSON catalog
const serialized = JSON.stringify({ collections, productsData, addonsData });
for (const word of FORBIDDEN_WORDS) {
  if (serialized.includes(word)) {
    throw new Error(`Forbidden commercial phrase found in catalog JSON: "${word}"`);
  }
}

// 3. Validate all 76 WebP product images (8 sample + 17 * 4 angles)
const missingFiles = [];
for (let i = 0; i < 8; i++) {
  const f = path.join(PRODUCTS_IMG_DIR, 'sample', `0${i}.webp`);
  if (!fs.existsSync(f) || fs.statSync(f).size === 0) missingFiles.push(f);
}
for (const p of products) {
  for (const ang of ['a', 'b', 'c', 'd']) {
    const f = path.join(PRODUCTS_IMG_DIR, p.slug, `${ang}.webp`);
    if (!fs.existsSync(f) || fs.statSync(f).size === 0) missingFiles.push(f);
  }
}
if (missingFiles.length > 0) {
  throw new Error(`Missing or empty baked product WebPs:\n${missingFiles.join('\n')}`);
}

const COLLECTIONS_DATA = collections;
for (const c of COLLECTIONS_DATA) {
  const group = products.filter((p) => p.collection === c.id);
  const minPrice = Math.min(...group.map((p) => p.price_aed));
  if (c.from_aed !== minPrice) {
    throw new Error(`Collection ${c.id} from_aed (${c.from_aed}) !== min product price (${minPrice})`);
  }
}

// 4. Deterministic Sitemap Generation (sorted URLs, deterministic lastmod from data mtimes)
const domain = site.brand?.domain?.startsWith('http')
  ? site.brand.domain
  : `https://${site.brand?.domain?.toLowerCase() || 'kacrystal.com'}`;
const dataMtimes = ['site.json', 'collections.json', 'products.json', 'addons.json', 'packages.json']
  .filter((f) => fs.existsSync(path.join(DATA_DIR, f)))
  .map((f) => fs.statSync(path.join(DATA_DIR, f)).mtimeMs);
const lastmod = new Date(Math.max(...dataMtimes)).toISOString().slice(0, 10);

const staticRoutes = [
  '/',
  '/collections/',
  ...collections.map((c) => `/collections/?c=${c.slug}`),
  ...products.map((p) => `/collections/${p.collection}/${p.slug}/`),
  '/studio/',
  '/corporate/',
  '/craft/',
  '/about/',
  '/contact/',
  '/faq/',
  '/privacy/',
  '/terms/',
  '/returns/',
].sort();

const xmlEscape = (str) =>
  str.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

const sitemapXml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...staticRoutes.map(
    (route) =>
      `  <url>\n    <loc>${xmlEscape(`${domain}${route}`)}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
  ),
  '</urlset>',
  '',
].join('\n');

fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

console.log(`Validated ${collections.length} collections, ${products.length} products, ${addons.length} add-ons.`);
console.log(`Verified 76 WebP files in public/assets/products/ and wrote ${staticRoutes.length} URLs (lastmod ${lastmod}) to public/sitemap.xml.`);
console.table(
  collections.map((c) => {
    const group = products.filter((p) => p.collection === c.id);
    const prices = group.map((p) => p.price_aed);
    return {
      collection: c.id,
      name_ar: c.name_ar,
      count: group.length,
      min_aed: Math.min(...prices),
      max_aed: Math.max(...prices),
    };
  })
);
