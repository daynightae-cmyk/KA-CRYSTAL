import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ADDONS, COLLECTIONS, DUPLICATE_LADDER, PACKAGES, PRODUCTS } from '../data/siteData';
import {
  buildCorporateQuoteMailto,
  buildProductInquiryMailto,
  buildStudioOrderMailto,
  calculateCorporateQuote,
  clampOffset,
  computeBlockPriceForMm,
  filterAddonsForCollection,
  filterAndSortProducts,
  kelvinToRgb,
  nearestFrameIndex,
  parseSizeMm,
  pointerFractionToFrameIndex,
  stepFrameIndex,
  validateLeadForm,
  wrapFrameIndex,
} from './logic';

test('filterAndSortProducts filters by collection and sorts dynamically from canonical JSON', () => {
  const expectedMin = Math.min(...PRODUCTS.map((p) => p.price_aed));
  const expectedMax = Math.max(...PRODUCTS.map((p) => p.price_aed));

  const allAsc = filterAndSortProducts(PRODUCTS, 'all', 'price-asc');
  assert.equal(allAsc.length, PRODUCTS.length);
  assert.equal(allAsc[0].price_aed, expectedMin);
  assert.equal(allAsc[allAsc.length - 1].price_aed, expectedMax);

  const ledOnly = filterAndSortProducts(PRODUCTS, 'led', 'price-desc');
  const expectedLedCount = PRODUCTS.filter((p) => p.collection === 'led').length;
  assert.equal(ledOnly.length, expectedLedCount);
  assert.ok(ledOnly[0].price_aed >= ledOnly[1].price_aed);

  const bySize = filterAndSortProducts(PRODUCTS, 'blocks', 'size');
  assert.ok(parseSizeMm(bySize[0].size) >= parseSizeMm(bySize[bySize.length - 1].size));
  assert.equal(parseSizeMm(bySize[0].size), 150);
  assert.equal(parseSizeMm(bySize[bySize.length - 1].size), 50);
});

test('collection from_aed floors match exact minimum product prices in each collection', () => {
  for (const col of COLLECTIONS) {
    const colProducts = PRODUCTS.filter((p) => p.collection === col.id);
    assert.ok(colProducts.length > 0, `Collection ${col.id} must contain at least one product`);
    const minPrice = Math.min(...colProducts.map((p) => p.price_aed));
    assert.equal(
      col.from_aed,
      minPrice,
      `Collection ${col.id} from_aed (${col.from_aed}) differs from min product price (${minPrice})`
    );
  }
});

test('block size ladder lookups match market-anchored JSON prices dynamically', () => {
  const blockSizes = [50, 100, 130, 150];
  for (const mm of blockSizes) {
    const expected = PRODUCTS.find((p) => p.collection === 'blocks' && parseSizeMm(p.size) === mm);
    assert.ok(expected, `Missing block ${mm}mm in products.json`);
    assert.equal(computeBlockPriceForMm(PRODUCTS, mm), expected.price_aed);
  }
});

test('angle viewer frame stepping, wrap-around, and pointer fraction math work accurately', () => {
  assert.equal(wrapFrameIndex(-1, 8), 7);
  assert.equal(wrapFrameIndex(8, 8), 0);
  assert.equal(stepFrameIndex(0, -1, 8), 7);
  assert.equal(stepFrameIndex(7, 1, 8), 0);
  assert.equal(nearestFrameIndex(2.6, 8), 3);
  assert.equal(nearestFrameIndex(7.7, 8), 0);

  assert.equal(pointerFractionToFrameIndex(0.0, 3), 0);
  assert.equal(pointerFractionToFrameIndex(0.32, 3), 0);
  assert.equal(pointerFractionToFrameIndex(0.34, 3), 1);
  assert.equal(pointerFractionToFrameIndex(0.66, 3), 1);
  assert.equal(pointerFractionToFrameIndex(0.67, 3), 2);
  assert.equal(pointerFractionToFrameIndex(1.0, 3), 2);
});

test('add-ons, duplicate ladder percentages, and packages.json follow invariants', () => {
  const carAddons = filterAddonsForCollection(ADDONS, 'car');
  assert.ok(!carAddons.some((a) => a.id === 'led-rotating-base'));
  assert.ok(carAddons.some((a) => a.id === 'text-engraving'));

  const ledAddons = filterAddonsForCollection(ADDONS, 'led');
  assert.equal(ledAddons.length, ADDONS.length);
  assert.equal(DUPLICATE_LADDER.length, 4);
  for (const tier of DUPLICATE_LADDER) {
    assert.ok(tier.discount && tier.discount.endsWith('%'), `Missing percentage on tier ${tier.copies}`);
  }

  assert.equal(PACKAGES.tiers.length, 3);
  assert.ok(PACKAGES.quote_shapes.length >= 3);
  for (const shape of PACKAGES.quote_shapes) {
    assert.ok(Number.isFinite(shape.basePerPiece) && shape.basePerPiece > 0);
  }

  const firstAddon = ADDONS[0];
  const href = buildProductInquiryMailto(
    'قطعة LED متعددة الأوجه',
    'https://kacrystal.com/collections/led/led-crystal-facet-130/',
    [`${firstAddon.name_ar} (+${firstAddon.price_aed} د.إ)`]
  );
  const decoded = decodeURIComponent(href);
  assert.ok(href.startsWith('mailto:admin@kacrystal.com?subject='));
  assert.ok(decoded.includes(firstAddon.name_ar));
});

test('canonical JSON catalog contains zero forbidden commercial words', () => {
  const forbidden = ['خصم', 'عرض', 'شحن مجاني', 'الأكثر مبيعًا', 'تقييم', 'تم الشراء', 'أضف إلى السلة', 'ادفع الآن', 'متوفر', 'غير متوفر'];
  const serialized = JSON.stringify({ COLLECTIONS, PRODUCTS, ADDONS, DUPLICATE_LADDER, PACKAGES });
  for (const word of forbidden) {
    assert.ok(!serialized.includes(word), `Forbidden word detected in catalog data: ${word}`);
  }
});

test('zero hardcoded AED price literals exist in src/pages TSX files', () => {
  const pagesDir = path.resolve(import.meta.dirname, '..', 'pages');
  const files = fs.readdirSync(pagesDir).filter((f) => f.endsWith('.tsx'));
  for (const file of files) {
    const content = fs.readFileSync(path.join(pagesDir, file), 'utf8');
    // Match hardcoded Arabic AED literals like "189 د.إ" or "8,900 د.إ"
    const matches = content.match(/\d[\d,]*\s*د\.إ/g) ?? [];
    assert.equal(
      matches.length,
      0,
      `Hardcoded AED price literal found in src/pages/${file}: ${matches.join(', ')}`
    );
  }
});

test('calculateCorporateQuote computes indicative ranges and bespoke threshold', () => {
  const deskShape = PACKAGES.quote_shapes[0];
  const apexShape = PACKAGES.quote_shapes[1];
  const q25 = calculateCorporateQuote({
    quantity: 25,
    basePerPieceAed: apexShape.basePerPiece,
    brandedPackaging: false,
  });
  assert.equal(q25.isBespoke, false);
  assert.equal(q25.factor, 1);
  assert.ok(q25.minAed !== null && q25.maxAed !== null && q25.minAed < q25.maxAed);

  const q100Branded = calculateCorporateQuote({
    quantity: 100,
    basePerPieceAed: deskShape.basePerPiece,
    brandedPackaging: true,
  });
  assert.equal(q100Branded.isBespoke, false);
  assert.equal(q100Branded.factor, 0.88);
  assert.ok(q100Branded.formattedRange.includes('د.إ'));

  const q300 = calculateCorporateQuote({
    quantity: 300,
    basePerPieceAed: deskShape.basePerPiece,
    brandedPackaging: false,
  });
  assert.equal(q300.isBespoke, true);
  assert.equal(q300.minAed, null);
});

test('kelvinToRgb and clampOffset behave within bounds', () => {
  const warm = kelvinToRgb(2700);
  const cool = kelvinToRgb(6500);
  assert.ok(warm.r > warm.b);
  assert.ok(cool.b >= cool.r);

  assert.equal(clampOffset(999, 1.0, 600), 120);
  assert.equal(clampOffset(-999, 1.0, 600), -120);
  assert.equal(clampOffset(50, 0.6, 600), 0);
});

test('validateLeadForm catches invalid inputs and passes valid ones', () => {
  const bad = validateLeadForm({
    name: 'أ',
    email: 'invalid-email',
    phone: '123',
    message: 'قصير',
  });
  assert.ok(bad.name);
  assert.ok(bad.email);
  assert.ok(bad.phone);
  assert.ok(bad.message);

  const good = validateLeadForm(
    {
      name: 'أحمد الحميدي',
      email: 'ahmed@example.com',
      phone: '+971500000000',
      company: 'KA Crystal',
      message: 'نرغب في طلب عينة للشركة.',
    },
    { requireCompany: true }
  );
  assert.deepEqual(good, {});
});

test('mailto builders encode admin@kacrystal.com and all fields', () => {
  const studio = buildStudioOrderMailto({
    occasion: 'ذكرى زواج',
    shape: 'heart',
    productName: 'قلب كريستال 80 مم',
    productSize: '80 × 70 × 40 mm',
    depth: 55,
    zoom: 1.25,
    kelvin: 3200,
    message: 'للحب الذي يبقى',
  });
  assert.ok(studio.href.startsWith('mailto:admin@kacrystal.com?subject='));
  assert.ok(studio.bodyText.includes('قلب'));
  assert.ok(studio.bodyText.includes('3200K'));

  const detailed = buildStudioOrderMailto({
    occasion: 'ذكرى زواج',
    shape: 'heart',
    productName: 'قلب كريستال 80 مم',
    productSize: '80 × 70 × 40 mm',
    productSku: 'heart-80',
    baseLabel: 'قاعدة دوّارة مضيئة',
    addonLabels: ['نقش نص إضافي', 'بطاقة إهداء معدنية'],
    copies: 5,
    totalAed: 2625,
    approved: true,
    depth: 55,
    zoom: 1,
    kelvin: 3200,
    message: '',
  });
  assert.ok(detailed.bodyText.includes('SKU): heart-80'));
  assert.ok(detailed.bodyText.includes('قاعدة دوّارة مضيئة'));
  assert.ok(detailed.bodyText.includes('نقش نص إضافي، بطاقة إهداء معدنية'));
  assert.ok(detailed.bodyText.includes('عدد النسخ: 5'));
  assert.ok(detailed.bodyText.includes('2,625 د.إ'));
  assert.ok(detailed.bodyText.includes('معتمدة من العميل'));
  assert.ok(detailed.href.startsWith('mailto:admin@kacrystal.com?subject='));

  const corp = buildCorporateQuoteMailto({
    company: 'Emaar Guest',
    name: 'Sara',
    email: 'sara@example.com',
    qty: 100,
    occasion: 'تسليم العقارات',
    tier: 'التوقيع',
    range: '≈ 23,000 – 28,100 د.إ',
    notes: 'تغليف خاص',
  });
  assert.ok(corp.href.startsWith('mailto:admin@kacrystal.com?subject='));
  assert.ok(corp.bodyText.includes('100'));
});

test('CRYSTAL_MODEL_SPECS covers T3D-01..T3D-10 and maps all studio shapes & products', async () => {
  const { CRYSTAL_MODEL_SPECS, productToModelId, studioShapeToModelId } = await import(
    '../three/crystalModels'
  );
  const specs = Object.values(CRYSTAL_MODEL_SPECS);
  assert.equal(specs.length, 10);
  for (let i = 1; i <= 10; i++) {
    const code = `T3D-${String(i).padStart(2, '0')}`;
    assert.ok(
      specs.some((s) => s.code === code),
      `Missing ${code}`
    );
  }
  assert.equal(studioShapeToModelId('heart'), 'heart');
  assert.equal(studioShapeToModelId('rect'), 'hero-block');
  assert.equal(productToModelId('car-crystal-mini', 'car'), 'car-pendant');
  assert.equal(productToModelId('led-crystal-facet-130', 'led'), 'faceted');
  assert.equal(productToModelId('crystal-block-130', 'blocks'), 'bevel-block');
  assert.equal(productToModelId('corporate-award-apex', 'corporate'), 'apex-award');
});
