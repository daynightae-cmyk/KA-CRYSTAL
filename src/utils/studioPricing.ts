import type { AddonItem, DuplicateLadderItem, ProductItem } from '../data/siteData';
import { ADDONS, DUPLICATE_LADDER } from '../data/siteData';

/**
 * Studio pricing — single source of truth.
 *
 * Every figure here comes from data/*.json (products, add-ons, duplicate
 * ladder). Nothing is hard-coded except the semantic rule that the two base
 * add-ons are presented in the dedicated base control instead of the add-on
 * checklist (so they can never be charged twice).
 */

export type StudioBaseId = 'none' | 'led-rotating-base' | 'luxury-wood-base';

const BASE_ADDON_IDS = new Set<string>(['led-rotating-base', 'luxury-wood-base']);

export interface BaseOption {
  id: StudioBaseId;
  label: string;
  price_aed: number;
}

export interface StudioPriceInput {
  product: ProductItem;
  base: StudioBaseId;
  addonIds: string[];
  copies: number;
  addons?: AddonItem[];
  ladder?: DuplicateLadderItem[];
}

export interface PricedAddon {
  id: string;
  name_ar: string;
  price_aed: number;
}

export interface StudioPriceBreakdown {
  productAed: number;
  baseId: StudioBaseId;
  baseLabel: string;
  baseAed: number;
  addons: PricedAddon[];
  addonsAed: number;
  unitAed: number;
  copies: number;
  subtotalAed: number;
  discountRate: number;
  discountLabel: string;
  discountAed: number;
  totalAed: number;
  ladderNote: string;
}

export function isBaseAddon(id: string): boolean {
  return BASE_ADDON_IDS.has(id);
}

export function clampCopies(copies: number): number {
  const n = Math.round(Number.isFinite(copies) ? copies : 1);
  return Math.max(1, Math.min(30, n));
}

/**
 * Base choices valid for a specific product:
 * - LED products already include a lit base, so the rotating LED add-on base
 *   is not offered again (it would be a double sale); the wood base remains
 *   available as a premium housing where the collection allows it.
 * - Collections not listed on a base add-on never see that base.
 */
export function baseOptionsForProduct(
  product: Pick<ProductItem, 'collection' | 'led'>,
  addons: AddonItem[] = ADDONS
): BaseOption[] {
  const options: BaseOption[] = [
    {
      id: 'none',
      label: product.led ? 'قاعدة LED المدمجة (ضمن القطعة)' : 'بدون قاعدة',
      price_aed: 0,
    },
  ];
  for (const addon of addons) {
    if (!isBaseAddon(addon.id)) continue;
    if (!addon.collections.includes(product.collection)) continue;
    if (product.led && addon.id === 'led-rotating-base') continue;
    options.push({ id: addon.id as StudioBaseId, label: addon.name_ar, price_aed: addon.price_aed });
  }
  return options;
}

/**
 * Add-ons applicable to the product's collection, excluding the base add-ons
 * (those are chosen in the base control).
 */
export function studioAddonsForProduct(
  product: Pick<ProductItem, 'collection'>,
  addons: AddonItem[] = ADDONS
): AddonItem[] {
  return addons.filter(
    (addon) => addon.collections.includes(product.collection) && !isBaseAddon(addon.id)
  );
}

/** Parses "5%" / "12%" into 0.05 / 0.12. Missing or malformed discount -> 0. */
export function parseDiscountPercent(text?: string): number {
  if (!text) return 0;
  const match = text.match(/(\d+(?:\.\d+)?)\s*%/);
  if (!match) return 0;
  return Number(match[1]) / 100;
}

interface ParsedLadderTier {
  min: number;
  max: number | null;
  rate: number;
}

function parseLadderTier(tier: DuplicateLadderItem): ParsedLadderTier | null {
  const raw = (tier.copies || '').replace(/[٠-٩]/g, (d) =>
    String(d.charCodeAt(0) - 0x0660)
  );
  const numbers = (raw.match(/\d+/g) ?? []).map(Number);
  if (numbers.length === 0) return null;
  const min = numbers[0];
  const isOpenEnded = /\+/.test(raw) || numbers.length === 1;
  const max = isOpenEnded ? null : numbers[1] ?? numbers[0];
  return { min, max, rate: parseDiscountPercent(tier.discount) };
}

/**
 * Duplicate-copy discount derived from the `duplicate_ladder` data in
 * addons.json. Copies below the first tier pay the full unit price.
 */
export function duplicateDiscountForCopies(
  copies: number,
  ladder: DuplicateLadderItem[] = DUPLICATE_LADDER
): { rate: number; label: string; note: string } {
  const count = clampCopies(copies);
  for (const tier of ladder) {
    const parsed = parseLadderTier(tier);
    if (!parsed) continue;
    if (count >= parsed.min && (parsed.max === null || count <= parsed.max)) {
      return {
        rate: parsed.rate,
        label: tier.discount ?? '',
        note: tier.note_ar ?? '',
      };
    }
  }
  return { rate: 0, label: '', note: '' };
}

export function formatAed(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} د.إ`;
}

/**
 * Calculates the indicative studio estimate. Prices are indicative and are
 * confirmed on order; VAT (5%) is not included.
 */
export function calculateStudioPrice(input: StudioPriceInput): StudioPriceBreakdown {
  const addonsPool = input.addons ?? ADDONS;
  const ladder = input.ladder ?? DUPLICATE_LADDER;
  const product = input.product;

  const baseOptions = baseOptionsForProduct(product, addonsPool);
  const baseOption =
    baseOptions.find((option) => option.id === input.base) ?? baseOptions[0];

  const eligible = studioAddonsForProduct(product, addonsPool);
  const eligibleById = new Map(eligible.map((addon) => [addon.id, addon]));
  const addons: PricedAddon[] = [];
  for (const id of input.addonIds) {
    const addon = eligibleById.get(id);
    if (!addon) continue;
    if (addons.some((a) => a.id === addon.id)) continue;
    addons.push({ id: addon.id, name_ar: addon.name_ar, price_aed: addon.price_aed });
  }
  const addonsAed = addons.reduce((sum, addon) => sum + addon.price_aed, 0);

  const copies = clampCopies(input.copies);
  const unitAed = product.price_aed + baseOption.price_aed + addonsAed;
  const subtotalAed = unitAed * copies;
  const discount = duplicateDiscountForCopies(copies, ladder);
  const discountAed = Math.round(subtotalAed * discount.rate);
  const totalAed = subtotalAed - discountAed;

  return {
    productAed: product.price_aed,
    baseId: baseOption.id,
    baseLabel: baseOption.label,
    baseAed: baseOption.price_aed,
    addons,
    addonsAed,
    unitAed,
    copies,
    subtotalAed,
    discountRate: discount.rate,
    discountLabel: discount.label,
    discountAed,
    totalAed,
    ladderNote: discount.note,
  };
}
