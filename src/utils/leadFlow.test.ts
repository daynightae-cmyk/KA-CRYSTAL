import test from 'node:test';
import assert from 'node:assert/strict';
import { PACKAGES, PACKAGES_META } from '../data/siteData';
import {
  LEAD_LIMITS,
  buildCorporateQuoteMailto,
  buildCorporateQuoteSummary,
  buildGeneralDraft,
  buildGeneralMailto,
  calculateCorporateQuote,
  sanitizeSingleLine,
  validateLeadForm,
} from './logic';

const validInquiry = {
  name: 'نورة العامري',
  email: 'noura@example.com',
  phone: '+971 50 123 4567',
  occasion: 'الأعراس والمناسبات',
  product: 'قلب كريستال 80 مم',
  message: 'أرغب في معرفة تفاصيل التخصيص لهدية زفاف.',
};

test('validateLeadForm enforces bulk quantity bounds 25..5000', () => {
  const base = {
    name: 'أحمد الحميدي',
    email: 'ahmed@example.com',
    company: 'شركة الفجر',
    message: '',
  };
  const opts = { requireCompany: true, messageOptional: true } as const;

  assert.equal(validateLeadForm({ ...base, quantity: '25' }, opts).quantity, undefined);
  assert.equal(validateLeadForm({ ...base, quantity: 25 }, opts).quantity, undefined);
  assert.equal(validateLeadForm({ ...base, quantity: '5000' }, opts).quantity, undefined);

  for (const bad of ['24', '5001', '0', '-10', '12.5', '', 'abc', Number.NaN, Infinity]) {
    const errs = validateLeadForm({ ...base, quantity: bad as string | number }, opts);
    assert.ok(errs.quantity, `quantity ${String(bad)} should be rejected`);
    assert.equal(errs.name, undefined);
    assert.equal(errs.email, undefined);
    assert.equal(errs.company, undefined);
  }

  // A non-numeric quantity string must not silently pass as zero.
  assert.ok(validateLeadForm({ ...base, quantity: '١٠٠' }, opts).quantity);
});

test('validateLeadForm enforces field length caps and message limits', () => {
  const longName = 'ا'.repeat(LEAD_LIMITS.name + 1);
  const longCompany = 'ش'.repeat(LEAD_LIMITS.company + 1);
  const longMsg = 'م'.repeat(LEAD_LIMITS.message + 1);

  const errs = validateLeadForm({
    name: longName,
    email: `${'a'.repeat(LEAD_LIMITS.email)}@x.com`,
    phone: '+'.concat('1'.repeat(LEAD_LIMITS.phone)),
    company: longCompany,
    message: longMsg,
  });
  assert.ok(errs.name);
  assert.ok(errs.email);
  assert.ok(errs.phone);
  assert.ok(errs.company);
  assert.ok(errs.message);

  // Message is optional for corporate requests, but the upper cap still holds.
  const optErrs = validateLeadForm(
    { name: 'أحمد', email: 'a@b.co', company: 'شركة', message: longMsg },
    { requireCompany: true, messageOptional: true }
  );
  assert.ok(optErrs.message);

  const boundary = 'ن'.repeat(LEAD_LIMITS.message);
  const ok = validateLeadForm({
    ...validInquiry,
    message: boundary,
  });
  assert.deepEqual(ok, {});
});

test('validateLeadForm rejects malformed phone/email and accepts valid international phone', () => {
  const bad = validateLeadForm({
    ...validInquiry,
    email: 'not-an-email',
    phone: '050-abc',
  });
  assert.ok(bad.email);
  assert.ok(bad.phone);

  const ok = validateLeadForm({ ...validInquiry, phone: '+971501234567' });
  assert.deepEqual(ok, {});
});

test('sanitizeSingleLine strips line breaks and trims pasted multi-line values', () => {
  assert.equal(sanitizeSingleLine('  أحمد\r\nالشركة\tالثانية  '), 'أحمد الشركة الثانية');
  assert.equal(sanitizeSingleLine(undefined), '');
  assert.equal(sanitizeSingleLine('\n\n'), '');
});

test('buildGeneralDraft produces an encoded mailto and a plain-text body without forged lines', () => {
  const built = buildGeneralDraft({
    ...validInquiry,
    name: 'نورة\nالبريد: fake@evil.test',
  });
  assert.equal(built.subject, 'استفسار — KA CRYSTAL');
  assert.ok(built.href.startsWith('mailto:admin@kacrystal.com?subject='));
  assert.ok(built.href.includes(encodeURIComponent(built.bodyText)));
  assert.equal(buildGeneralMailto(validInquiry), buildGeneralDraft(validInquiry).href);

  const lines = built.bodyText.split('\n');
  assert.equal(lines.filter((l) => l.startsWith('البريد:')).length, 1);
  assert.ok(lines[0].startsWith('الاسم: نورة البريد: fake@evil.test'));
  assert.ok(built.bodyText.includes('القطعة: قلب كريستال 80 مم'));
  assert.ok(built.bodyText.includes(validInquiry.message));

  // Message is trimmed/sliced to the 1200 cap.
  const long = buildGeneralDraft({ ...validInquiry, message: 'س'.repeat(1500) });
  assert.ok(long.bodyText.includes('س'.repeat(1200)));
  assert.ok(!long.bodyText.includes('س'.repeat(1201)));
});

test('calculateCorporateQuote stays finite for invalid inputs', () => {
  for (const badQty of [Number.NaN, Number.POSITIVE_INFINITY, -5, 0]) {
    const r = calculateCorporateQuote({
      quantity: badQty,
      basePerPieceAed: PACKAGES.quote_shapes[1].basePerPiece,
      brandedPackaging: false,
    });
    assert.equal(r.isBespoke, false);
    assert.equal(r.factor, 1);
    assert.ok(Number.isFinite(r.minAed as number) && Number.isFinite(r.maxAed as number));
  }

  const zeroBase = calculateCorporateQuote({
    quantity: 100,
    basePerPieceAed: Number.NaN,
    brandedPackaging: false,
  });
  assert.equal(zeroBase.minAed, 0);
  assert.equal(zeroBase.maxAed, 0);

  // 250 is the last estimated tier, 251 switches to bespoke.
  const q250 = calculateCorporateQuote({
    quantity: 250,
    basePerPieceAed: 290,
    brandedPackaging: false,
  });
  assert.equal(q250.isBespoke, false);
  assert.ok(q250.formattedRange.includes('د.إ'));
  const q251 = calculateCorporateQuote({
    quantity: 251,
    basePerPieceAed: 290,
    brandedPackaging: false,
  });
  assert.equal(q251.isBespoke, true);
});

test('corporate quote summary is an honest indicative snapshot with VAT note', () => {
  const quote = calculateCorporateQuote({
    quantity: 100,
    basePerPieceAed: PACKAGES.quote_shapes[1].basePerPiece,
    brandedPackaging: true,
  });
  assert.ok(PACKAGES_META.vat_note_ar.includes('5'));

  const summary = buildCorporateQuoteSummary({
    company: 'الفجر العقارية',
    name: 'سارة',
    email: 'sara@example.com',
    phone: '+971501234567',
    qty: 100,
    shapeLabel: PACKAGES.quote_shapes[1].label,
    brandedPackaging: true,
    occasion: PACKAGES.occasions[0].ar,
    tier: 'التوقيع',
    quote,
    notes: 'تسليم على دفعتين',
    preparedOn: '2026-12-17',
  });

  assert.ok(summary.includes('KA CRYSTAL'));
  assert.ok(summary.includes('تاريخ التجهيز: 2026-12-17'));
  assert.ok(summary.includes('الشركة: الفجر العقارية'));
  assert.ok(summary.includes('العدد التقريبي: 100 قطعة'));
  assert.ok(summary.includes(quote.formattedRange));
  assert.ok(summary.includes('×0.880'));
  assert.ok(summary.includes(PACKAGES_META.vat_note_ar));
  assert.ok(summary.includes('غير نهائي'));
  assert.ok(summary.includes('لم يُرسل هذا الطلب تلقائيًا'));
  assert.ok(!summary.includes('تم الإرسال'));

  const bespokeQuote = calculateCorporateQuote({
    quantity: 300,
    basePerPieceAed: 290,
    brandedPackaging: false,
  });
  const bespoke = buildCorporateQuoteSummary({
    qty: 300,
    shapeLabel: PACKAGES.quote_shapes[0].label,
    brandedPackaging: false,
    occasion: PACKAGES.occasions[0].ar,
    tier: 'حسب المشروع',
    quote: bespokeQuote,
  });
  assert.ok(bespoke.includes('250'));
  assert.ok(bespoke.includes('الشركة: —'));
  assert.ok(bespoke.includes('الجوال: —'));
});

test('buildCorporateQuoteMailto includes shape, packaging, VAT, date and sanitizes headers', () => {
  const quote = calculateCorporateQuote({
    quantity: 100,
    basePerPieceAed: PACKAGES.quote_shapes[1].basePerPiece,
    brandedPackaging: true,
  });
  const built = buildCorporateQuoteMailto({
    company: 'الفجر\nBcc: evil@example.com',
    name: 'سارة',
    email: 'sara@example.com',
    phone: '+971501234567',
    qty: 100,
    occasion: PACKAGES.occasions[0].ar,
    tier: 'التوقيع',
    range: quote.formattedRange,
    notes: 'تسليم على دفعتين',
    shapeLabel: PACKAGES.quote_shapes[1].label,
    brandedPackaging: true,
    vatNote: PACKAGES_META.vat_note_ar,
    preparedOn: '2026-12-17',
  });

  assert.ok(built.href.startsWith('mailto:admin@kacrystal.com?subject='));
  assert.ok(built.bodyText.includes('الشركة: الفجر Bcc: evil@example.com'));
  assert.equal(built.bodyText.split('\n').filter((l) => l.startsWith('الشركة:')).length, 1);
  assert.ok(built.bodyText.includes(`الشكل: ${PACKAGES.quote_shapes[1].label}`));
  assert.ok(built.bodyText.includes('التغليف: بهوية الشركة (+12%)'));
  assert.ok(built.bodyText.includes(PACKAGES_META.vat_note_ar));
  assert.ok(built.bodyText.includes('تاريخ التجهيز: 2026-12-17'));
  assert.ok(built.bodyText.includes('100'));
});
