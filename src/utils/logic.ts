import { PACKAGES_META } from '../data/siteData';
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
  // Non-finite / missing quantities fall back to the smallest bookable tier
  // (25) instead of propagating NaN through the range arithmetic.
  const safeQty = Number.isFinite(input.quantity) ? Math.round(input.quantity) : 25;
  const qty = Math.max(25, Math.min(500, safeQty));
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

  const basePerPiece =
    Number.isFinite(input.basePerPieceAed) && input.basePerPieceAed > 0
      ? input.basePerPieceAed
      : 0;
  const packagingMultiplier = input.brandedPackaging ? 1.12 : 1.0;
  const rawEstimate = qty * basePerPiece * factor * packagingMultiplier;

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

/** Field length caps shared by the validator and the contact/corporate pages. */
export const LEAD_LIMITS = {
  name: 80,
  email: 254,
  phone: 20,
  company: 120,
  message: 1200,
  minQuantity: 25,
  maxQuantity: 5000,
} as const;

/**
 * Collapses CR/LF/TAB runs inside values that get interpolated into a
 * single-line body field (name, company, email, phone...) so a pasted
 * multi-line value cannot forge extra lines in the generated email draft.
 */
export function sanitizeSingleLine(value?: string): string {
  return (value ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

export interface LeadFormFields {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  quantity?: number | string;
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
  quantity?: string;
  message?: string;
}

export function validateLeadForm(
  fields: LeadFormFields,
  options: { requireCompany?: boolean; messageOptional?: boolean } = {}
): ValidationErrors {
  const errors: ValidationErrors = {};
  const nameTrim = sanitizeSingleLine(fields.name);
  const emailTrim = sanitizeSingleLine(fields.email);
  const phoneTrim = sanitizeSingleLine(fields.phone);
  const companyTrim = sanitizeSingleLine(fields.company);
  const msgTrim = fields.message.trim();

  if (nameTrim.length < 2) {
    errors.name = 'الرجاء إدخال الاسم (حرفين على الأقل).';
  } else if (nameTrim.length > LEAD_LIMITS.name) {
    errors.name = `الاسم طويل جدًا (الحد ${LEAD_LIMITS.name} حرفًا).`;
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (emailTrim.length > LEAD_LIMITS.email || !emailPattern.test(emailTrim)) {
    errors.email = 'الرجاء إدخال بريد إلكتروني صحيح.';
  }

  if (phoneTrim.length > 0) {
    const cleanPhone = phoneTrim.replace(/[\s\-()]/g, '');
    if (phoneTrim.length > LEAD_LIMITS.phone) {
      errors.phone = `رقم الجوال طويل جدًا (الحد ${LEAD_LIMITS.phone} خانة).`;
    } else if (!/^\+?\d{7,15}$/.test(cleanPhone)) {
      errors.phone = 'رقم الجوال يجب أن يتكون من 7 إلى 15 رقمًا.';
    }
  }

  if (options.requireCompany && companyTrim.length < 2) {
    errors.company = 'الرجاء إدخال اسم الشركة.';
  } else if (companyTrim.length > LEAD_LIMITS.company) {
    errors.company = `اسم الشركة طويل جدًا (الحد ${LEAD_LIMITS.company} حرفًا).`;
  }

  if (fields.quantity !== undefined) {
    const rawQty =
      typeof fields.quantity === 'number'
        ? fields.quantity
        : Number(String(fields.quantity).trim() || NaN);
    if (
      !Number.isInteger(rawQty) ||
      rawQty < LEAD_LIMITS.minQuantity ||
      rawQty > LEAD_LIMITS.maxQuantity
    ) {
      errors.quantity = `العدد يجب أن يكون رقمًا صحيحًا بين ${LEAD_LIMITS.minQuantity} و${LEAD_LIMITS.maxQuantity}.`;
    }
  }

  if (!options.messageOptional && msgTrim.length < 10) {
    errors.message = 'الرجاء كتابة تفاصيل رسالتك (10 أحرف على الأقل).';
  } else if (msgTrim.length > LEAD_LIMITS.message) {
    errors.message = `الرسالة طويلة جدًا (الحد ${LEAD_LIMITS.message} حرف).`;
  }

  return errors;
}

export interface GeneralDraft {
  subject: string;
  bodyText: string;
  href: string;
}

/** Builds the complete inquiry draft (subject + body + mailto href). */
export function buildGeneralDraft(fields: LeadFormFields): GeneralDraft {
  const subject = 'استفسار — KA CRYSTAL';
  const body = [
    `الاسم: ${sanitizeSingleLine(fields.name)}`,
    `البريد: ${sanitizeSingleLine(fields.email)}`,
    `الجوال: ${sanitizeSingleLine(fields.phone) || '—'}`,
    `المناسبة: ${sanitizeSingleLine(fields.occasion) || '—'}`,
    `القطعة: ${sanitizeSingleLine(fields.product) || '—'}`,
    'الرسالة:',
    fields.message.trim().slice(0, LEAD_LIMITS.message),
    '',
    '—— أُرسلت من Kacrystal.com/contact/',
  ].join('\n');
  const bodyText = body;
  return {
    subject,
    bodyText,
    href: `mailto:admin@kacrystal.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`,
  };
}

export function buildGeneralMailto(fields: LeadFormFields): string {
  return buildGeneralDraft(fields).href;
}

export function formatAedValue(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} د.إ`;
}

export interface CorporateQuoteSummaryInput {
  company?: string;
  name?: string;
  email?: string;
  phone?: string;
  qty: number;
  shapeLabel: string;
  brandedPackaging: boolean;
  occasion: string;
  tier: string;
  quote: CorporateQuoteResult;
  notes?: string;
  preparedOn?: string;
  vatNote?: string;
}

/**
 * Human-readable corporate quote summary for download/copy. It is an honest
 * snapshot: explicitly indicative, VAT-excluded and never marked as sent.
 */
export function buildCorporateQuoteSummary(input: CorporateQuoteSummaryInput): string {
  const company = sanitizeSingleLine(input.company) || '—';
  const name = sanitizeSingleLine(input.name) || '—';
  const email = sanitizeSingleLine(input.email) || '—';
  const phone = sanitizeSingleLine(input.phone) || '—';
  const notes = (input.notes ?? '').trim().slice(0, LEAD_LIMITS.message) || '—';
  const lines = [
    'KA CRYSTAL — ملخص طلب عرض سعر شركات (تقدير إرشادي)',
  ];
  if (input.preparedOn) lines.push(`تاريخ التجهيز: ${sanitizeSingleLine(input.preparedOn)}`);
  lines.push(
    '',
    '— بيانات الجهة —',
    `الشركة: ${company}`,
    `الاسم: ${name}`,
    `البريد: ${email}`,
    `الجوال: ${phone}`,
    '',
    '— تفاصيل الطلب —',
    `العدد التقريبي: ${input.qty} قطعة`,
    `الشكل: ${sanitizeSingleLine(input.shapeLabel)}`,
    `التغليف: ${input.brandedPackaging ? 'بهوية الشركة (+12%)' : 'قياسي أسود'}`,
    `المناسبة: ${sanitizeSingleLine(input.occasion)}`,
    `الباقة: ${sanitizeSingleLine(input.tier)}`,
    '',
    '— التقدير الإرشادي —',
    `التقدير: ${input.quote.formattedRange}`,
    input.quote.isBespoke
      ? 'ملاحظة: الكميات فوق 250 قطعة تُسعَّر كمشروع تصميم خاص بعد مراجعة المتطلبات.'
      : `معامل الكمية: ×${input.quote.factor.toFixed(3)}${input.brandedPackaging ? ' · التغليف المخصص: +12%' : ''}`,
    `التقدير إرشادي وغير نهائي — ${sanitizeSingleLine(input.vatNote) || PACKAGES_META.vat_note_ar} يُعتمد بعد مراجعة التصميم والتغليف.`,
    '',
    '— ملاحظات —',
    notes,
    '',
    '— الحالة —',
    'لم يُرسل هذا الطلب تلقائيًا. أرسل الملخص أو افتح مسودة البريد من صفحة الشركات، أو راسلنا على admin@kacrystal.com.',
    '—— جاهز من Kacrystal.com/corporate/'
  );
  return lines.join('\n');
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
  shapeLabel?: string;
  brandedPackaging?: boolean;
  vatNote?: string;
  preparedOn?: string;
}): { href: string; bodyText: string } {
  const company = sanitizeSingleLine(params.company);
  const subject = `طلب عرض سعر شركات — ${company} — ${params.qty} قطعة — KA CRYSTAL`;
  const lines = [
    `الشركة: ${company}`,
    `الاسم: ${sanitizeSingleLine(params.name)}`,
    `البريد: ${sanitizeSingleLine(params.email)}`,
    `الجوال: ${sanitizeSingleLine(params.phone) || '—'}`,
    `العدد التقريبي: ${params.qty}`,
    `المناسبة: ${sanitizeSingleLine(params.occasion)}`,
    `الباقة: ${sanitizeSingleLine(params.tier)}`,
  ];
  if (params.shapeLabel) lines.push(`الشكل: ${sanitizeSingleLine(params.shapeLabel)}`);
  if (typeof params.brandedPackaging === 'boolean') {
    lines.push(`التغليف: ${params.brandedPackaging ? 'بهوية الشركة (+12%)' : 'قياسي أسود'}`);
  }
  lines.push(`التقدير الإرشادي المعروض: ${sanitizeSingleLine(params.range)} (غير نهائي)`);
  lines.push(
    `ضريبة القيمة المضافة: ${sanitizeSingleLine(params.vatNote) || PACKAGES_META.vat_note_ar}`
  );
  if (params.preparedOn) lines.push(`تاريخ التجهيز: ${sanitizeSingleLine(params.preparedOn)}`);
  lines.push(
    'ملاحظات:',
    params.notes.trim().slice(0, LEAD_LIMITS.message) || '—',
    '',
    '—— أُرسلت من Kacrystal.com/corporate/'
  );
  const bodyText = lines.join('\n');

  return {
    href: `mailto:admin@kacrystal.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`,
    bodyText,
  };
}
