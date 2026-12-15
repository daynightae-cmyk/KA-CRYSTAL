import siteJson from '../../data/site.json';
import collectionsJson from '../../data/collections.json';
import productsJson from '../../data/products.json';
import addonsJson from '../../data/addons.json';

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

export interface OccasionItem {
  id: string;
  ar: string;
}

export const SCENE_ASSETS: Record<string, string> = {
  'assets/scenes/S01_Cover.png': '/assets/aistudio/S01_Cover_244b6a54.png',
  'assets/scenes/S02_BigIdea.png': '/assets/aistudio/S02_BigIdea_cd58befb.png',
  'assets/scenes/S03_Atelier.png': '/assets/aistudio/S03_Atelier_6175cb61.png',
  'assets/scenes/S04_Opportunity.png': '/assets/aistudio/S04_Opportunity_addb1175.png',
  'assets/scenes/S05_Universe.png': '/assets/aistudio/S05_Universe_5b97a7db.png',
  'assets/scenes/S06_Craft.png': '/assets/aistudio/S06_Craft_f49242e2.png',
  'assets/scenes/S07_Collections.png': '/assets/aistudio/S07_Collections_9a266df4.png',
  'assets/scenes/S08_HeroPiece.png': '/assets/aistudio/S08_HeroPiece_faa9770f.png',
  'assets/scenes/S09_Ecosystem.png': '/assets/aistudio/S09_Ecosystem_b361dac4.png',
  'assets/scenes/S11_ARPreview.png': '/assets/aistudio/S11_ARPreview_2566dbfc.png',
  'assets/scenes/S12_Journey.png': '/assets/aistudio/S12_Journey_7179530c.png',
  'assets/scenes/S14_GiftBuilder.png': '/assets/aistudio/S14_GiftBuilder_00b5396f.png',
  'assets/textures/closing-fade.webp': '/assets/aistudio/closing-fade-8a6ed63b106f_8a6ed63b.webp',
  'assets/textures/big-idea-fade.webp': '/assets/aistudio/big-idea-fade-bb6afe74e8f3_bb6afe74.webp',
  'assets/textures/evolution-seam.webp': '/assets/aistudio/evolution-seam-c20334d380ae_c20334d3.webp',
};

export function resolveSceneAsset(key: string): string {
  if (SCENE_ASSETS[key]) return SCENE_ASSETS[key];
  if (key.startsWith('/')) return key;
  if (key.startsWith('assets/')) return `/${key}`;
  return key;
}

export function cropToObjectPosition(crop: CropFocus): string {
  if (crop === 'right') return 'right center';
  if (crop === 'left') return 'left center';
  return 'center center';
}

export const PRODUCT_SAMPLE_SLUG = 'led-crystal-facet-130';

export function getSampleFramePaths(): string[] {
  return Array.from({ length: 8 }, (_, i) => `/assets/products/sample/0${i}.webp`);
}

export function getProductAnglePaths(slug: string): {
  a: string;
  b: string;
  c: string;
  d: string;
  list: string[];
} {
  const a = `/assets/products/${slug}/a.webp`;
  const b = `/assets/products/${slug}/b.webp`;
  const c = `/assets/products/${slug}/c.webp`;
  const d = `/assets/products/${slug}/d.webp`;
  return { a, b, c, d, list: [a, b, c, d] };
}

export const SITE_INFO = siteJson;
export const COLLECTIONS: CollectionItem[] = collectionsJson as CollectionItem[];
export const PRODUCTS: ProductItem[] = productsJson.items as ProductItem[];
export const PRODUCTS_META = productsJson._meta;
export const ADDONS: AddonItem[] = addonsJson.items as AddonItem[];
export const ADDONS_META = addonsJson._meta;
export const DUPLICATE_LADDER: DuplicateLadderItem[] = addonsJson.duplicate_ladder as DuplicateLadderItem[];

export const PACKAGES: { tiers: PackageTier[]; occasions: OccasionItem[] } = {
  tiers: [
    {
      id: 'essential',
      name_ar: 'الأساسية',
      name_en: 'Essential',
      for_ar: 'فِرق صغيرة، جوائز داخلية، هدايا موظفين.',
      pieces: '25 – 50 قطعة',
      from_aed: 8900,
      per_piece_aed: 356,
      includes_ar: [
        'شكل واحد لكل الطلب',
        'نقش اسم لكل قطعة',
        'تغليف أسود قياسي',
        'تسليم على دفعة واحدة',
      ],
      includes_en: [
        'One shape for the whole order',
        'Per-piece name engraving',
        'Standard black packaging',
        'Single delivery',
      ],
      accent: '#E8EDF2',
    },
    {
      id: 'signature',
      name_ar: 'التوقيع',
      name_en: 'Signature',
      for_ar: 'شركات، فنادق، مناسبات، تسليم عقارات.',
      pieces: '100 – 250 قطعة',
      from_aed: 29000,
      per_piece_aed: 290,
      includes_ar: [
        'شكلان أو ثلاثة',
        'نقش شعار الشركة',
        'تغليف بهوية الشركة',
        'مدير حساب مخصص',
        'تسليم على دفعات حسب الجدول',
      ],
      includes_en: [
        'Two or three shapes',
        'Company mark engraving',
        'Branded packaging',
        'Dedicated account manager',
        'Scheduled staggered delivery',
      ],
      accent: '#C8A96A',
      featured: true,
    },
    {
      id: 'bespoke',
      name_ar: 'تصميم خاص',
      name_en: 'Bespoke',
      for_ar: 'علامات فاخرة، حملات، جلسات إهداء كبرى.',
      pieces: '250+ قطعة أو مشروع خاص',
      from_aed: null,
      per_piece_aed: null,
      includes_ar: [
        'تصميم شكل حصري للعلامة',
        'مواد وتغليف مخصص',
        'معاينة عيّنة قبل الإنتاج',
        'خطة تسليم وتوزيع',
      ],
      includes_en: [
        'Exclusive shape design',
        'Custom materials & packaging',
        'Physical sample before production',
        'Delivery & distribution plan',
      ],
      accent: '#0E3B2E',
    },
  ],
  occasions: [
    { id: 'employee', ar: 'إنجازات الموظفين' },
    { id: 'client', ar: 'هدايا العملاء' },
    { id: 'handover', ar: 'تسليم العقارات' },
    { id: 'hotel', ar: 'الفنادق والأجنحة' },
    { id: 'wedding', ar: 'الأعراس والمناسبات' },
    { id: 'launch', ar: 'إطلاق منتج أو فرع' },
  ],
};
