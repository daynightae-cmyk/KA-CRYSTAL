import type { AddonItem, CollectionId, ProductItem } from '../data/siteData';

export type SortOption = 'latest' | 'price-asc' | 'price-desc' | 'size';

export type CrystalShape = 'rect' | 'heart' | 'diamond' | 'round' | 'arch' | 'faceted';

export const SHAPE_LABELS: Record<CrystalShape, string> = {
  rect: 'مستطيل',
  heart: 'قلب',
  diamond: 'ألماسي',
  round: 'دائري',
  arch: 'قوسي',
  faceted: 'متعدد الأوجه',
};

/**
 * Extracts primary millimeter dimension for sorting products by size.
 */
export function parseSizeMm(sizeStr: string): number {
  const match = sizeStr.match(/(\d+)/);
  return match ? Number(match[1]) : 0;
}

/**
 * Filters and sorts catalog items deterministically.
 */
export function filterAndSortProducts(
  items: ProductItem[],
  collection: CollectionId | 'all',
  sort: SortOption
): ProductItem[] {
  const filtered =
    collection === 'all' ? [...items] : items.filter((item) => item.collection === collection);

  if (sort === 'price-asc') {
    filtered.sort((a, b) => a.price_aed - b.price_aed);
  } else if (sort === 'price-desc') {
    filtered.sort((a, b) => b.price_aed - a.price_aed);
  } else if (sort === 'size') {
    filtered.sort((a, b) => parseSizeMm(b.size) - parseSizeMm(a.size));
  }
  return filtered;
}

/**
 * Wraps an integer frame index cleanly in [0, totalFrames - 1].
 */
export function wrapFrameIndex(index: number, totalFrames: number): number {
  if (totalFrames <= 0) return 0;
  return ((Math.round(index) % totalFrames) + totalFrames) % totalFrames;
}

/**
 * Steps current frame index by delta with wrap-around.
 */
export function stepFrameIndex(current: number, delta: number, totalFrames: number): number {
  return wrapFrameIndex(current + delta, totalFrames);
}

/**
 * Maps a normalized horizontal pointer fraction [0..1] into discrete frame index [0..totalFrames-1].
 */
export function pointerFractionToFrameIndex(fraction: number, totalFrames: number): number {
  if (totalFrames <= 1) return 0;
  const clamped = Math.max(0, Math.min(0.999999, fraction));
  return Math.floor(clamped * totalFrames);
}

/**
 * Rounds continuous frame position to nearest discrete frame index [0..totalFrames-1].
 */
export function nearestFrameIndex(continuousFrame: number, totalFrames: number): number {
  return wrapFrameIndex(Math.round(continuousFrame), totalFrames);
}

/**
 * Filters add-ons applicable to a specific collection.
 */
export function filterAddonsForCollection(
  addons: AddonItem[],
  collection: CollectionId
): AddonItem[] {
  return addons.filter((addon) => addon.collections.includes(collection));
}

/**
 * Looks up block price from canonical PRODUCTS data for a given mm dimension.
 */
export function computeBlockPriceForMm(products: ProductItem[], mm: number): number | null {
  const match = products.find(
    (p) => p.collection === 'blocks' && parseSizeMm(p.size) === mm
  );
  return match ? match.price_aed : null;
}

export interface CorporateQuoteInput {
  quantity: number;
  basePerPieceAed: number;
  brandedPackaging: boolean;
}

export interface CorporateQuoteResult {
  isBespoke: boolean;
  factor: number;
  minAed: number | null;
  maxAed: number | null;
  formattedRange: string;
}

/**
 * Piecewise-linear discount factor per docs/08_CORPORATE_B2B.md:
 * 25 -> 1.00, 100 -> 0.88, 250 -> 0.78, 500 -> 0.72.
 * Branded packaging adds +12%.
 * Range displayed is +/- 10% around the estimate.
 * Quantities > 250 switch to Bespoke consultation mode.
 */
export function calculateCorporateQuote(input: CorporateQuoteInput): CorporateQuoteResult {
  const qty = Math.max(25, Math.min(500, Math.round(input.quantity)));
  if (qty > 250) {
    return {
      isBespoke: true,
      factor: 0.72,
      minAed: null,
      maxAed: null,
      formattedRange: 'مشروع تصميم خاص — نحتاجه لنقترح بدقة.',
    };
  }

  let factor = 1.0;
  if (qty <= 25) {
    factor = 1.0;
  } else if (qty <= 100) {
    factor = 1.0 - ((qty - 25) / 75) * (1.0 - 0.88);
  } else {
    factor = 0.88 - ((qty - 100) / 150) * (0.88 - 0.78);
  }

  const packagingMultiplier = input.brandedPackaging ? 1.12 : 1.0;
  const rawEstimate = qty * input.basePerPieceAed * factor * packagingMultiplier;

  const minAed = Math.round((rawEstimate * 0.9) / 50) * 50;
  const maxAed = Math.round((rawEstimate * 1.1) / 50) * 50;

  return {
    isBespoke: false,
    factor: Number(factor.toFixed(3)),
    minAed,
    maxAed,
    formattedRange: `≈ ${minAed.toLocaleString('en-US')} – ${maxAed.toLocaleString('en-US')} د.إ`,
  };
}

/**
 * Approximates RGB tint for LED color temperature (2700K warm -> 6500K cool).
 */
export function kelvinToRgb(kelvin: number): { r: number; g: number; b: number; hex: string } {
  const clamped = Math.max(2700, Math.min(6500, kelvin));
  const t = (clamped - 2700) / (6500 - 2700);
  const r = Math.round(255 - t * 32);
  const g = Math.round(180 + t * 53);
  const b = Math.round(107 + t * 148);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return { r, g, b, hex: `#${toHex(r)}${toHex(g)}${toHex(b)}` };
}

/**
 * Clamps pan offsets inside the crystal shape so no empty gap appears.
 */
export function clampOffset(offset: number, zoom: number, boxSize: number): number {
  const maxOffset = Math.max(0, ((zoom - 0.6) * boxSize) / 2);
  return Math.max(-maxOffset, Math.min(maxOffset, offset));
}

export interface LeadFormFields {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  quantity?: string;
  occasion?: string;
  product?: string;
  tier?: string;
  message: string;
}

export interface ValidationErrors {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  message?: string;
}

export function validateLeadForm(
  fields: LeadFormFields,
  options: { requireCompany?: boolean; messageOptional?: boolean } = {}
): ValidationErrors {
  const errors: ValidationErrors = {};
  const nameTrim = fields.name.trim();
  const emailTrim = fields.email.trim();
  const phoneTrim = (fields.phone ?? '').trim();
  const msgTrim = fields.message.trim();

  if (nameTrim.length < 2) {
    errors.name = 'الرجاء إدخال الاسم (حرفين على الأقل).';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(emailTrim)) {
    errors.email = 'الرجاء إدخال بريد إلكتروني صحيح.';
  }

  if (phoneTrim.length > 0) {
    const cleanPhone = phoneTrim.replace(/[\s-]/g, '');
    if (!/^\+?\d{7,15}$/.test(cleanPhone)) {
      errors.phone = 'رقم الجوال يجب أن يتكون من 7 إلى 15 رقمًا.';
    }
  }

  if (options.requireCompany && (!fields.company || fields.company.trim().length < 2)) {
    errors.company = 'الرجاء إدخال اسم الشركة.';
  }

  if (!options.messageOptional && msgTrim.length < 10) {
    errors.message = 'الرجاء كتابة تفاصيل رسالتك (10 أحرف على الأقل).';
  }

  return errors;
}

export function buildGeneralMailto(fields: LeadFormFields): string {
  const subject = 'استفسار — KA CRYSTAL';
  const body = [
    `الاسم: ${fields.name.trim()}`,
    `البريد: ${fields.email.trim()}`,
    `الجوال: ${fields.phone?.trim() || '—'}`,
    `المناسبة: ${fields.occasion || '—'}`,
    `القطعة: ${fields.product || '—'}`,
    'الرسالة:',
    fields.message.trim().slice(0, 1200),
    '',
    '—— أُرسلت من Kacrystal.com/contact/',
  ].join('\n');

  return `mailto:admin@kacrystal.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildProductInquiryMailto(
  productName: string,
  pageUrl: string,
  selectedAddonLabels: string[] = []
): string {
  const subject = `استفسار عن ${productName} — KA CRYSTAL`;
  const lines = [
    `القطعة: ${productName}`,
    `الرابط: ${pageUrl}`,
    '',
    'أرغب في الاستفسار عن تفاصيل التخصيص والطلب.',
  ];

  if (selectedAddonLabels.length > 0) {
    lines.push('', 'الإضافات المختارة للاستفسار (تُعتمد لاحقًا عند الطلب):');
    for (const label of selectedAddonLabels) {
      lines.push(`- ${label}`);
    }
  }

  lines.push('', '—— أُرسلت من Kacrystal.com');

  return `mailto:admin@kacrystal.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildStudioOrderMailto(params: {
  name?: string;
  phone?: string;
  occasion: string;
  shape: CrystalShape;
  productName?: string;
  productSize?: string;
  productSku?: string;
  baseLabel?: string;
  addonLabels?: string[];
  copies?: number;
  totalAed?: number;
  approved?: boolean;
  depth: number;
  zoom: number;
  kelvin: number;
  message: string;
}): { href: string; bodyText: string } {
  const subject = `طلب تخصيص — ${params.productName || 'قطعة كريستال'} — KA CRYSTAL`;
  const lines = [
    `الاسم: ${params.name?.trim() || '—'}`,
    `الجوال (اختياري): ${params.phone?.trim() || '—'}`,
    `المناسبة: ${params.occasion}`,
    `الشكل: ${SHAPE_LABELS[params.shape]}`,
    `المنتج: ${params.productName || 'لم يُحدد'}`,
    `المقاس: ${params.productSize || 'يُحدد مع الاستوديو'}`,
  ];
  if (params.productSku) lines.push(`الكود (SKU): ${params.productSku}`);
  if (params.baseLabel) lines.push(`القاعدة: ${params.baseLabel}`);
  if (params.addonLabels && params.addonLabels.length > 0) {
    lines.push(`الإضافات: ${params.addonLabels.join('، ')}`);
  }
  if (typeof params.copies === 'number') {
    lines.push(`عدد النسخ: ${params.copies}`);
  }
  if (typeof params.totalAed === 'number') {
    lines.push(
      `الإجمالي الإرشادي: ${Math.round(params.totalAed).toLocaleString('en-US')} د.إ (غير شامل 5٪ ضريبة قيمة مضافة — يُعتمد عند الطلب)`
    );
  }
  lines.push(
    `إعدادات المعاينة: عمق ${params.depth}% · تكبير ${params.zoom.toFixed(2)}× · إضاءة ${params.kelvin}K`,
    `الرسالة المطلوبة: ${params.message.trim() || '—'}`
  );
  if (typeof params.approved === 'boolean') {
    lines.push(
      `حالة الموافقة على المعاينة: ${params.approved ? 'معتمدة من العميل' : 'بانتظار الموافقة'}`
    );
  }
  lines.push(
    'ملاحظة: أرفقت إثبات المعاينة (PNG) — إن لم يظهر، سأرسله في الرد.',
    '',
    '—— أُرسلت من Kacrystal.com/studio/'
  );
  const bodyText = lines.join('\n');

  return {
    href: `mailto:admin@kacrystal.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`,
    bodyText,
  };
}

export function buildCorporateQuoteMailto(params: {
  company: string;
  name: string;
  email: string;
  phone?: string;
  qty: number;
  occasion: string;
  tier: string;
  range: string;
  notes: string;
}): { href: string; bodyText: string } {
  const subject = `طلب عرض سعر شركات — ${params.company.trim()} — ${params.qty} قطعة — KA CRYSTAL`;
  const bodyText = [
    `الشركة: ${params.company.trim()}`,
    `الاسم: ${params.name.trim()}`,
    `البريد: ${params.email.trim()}`,
    `الجوال: ${params.phone?.trim() || '—'}`,
    `العدد التقريبي: ${params.qty}`,
    `المناسبة: ${params.occasion}`,
    `الباقة: ${params.tier}`,
    `التقدير الإرشادي المعروض: ${params.range} (غير نهائي)`,
    'ملاحظات:',
    params.notes.trim().slice(0, 1200) || '—',
    '',
    '—— أُرسلت من Kacrystal.com/corporate/',
  ].join('\n');

  return {
    href: `mailto:admin@kacrystal.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`,
    bodyText,
  };
}
