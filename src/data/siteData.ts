import siteJson from '../../data/site.json';
import collectionsJson from '../../data/collections.json';
import productsJson from '../../data/products.json';
import addonsJson from '../../data/addons.json';
import packagesJson from '../../data/packages.json';

export type CollectionId = 'car' | 'key' | 'blocks' | 'heart' | 'led' | 'corporate';
export type CropFocus = 'right' | 'center' | 'left';

export interface CollectionItem {
  id: CollectionId;
  slug: CollectionId;
  name_ar: string;
  name_en: string;
  meaning_ar: string;
  meaning_en: string;
  shape: string;
  hero_image: string;
  crop: CropFocus;
  accent: string;
  from_aed: number;
}

export interface ProductItem {
  id: string;
  slug: string;
  collection: CollectionId;
  name_ar: string;
  name_en: string;
  size: string;
  price_aed: number;
  led: boolean;
  badge_ar?: string;
  bullets_ar: string[];
  bullets_en: string[];
  image: string;
  crop: CropFocus;
  note_ar?: string;
}

export interface AddonItem {
  id: string;
  name_ar: string;
  name_en: string;
  desc_ar: string;
  price_aed: number;
  collections: CollectionId[];
}

export interface DuplicateLadderItem {
  copies: string;
  discount?: string;
  note_ar: string;
}

export interface PackageTier {
  id: 'essential' | 'signature' | 'bespoke';
  name_ar: string;
  name_en: string;
  for_ar: string;
  pieces: string;
  from_aed: number | null;
  per_piece_aed: number | null;
  includes_ar: string[];
  includes_en: string[];
  accent: string;
  featured?: boolean;
}

export interface QuoteShapeItem {
  id: string;
  label: string;
  basePerPiece: number;
}

export interface OccasionItem {
  id: string;
  ar: string;
}

/**
 * Slugs that have real 1200px master renders (`<angle>-1200.webp`) committed
 * under `public/assets/products/<slug>/`.
 *
 * The current bake committed in the repo ships 600x750 renders only — zero
 * `*-1200.webp` files exist. Advertising masters that are not on disk broke
 * the product `srcset` (404 on the 1200w candidate) and left `og:image`
 * pointing at a missing file. Until real masters are baked, this set stays
 * empty and consumers fall back to the 600px render. The route/data test
 * asserts that every slug listed here has all four master files on disk.
 */
export const PRIORITY_A_SLUGS = new Set<string>([]);

/**
 * Logical scene keys (kept stable for callers) -> optimised public WebP paths.
 * Scenes are generated from `public/assets/aistudio/*.png` by
 * `tools/build-scenes.mjs` (2048x1152, ~30 MB PNG -> ~1.4 MB WebP total).
 */
export const SCENE_ASSETS: Record<string, string> = {
  'assets/scenes/S01_Cover.png': '/assets/scenes/S01_Cover.webp',
  'assets/scenes/S02_BigIdea.png': '/assets/scenes/S02_BigIdea.webp',
  'assets/scenes/S03_Atelier.png': '/assets/scenes/S03_Atelier.webp',
  'assets/scenes/S04_Opportunity.png': '/assets/scenes/S04_Opportunity.webp',
  'assets/scenes/S05_Universe.png': '/assets/scenes/S05_Universe.webp',
  'assets/scenes/S06_Craft.png': '/assets/scenes/S06_Craft.webp',
  'assets/scenes/S07_Collections.png': '/assets/scenes/S07_Collections.webp',
  'assets/scenes/S08_HeroPiece.png': '/assets/scenes/S08_HeroPiece.webp',
  'assets/scenes/S09_Ecosystem.png': '/assets/scenes/S09_Ecosystem.webp',
  'assets/scenes/S11_ARPreview.png': '/assets/scenes/S11_ARPreview.webp',
  'assets/scenes/S12_Journey.png': '/assets/scenes/S12_Journey.webp',
  'assets/scenes/S14_GiftBuilder.png': '/assets/scenes/S14_GiftBuilder.webp',
  'assets/textures/closing-fade.webp': '/assets/textures/closing-fade.webp',
  'assets/textures/big-idea-fade.webp': '/assets/textures/big-idea-fade.webp',
  'assets/textures/evolution-seam.webp': '/assets/textures/evolution-seam.webp',
};

const BASE_PREFIX =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL
    ? import.meta.env.BASE_URL.replace(/\/+$/, '')
    : '';

export function withBase(assetPath: string): string {
  if (!assetPath) return assetPath;
  if (/^https?:\/\//i.test(assetPath)) return assetPath;
  const clean = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  return `${BASE_PREFIX}${clean}`;
}

export function resolveSceneAsset(key: string): string {
  if (SCENE_ASSETS[key]) return withBase(SCENE_ASSETS[key]);
  if (key.startsWith('/')) return withBase(key);
  if (key.startsWith('assets/')) return withBase(`/${key}`);
  return key;
}

export function cropToObjectPosition(crop: CropFocus): string {
  if (crop === 'right') return 'right center';
  if (crop === 'left') return 'left center';
  return 'center center';
}

export const PRODUCT_SAMPLE_SLUG = 'led-crystal-facet-130';

export function getSampleFramePaths(): string[] {
  return Array.from({ length: 8 }, (_, i) => withBase(`/assets/products/sample/0${i}.webp`));
}

export function getProductAnglePaths(slug: string): {
  a: string;
  b: string;
  c: string;
  d: string;
  list: string[];
  hasMaster: boolean;
  masters: string[];
  srcSets: (string | undefined)[];
} {
  const angles = ['a', 'b', 'c', 'd'] as const;
  const list = angles.map((ang) => withBase(`/assets/products/${slug}/${ang}.webp`));
  const hasMaster = PRIORITY_A_SLUGS.has(slug);
  const masters = hasMaster
    ? angles.map((ang) => withBase(`/assets/products/${slug}/${ang}-1200.webp`))
    : [];
  const srcSets = hasMaster
    ? angles.map((ang, idx) => `${list[idx]} 600w, ${masters[idx]} 1200w`)
    : angles.map(() => undefined);
  return { a: list[0], b: list[1], c: list[2], d: list[3], list, hasMaster, masters, srcSets };
}

export const SITE_INFO = siteJson;
export const COLLECTIONS: CollectionItem[] = collectionsJson as CollectionItem[];
export const PRODUCTS: ProductItem[] = productsJson.items as ProductItem[];
export const PRODUCTS_META = productsJson._meta;
export const ADDONS: AddonItem[] = addonsJson.items as AddonItem[];
export const ADDONS_META = addonsJson._meta;
export const DUPLICATE_LADDER: DuplicateLadderItem[] = addonsJson.duplicate_ladder as DuplicateLadderItem[];

export const PACKAGES_META = packagesJson._meta;

export const PACKAGES: {
  tiers: PackageTier[];
  quote_shapes: QuoteShapeItem[];
  occasions: OccasionItem[];
} = packagesJson as {
  tiers: PackageTier[];
  quote_shapes: QuoteShapeItem[];
  occasions: OccasionItem[];
};
