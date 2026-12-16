import test from 'node:test';
import assert from 'node:assert/strict';
import { ADDONS, DUPLICATE_LADDER, PRODUCTS } from '../data/siteData';
import {
  baseOptionsForProduct,
  calculateStudioPrice,
  clampCopies,
  duplicateDiscountForCopies,
  isBaseAddon,
  parseDiscountPercent,
  studioAddonsForProduct,
} from './studioPricing';

function product(id: string) {
  const found = PRODUCTS.find((p) => p.id === id);
  assert.ok(found, `Missing product ${id}`);
  return found!;
}

test('base add-ons are excluded from the add-on checklist', () => {
  const block = product('block-130');
  const addons = studioAddonsForProduct(block);
  assert.ok(addons.length >= 3);
  assert.ok(addons.every((a) => !isBaseAddon(a.id)));
  assert.ok(addons.some((a) => a.id === 'text-engraving'));

  // The key collection is not listed on bases or dual-plane add-ons.
  const key = product('key-mini');
  const keyAddons = studioAddonsForProduct(key);
  assert.ok(keyAddons.some((a) => a.id === 'text-engraving'));
  assert.ok(!keyAddons.some((a) => a.id === 'dual-face-engraving'));
  assert.ok(!keyAddons.some((a) => isBaseAddon(a.id)));

  // Car supports dual-plane but no base add-ons (bases are not listed on car).
  const carAddons = studioAddonsForProduct(product('car-mini'));
  assert.ok(carAddons.some((a) => a.id === 'dual-face-engraving'));
  assert.ok(!carAddons.some((a) => isBaseAddon(a.id)));
});

test('baseOptionsForProduct respects LED inclusion and collection scope', () => {
  const block = product('block-130');
  const blockBases = baseOptionsForProduct(block);
  assert.deepEqual(
    blockBases.map((b) => b.id),
    ['none', 'led-rotating-base', 'luxury-wood-base']
  );
  const ledBase = ADDONS.find((a) => a.id === 'led-rotating-base')!;
  const woodBase = ADDONS.find((a) => a.id === 'luxury-wood-base')!;
  assert.equal(blockBases[0].price_aed, 0);
  assert.equal(blockBases[1].price_aed, ledBase.price_aed);
  assert.equal(blockBases[2].price_aed, woodBase.price_aed);

  // LED products already include a lit base: the rotating LED base is not resold.
  const led = product('led-cube-100');
  const ledBases = baseOptionsForProduct(led);
  assert.equal(ledBases[0].id, 'none');
  assert.ok(ledBases[0].label.includes('LED'));
  assert.ok(!ledBases.some((b) => b.id === 'led-rotating-base'));
  assert.ok(ledBases.some((b) => b.id === 'luxury-wood-base'));

  // Car / key collections do not list base add-ons at all.
  assert.deepEqual(baseOptionsForProduct(product('car-mini')).map((b) => b.id), ['none']);
  assert.deepEqual(baseOptionsForProduct(product('key-mini')).map((b) => b.id), ['none']);
});

test('duplicate ladder percentages match the data file for every tier', () => {
  assert.equal(parseDiscountPercent('5%'), 0.05);
  assert.equal(parseDiscountPercent('12%'), 0.12);
  assert.equal(parseDiscountPercent(''), 0);
  assert.equal(parseDiscountPercent(undefined as unknown as string), 0);

  assert.equal(duplicateDiscountForCopies(1).rate, 0);
  assert.equal(duplicateDiscountForCopies(2).rate, 0.05);
  assert.equal(duplicateDiscountForCopies(4).rate, 0.05);
  assert.equal(duplicateDiscountForCopies(5).rate, 0.12);
  assert.equal(duplicateDiscountForCopies(10).rate, 0.12);
  assert.equal(duplicateDiscountForCopies(11).rate, 0.2);
  assert.equal(duplicateDiscountForCopies(24).rate, 0.2);
  assert.equal(duplicateDiscountForCopies(25).rate, 0.28);
  assert.equal(duplicateDiscountForCopies(30).rate, 0.28);

  // Every tier in the data must be reachable and carry its own percentage.
  for (const tier of DUPLICATE_LADDER) {
    const nums = (tier.copies.match(/\d+/g) ?? []).map(Number);
    const sample = /\+/.test(tier.copies) ? nums[0] + 5 : nums[0];
    assert.equal(
      duplicateDiscountForCopies(sample).rate,
      parseDiscountPercent(tier.discount),
      `Tier ${tier.copies} is not reachable with its percentage`
    );
  }
});

test('clampCopies keeps copies in 1..30 and rounds', () => {
  assert.equal(clampCopies(0), 1);
  assert.equal(clampCopies(-5), 1);
  assert.equal(clampCopies(1.4), 1);
  assert.equal(clampCopies(7.6), 8);
  assert.equal(clampCopies(30), 30);
  assert.equal(clampCopies(999), 30);
  assert.equal(clampCopies(Number.NaN), 1);
});

test('calculateStudioPrice sums product + base + applicable add-ons and applies ladder', () => {
  const block = product('block-130'); // 749
  const single = calculateStudioPrice({
    product: block,
    base: 'none',
    addonIds: [],
    copies: 1,
  });
  assert.equal(single.productAed, 749);
  assert.equal(single.baseAed, 0);
  assert.equal(single.addonsAed, 0);
  assert.equal(single.unitAed, 749);
  assert.equal(single.subtotalAed, 749);
  assert.equal(single.discountAed, 0);
  assert.equal(single.totalAed, 749);
  assert.equal(single.copies, 1);

  const priced = calculateStudioPrice({
    product: block,
    base: 'led-rotating-base', // 220
    addonIds: ['text-engraving', 'metal-gift-card'], // 37 + 92
    copies: 3,
  });
  assert.equal(priced.baseAed, 220);
  assert.equal(priced.addons.length, 2);
  assert.equal(priced.addonsAed, 129);
  assert.equal(priced.unitAed, 749 + 220 + 129);
  assert.equal(priced.subtotalAed, 1098 * 3);
  assert.equal(priced.discountRate, 0.05);
  assert.equal(priced.discountAed, Math.round(3294 * 0.05));
  assert.equal(priced.totalAed, 3294 - Math.round(3294 * 0.05));

  const bulk = calculateStudioPrice({
    product: block,
    base: 'none',
    addonIds: [],
    copies: 25,
  });
  assert.equal(bulk.discountRate, 0.28);
  assert.equal(bulk.totalAed, 749 * 25 - Math.round(749 * 25 * 0.28));
  assert.ok(bulk.ladderNote.length > 0);
});

test('calculateStudioPrice ignores ineligible, unknown and duplicate options and invalid bases', () => {
  const key = product('key-mini'); // 149, key collection
  const result = calculateStudioPrice({
    product: key,
    base: 'led-rotating-base', // not offered for key -> falls back to none (0)
    addonIds: ['luxury-wood-base', 'dual-face-engraving', 'unknown-id', 'text-engraving', 'text-engraving'],
    copies: 2,
  });
  assert.equal(result.baseId, 'none');
  assert.equal(result.baseAed, 0);
  assert.deepEqual(result.addons.map((a) => a.id), ['text-engraving']);
  assert.equal(result.unitAed, 149 + 37);
  assert.equal(result.subtotalAed, 186 * 2);
  assert.equal(result.discountRate, 0.05);
});

test('calculateStudioPrice is deterministic and never mutates inputs', () => {
  const block = product('block-100');
  const addonIds = ['text-engraving', 'digital-proof'];
  const snapshot = JSON.stringify(addonIds);
  const a = calculateStudioPrice({ product: block, base: 'luxury-wood-base', addonIds, copies: 5 });
  const b = calculateStudioPrice({ product: block, base: 'luxury-wood-base', addonIds, copies: 5 });
  assert.deepEqual(a, b);
  assert.equal(JSON.stringify(addonIds), snapshot);
});
