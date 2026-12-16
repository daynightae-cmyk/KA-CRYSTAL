import test from 'node:test';
import assert from 'node:assert/strict';
import { COLLECTIONS, PRODUCTS } from '../data/siteData';
import {
  filterCatalog,
  normalizeSearchText,
  productMatchesTokens,
  rankCatalogMatches,
  tokenizeSearchQuery,
} from './catalogSearch';
import { filterAndSortProducts } from './logic';

test('normalizeSearchText unifies Arabic variants, digits and case', () => {
  assert.equal(normalizeSearchText('  مَكْعَبٌ  '), 'مكعب');
  assert.equal(normalizeSearchText('ألماسي'), normalizeSearchText('الماسي'));
  assert.equal(normalizeSearchText('إضاءة'), normalizeSearchText('اضاءه'));
  assert.equal(normalizeSearchText('ذكرى'), normalizeSearchText('ذكري'));
  assert.equal(normalizeSearchText('CRYSTAL   Block'), 'crystal block');
  assert.equal(normalizeSearchText('١٣٠ مم'), '130 مم');
  assert.equal(normalizeSearchText(''), '');
});

test('tokenizeSearchQuery splits on whitespace after normalisation', () => {
  assert.deepEqual(tokenizeSearchQuery('  مكعب   ١٣٠ '), ['مكعب', '130']);
  assert.deepEqual(tokenizeSearchQuery('   '), []);
});

test('Arabic query finds products by name with or without hamza/diacritics', () => {
  const byPlain = filterCatalog(PRODUCTS, COLLECTIONS, {
    collection: 'all',
    sort: 'latest',
    query: 'مكعب',
  });
  const blocks = byPlain.filter((p) => p.collection === 'blocks');
  assert.equal(blocks.length, 4, 'Expected the four crystal blocks to match "مكعب".');

  // Leading definite article "ال" is stripped from tokens: "المكعب" == "مكعب".
  const byDefinite = filterCatalog(PRODUCTS, COLLECTIONS, {
    collection: 'all',
    sort: 'latest',
    query: 'المكعب',
  });
  assert.deepEqual(
    byDefinite.map((p) => p.id),
    byPlain.map((p) => p.id)
  );
});

test('multi-token query narrows to the exact size match', () => {
  const hits = filterCatalog(PRODUCTS, COLLECTIONS, {
    collection: 'all',
    sort: 'latest',
    query: 'مكعب 130',
  });
  assert.ok(hits.length >= 1);
  assert.equal(hits[0].id, 'block-130');
  assert.ok(hits.every((p) => p.collection === 'blocks'));
});

test('search matches English names, collection names and sizes', () => {
  const english = filterCatalog(PRODUCTS, COLLECTIONS, {
    collection: 'all',
    sort: 'latest',
    query: 'keychain',
  });
  assert.ok(english.some((p) => p.id === 'key-mini'));
  assert.ok(english.some((p) => p.id === 'key-led'));

  const illuminated = filterCatalog(PRODUCTS, COLLECTIONS, {
    collection: 'all',
    sort: 'latest',
    query: 'المضيئة',
  });
  assert.ok(illuminated.length >= 3);
  assert.ok(illuminated.some((p) => p.id === 'led-facet-130'));
  // Matches the LED collection plus any illuminated product (led: true), e.g. key-led.
  assert.ok(illuminated.every((p) => p.collection === 'led' || p.led));

  const bySize = filterCatalog(PRODUCTS, COLLECTIONS, {
    collection: 'all',
    sort: 'latest',
    query: '45 × 30',
  });
  assert.deepEqual(
    bySize.map((p) => p.id),
    ['key-mini']
  );
});

test('query combines with collection filter and sort order', () => {
  const scoped = filterCatalog(PRODUCTS, COLLECTIONS, {
    collection: 'car',
    sort: 'price-desc',
    query: 'سيارة',
  });
  assert.equal(scoped.length, 3);
  assert.ok(scoped.every((p) => p.collection === 'car'));
  const prices = scoped.map((p) => p.price_aed);
  assert.deepEqual(prices, [...prices].sort((a, b) => b - a));
});

test('empty or whitespace query is identical to filterAndSortProducts', () => {
  for (const query of ['', '   ']) {
    for (const collection of ['all', 'blocks', 'led'] as const) {
      assert.deepEqual(
        filterCatalog(PRODUCTS, COLLECTIONS, { collection, sort: 'price-asc', query }),
        filterAndSortProducts(PRODUCTS, collection, 'price-asc')
      );
    }
  }
});

test('unknown query returns no products', () => {
  assert.deepEqual(
    filterCatalog(PRODUCTS, COLLECTIONS, { collection: 'all', sort: 'latest', query: 'zzzz-لا-يوجد' }),
    []
  );
  assert.deepEqual(rankCatalogMatches(PRODUCTS, COLLECTIONS, 'zzzz-لا-يوجد'), []);
});

test('rankCatalogMatches ranks name matches first and respects the limit', () => {
  const hits = rankCatalogMatches(PRODUCTS, COLLECTIONS, 'قلب', 5);
  assert.ok(hits.length >= 1 && hits.length <= 5);
  assert.equal(hits[0].collection?.id, 'heart');
  assert.equal(hits[0].product.id, 'heart-80', 'The heart-80 name starts with the query.');

  const ledHits = rankCatalogMatches(PRODUCTS, COLLECTIONS, 'led', 20);
  assert.ok(ledHits.length >= 3);
  for (let i = 1; i < ledHits.length; i++) {
    assert.ok(ledHits[i - 1].score >= ledHits[i].score, 'Scores must be non-increasing.');
  }

  // A query that matches nothing, or is empty, returns [].
  assert.deepEqual(rankCatalogMatches(PRODUCTS, COLLECTIONS, '   '), []);
});

test('productMatchesTokens requires every token (AND semantics)', () => {
  const block130 = PRODUCTS.find((p) => p.id === 'block-130');
  assert.ok(block130);
  const blocks = COLLECTIONS.find((c) => c.id === 'blocks');
  assert.equal(productMatchesTokens(block130!, blocks, ['مكعب', '130']), true);
  assert.equal(productMatchesTokens(block130!, blocks, ['مكعب', 'قلب']), false);
  assert.equal(productMatchesTokens(block130!, blocks, []), true);
});
