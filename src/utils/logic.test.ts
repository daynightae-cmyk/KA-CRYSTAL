import test from 'node:test';
import assert from 'node:assert/strict';
import { ADDONS, COLLECTIONS, DUPLICATE_LADDER, PRODUCTS } from '../data/siteData';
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

test('filterAndSortProducts filters by collection and sorts numerically', () => {
  const allAsc = filterAndSortProducts(PRODUCTS, 'all', 'price-asc');
  assert.equal(allAsc.length, 17);
  assert.equal(allAsc[0].price_aed, 149);
  assert.equal(allAsc[allAsc.length - 1].price_aed, 1599);

  const ledOnly = filterAndSortProducts(PRODUCTS, 'led', 'price-desc');
  assert.equal(ledOnly.length, 3);
  assert.ok(ledOnly[0].price_aed >= ledOnly[1].price_aed);

  const bySize = filterAndSortProducts(PRODUCTS, 'blocks', 'size');
  assert.equal(parseSizeMm(bySize[0].size), 150);
  assert.equal(parseSizeMm(bySize[bySize.length - 1].size), 50);
});

test('block size ladder lookups match market-anchored JSON prices', () => {
  assert.equal(computeBlockPriceForMm(PRODUCTS, 50), 299);
  assert.equal(computeBlockPriceForMm(PRODUCTS, 100), 549);
  assert.equal(computeBlockPriceForMm(PRODUCTS, 130), 749);
  assert.equal(computeBlockPriceForMm(PRODUCTS, 150), 949);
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

test('add-ons filter per collection and buildProductInquiryMailto lists selected add-ons without fake totals', () => {
  const carAddons = filterAddonsForCollection(ADDONS, 'car');
  assert.ok(!carAddons.some((a) => a.id === 'led-rotating-base'));
  assert.ok(carAddons.some((a) => a.id === 'text-engraving'));

  const ledAddons = filterAddonsForCollection(ADDONS, 'led');
  assert.equal(ledAddons.length, 6);
  assert.equal(DUPLICATE_LADDER.length, 2);

  const href = buildProductInquiryMailto(
    'قطعة LED متعددة الأوجه',
    'https://kacrystal.com/collections/led/led-crystal-facet-130/',
    ['قاعدة دوّارة مضيئة (+220 د.إ)', 'بطاقة إهداء معدنية (+92 د.إ)']
  );
  const decoded = decodeURIComponent(href);
  assert.ok(href.startsWith('mailto:admin@kacrystal.com?subject='));
  assert.ok(decoded.includes('قاعدة دوّارة مضيئة'));
  assert.ok(decoded.includes('بطاقة إهداء معدنية'));
});

test('canonical JSON catalog contains zero forbidden commercial words', () => {
  const forbidden = ['خصم', 'عرض', 'شحن مجاني', 'الأكثر مبيعًا', 'تقييم', 'تم الشراء', 'أضف إلى السلة', 'ادفع الآن', 'متوفر', 'غير متوفر'];
  const serialized = JSON.stringify({ COLLECTIONS, PRODUCTS, ADDONS, DUPLICATE_LADDER });
  for (const word of forbidden) {
    assert.ok(!serialized.includes(word), `Forbidden word detected in catalog data: ${word}`);
  }
});

test('calculateCorporateQuote computes indicative ranges and bespoke threshold', () => {
  const q25 = calculateCorporateQuote({
    quantity: 25,
    basePerPieceAed: 356,
    brandedPackaging: false,
  });
  assert.equal(q25.isBespoke, false);
  assert.equal(q25.factor, 1);
  assert.ok(q25.minAed !== null && q25.maxAed !== null && q25.minAed < q25.maxAed);

  const q100Branded = calculateCorporateQuote({
    quantity: 100,
    basePerPieceAed: 290,
    brandedPackaging: true,
  });
  assert.equal(q100Branded.isBespoke, false);
  assert.equal(q100Branded.factor, 0.88);
  assert.ok(q100Branded.formattedRange.includes('د.إ'));

  const q300 = calculateCorporateQuote({
    quantity: 300,
    basePerPieceAed: 290,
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
