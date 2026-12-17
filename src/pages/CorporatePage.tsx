import React, { useMemo, useRef, useState } from 'react';
import { CopyIcon, DownloadIcon, MailIcon } from '../components/Icons';
import { MailDraftPanel } from '../components/MailDraftPanel';
import { GoldDustField } from '../components/GoldDustField';
import { PACKAGES, PACKAGES_META, resolveSceneAsset } from '../data/siteData';
import {
  LEAD_LIMITS,
  ValidationErrors,
  buildCorporateQuoteMailto,
  buildCorporateQuoteSummary,
  calculateCorporateQuote,
  validateLeadForm,
} from '../utils/logic';
import { formatAed } from '../utils/studioPricing';
import { downloadTextFile, todayIsoDate } from '../utils/browserExport';
import { usePageMeta } from '../seo/usePageMeta';

interface CorporateDraft {
  href: string;
  bodyText: string;
  signature: string;
}

export const CorporatePage: React.FC = () => {
  usePageMeta({
    title: 'هدايا الشركات والمؤسسات | KA CRYSTAL',
    description:
      'جوائز الموظفين، هدايا كبار الشخصيات، وتسليم العقارات. ثلاث باقات إرشادية وحاسبة تقديرية لطلبات الشركات مع ملخص عرض قابل للتنزيل ومسودة بريد صريحة.',
    path: '/corporate/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
        { '@type': 'ListItem', position: 2, name: 'الشركات', item: 'https://kacrystal.com/corporate/' },
      ],
    },
  });

  const [qtyText, setQtyText] = useState<string>('100');
  const qty = Number(qtyText);
  const qtyValid =
    qtyText.trim() !== '' &&
    Number.isInteger(qty) &&
    qty >= LEAD_LIMITS.minQuantity &&
    qty <= LEAD_LIMITS.maxQuantity;
  const [shapeId, setShapeId] = useState<string>('apex');
  const [brandedPkg, setBrandedPkg] = useState<boolean>(true);
  const [occasion, setOccasion] = useState<string>(PACKAGES.occasions[0].ar);
  const [selectedTier, setSelectedTier] = useState<string>('التوقيع');

  // Quote Form state
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [draft, setDraft] = useState<CorporateDraft | null>(null);

  // Quote builder export feedback
  const [summaryCopyMsg, setSummaryCopyMsg] = useState<string | null>(null);
  const [summaryCopyFailed, setSummaryCopyFailed] = useState(false);
  const [summaryDownloadNote, setSummaryDownloadNote] = useState<string | null>(null);
  const summaryDetailsRef = useRef<HTMLDetailsElement>(null);
  const summaryTextRef = useRef<HTMLTextAreaElement>(null);

  const selectedShape =
    PACKAGES.quote_shapes.find((s) => s.id === shapeId) ?? PACKAGES.quote_shapes[1];

  const quoteResult = useMemo(
    () =>
      qtyValid
        ? calculateCorporateQuote({
            quantity: qty,
            basePerPieceAed: selectedShape.basePerPiece,
            brandedPackaging: brandedPkg,
          })
        : null,
    [qtyValid, qty, selectedShape, brandedPkg]
  );

  const preparedOn = useMemo(() => todayIsoDate(), []);

  const summaryText = useMemo(
    () =>
      quoteResult
        ? buildCorporateQuoteSummary({
            company,
            name,
            email,
            phone,
            qty,
            shapeLabel: selectedShape.label,
            brandedPackaging: brandedPkg,
            occasion,
            tier: selectedTier,
            quote: quoteResult,
            notes,
            preparedOn,
          })
        : '',
    [
      quoteResult,
      company,
      name,
      email,
      phone,
      qty,
      selectedShape,
      brandedPkg,
      occasion,
      selectedTier,
      notes,
      preparedOn,
    ]
  );

  const draftSignature = useMemo(
    () =>
      JSON.stringify([
        name,
        company,
        email,
        phone,
        notes,
        qtyText,
        shapeId,
        brandedPkg,
        occasion,
        selectedTier,
      ]),
    [name, company, email, phone, notes, qtyText, shapeId, brandedPkg, occasion, selectedTier]
  );
  const draftStale = draft !== null && draft.signature !== draftSignature;

  const clearError = (key: keyof ValidationErrors) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleChooseTier = (tierName: string) => {
    setSelectedTier(tierName);
    const el = document.getElementById('corporate-quote-form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleDownloadSummary = () => {
    if (!quoteResult) return;
    downloadTextFile('KA-CRYSTAL-corporate-quote.txt', summaryText);
    setSummaryDownloadNote('تم تجهيز ملف ملخص العرض للتنزيل. لم يُرسل أي بريد.');
  };

  const handleCopySummary = async () => {
    if (!quoteResult) return;
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        throw new Error('clipboard-unavailable');
      }
      await navigator.clipboard.writeText(summaryText);
      setSummaryCopyFailed(false);
      setSummaryCopyMsg('تم نسخ ملخص العرض.');
    } catch {
      setSummaryCopyFailed(true);
      if (summaryDetailsRef.current) summaryDetailsRef.current.open = true;
      setSummaryCopyMsg('لم نتمكن من النسخ التلقائي — حدّد النص أدناه وانسخه يدويًا.');
      window.setTimeout(() => {
        summaryTextRef.current?.focus();
        summaryTextRef.current?.select();
      }, 0);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateLeadForm(
      {
        name,
        email,
        phone,
        company,
        quantity: qtyText,
        message: notes,
      },
      { requireCompany: true, messageOptional: true }
    );
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      setDraft(null);
      const order: Array<[keyof ValidationErrors, string]> = [
        ['name', 'cq-name'],
        ['company', 'cq-company'],
        ['email', 'cq-email'],
        ['phone', 'cq-phone'],
        ['quantity', 'cq-qty-input'],
        ['message', 'cq-notes'],
      ];
      const first = order.find(([key]) => errs[key]);
      if (first) document.getElementById(first[1])?.focus();
      return;
    }
    if (!quoteResult) return;

    const built = buildCorporateQuoteMailto({
      company,
      name,
      email,
      phone,
      qty,
      occasion,
      tier: selectedTier,
      range: quoteResult.formattedRange,
      notes,
      shapeLabel: selectedShape.label,
      brandedPackaging: brandedPkg,
      vatNote: PACKAGES_META.vat_note_ar,
      preparedOn,
    });
    setDraft({ href: built.href, bodyText: built.bodyText, signature: draftSignature });
  };

  const fieldBase =
    'w-full bg-[#111114] text-[#F7F2E8] text-sm border rounded-[2px] px-3 py-2.5 min-h-[44px] transition-colors focus:border-[#C8A96A] focus:outline-none';
  const fieldClass = (hasError: boolean) =>
    `${fieldBase} ${
      hasError ? 'border-[#b4545f]' : 'border-[rgba(200,169,106,0.22)]'
    }`;
  const sliderValue = qtyValid ? Math.min(500, Math.max(25, qty)) : 25;

  return (
    <div data-page="corporate">
      {/* 1. Header (80svh) */}
      <section className="relative min-h-[76svh] flex items-end pb-16 pt-28 overflow-hidden bg-[#050506]">
        <img
          src={resolveSceneAsset('assets/scenes/S09_Ecosystem.png')}
          alt="منظومة هدايا الشركات من KA CRYSTAL."
          loading="eager"
          decoding="async"
          width={2048}
          height={1152}
          className="absolute inset-0 w-full h-full object-cover object-left opacity-45 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,5,6,0.82) 0%, rgba(5,5,6,0.45) 45%, rgba(5,5,6,0.96) 100%)',
          }}
        />
        {/* Sparse gold dust over the corporate ecosystem plate */}
        <GoldDustField className="absolute inset-0" density={0.00005} testId="corporate-gold-dust" />
        <div className="ka-container relative z-10 space-y-6">
          <span className="ka-hero-rise eyebrow" style={{ '--rise-delay': '150ms' } as React.CSSProperties}>CORPORATE GIFTING</span>
          <h1
            className="ka-hero-rise font-ar-display text-[#F7F2E8] leading-[1.1] m-0"
            style={{ fontSize: 'clamp(36px, 5vw, 70px)', '--rise-delay': '320ms' } as React.CSSProperties}
          >
            ذكريات… بحجم علامتك.
          </h1>
          <p className="ka-hero-rise text-base md:text-lg text-[#E8EDF2]/80 m-0" style={{ '--rise-delay': '500ms' } as React.CSSProperties}>
            من هدية واحدة… إلى ألف.
          </p>
          <div className="flex flex-wrap gap-2 pt-2 text-xs text-[#E8EDF2]/70">
            {PACKAGES.occasions.map((occ, idx) => (
              <React.Fragment key={occ.id}>
                <span>{occ.ar}</span>
                {idx < PACKAGES.occasions.length - 1 && (
                  <span className="text-[#C8A96A]" aria-hidden="true">
                    ·
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Three Tiers */}
      <section className="ka-container py-20 space-y-10" data-reveal>
        <div className="space-y-2">
          <span className="eyebrow">PACKAGES</span>
          <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
            باقات إرشادية للشركات
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {PACKAGES.tiers.map((tier) => (
            <div
              key={tier.id}
              data-testid={`corp-tier-${tier.id}`}
              className={`panel flex flex-col justify-between space-y-6 ${
                tier.featured ? 'border-2 border-[#C8A96A] lg:-translate-y-1.5' : ''
              } ${selectedTier === tier.name_ar ? 'ring-1 ring-[rgba(200,169,106,0.45)]' : ''}`}
            >
              <div className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-ar-display text-2xl text-[#F7F2E8] m-0">
                    {tier.name_ar}
                  </h3>
                  <span className="font-en-label text-xs tracking-[0.18em] text-[#C8A96A] uppercase">
                    {tier.name_en}
                  </span>
                </div>
                <p className="text-xs text-[#E8EDF2]/65 m-0">{tier.for_ar}</p>
                <p className="text-xs text-[#C8A96A] m-0">{tier.pieces}</p>

                <div className="py-3 border-y border-[rgba(200,169,106,0.18)]">
                  {tier.from_aed !== null ? (
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs text-[#E8EDF2]/65">من</span>
                      <span className="num-tabular text-2xl text-[#F7F2E8]">
                        {tier.from_aed.toLocaleString('en-US')}
                      </span>
                      <span className="text-sm text-[#C8A96A]">د.إ</span>
                      <sup className="text-[10px] text-[#E8EDF2]/65">إرشادي</sup>
                    </div>
                  ) : (
                    <span className="text-lg text-[#F1DCA8]">حسب المشروع</span>
                  )}
                </div>

                <ul className="space-y-2.5 text-sm text-[#E8EDF2]/80 list-none p-0 m-0">
                  {tier.includes_ar.map((inc) => (
                    <li key={inc} className="flex items-center gap-2.5">
                      <span className="w-2.5 h-[1px] bg-[#C8A96A]" aria-hidden="true" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => handleChooseTier(tier.name_ar)}
                data-testid={`corp-choose-${tier.id}`}
                className={`btn w-full ${tier.featured ? 'btn--primary' : 'btn--ghost'}`}
              >
                اطلب عرض سعر
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Interactive Quote Builder */}
      <section className="border-y border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-20">
        <div className="ka-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center" data-reveal>
          <div className="lg:col-span-5 space-y-3">
            <span className="eyebrow">QUOTE BUILDER</span>
            <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
              تقدير الطلب
            </h2>
            <p className="text-sm text-[#E8EDF2]/70 m-0">
              تقدير إرشادي = عدد القطع × سعر القطعة (ينخفض تدريجيًا مع الحجم). السعر النهائي بعد
              مراجعة التصميم والتغليف.
            </p>
            <p className="text-xs text-[#E8EDF2]/55 m-0 leading-relaxed">
              {PACKAGES_META.vat_note_ar} — التقدير المعروض غير نهائي. يمكنك تنزيل ملخص العرض
              أو نسخه ومشاركته مع فريق المشتريات قبل الطلب.
            </p>
          </div>

          <div className="lg:col-span-7 panel space-y-6" data-testid="corp-quote-calc">
            <div>
              <div className="flex flex-wrap items-end justify-between gap-3 mb-2">
                <label htmlFor="corp-qty" className="text-sm text-[#F7F2E8]">
                  عدد القطع
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="corp-qty"
                    data-testid="corp-qty-input"
                    type="number"
                    inputMode="numeric"
                    min={LEAD_LIMITS.minQuantity}
                    max={LEAD_LIMITS.maxQuantity}
                    step={1}
                    value={qtyText}
                    onChange={(e) => {
                      setQtyText(e.target.value);
                      clearError('quantity');
                    }}
                    aria-invalid={qtyText.trim() !== '' && !qtyValid}
                    aria-describedby={qtyText.trim() !== '' && !qtyValid ? 'corp-qty-hint' : undefined}
                    className={`w-24 text-center bg-[#111114] text-[#F7F2E8] text-sm border rounded-[2px] px-2 py-2 min-h-[44px] num-tabular ${
                      qtyText.trim() !== '' && !qtyValid
                        ? 'border-[#b4545f]'
                        : 'border-[rgba(200,169,106,0.22)]'
                    }`}
                  />
                  <span className="num-tabular text-lg text-[#C8A96A]">قطعة</span>
                </div>
              </div>
              <input
                id="corp-qty-slider"
                data-testid="corp-qty-slider"
                type="range"
                min={25}
                max={500}
                step={25}
                value={sliderValue}
                aria-label="عدد القطع (شريط تمرير 25 إلى 500)"
                aria-valuetext={qtyValid ? `${qty} قطعة` : 'عدد غير صالح'}
                onChange={(e) => {
                  setQtyText(e.target.value);
                  clearError('quantity');
                }}
                className="w-full accent-[#C8A96A]"
              />
              {qtyText.trim() !== '' && !qtyValid && (
                <p id="corp-qty-hint" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                  أدخل عددًا صحيحًا بين {LEAD_LIMITS.minQuantity} و{LEAD_LIMITS.maxQuantity} لحساب
                  التقدير.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="corp-shape" className="block text-xs text-[#E8EDF2]/70 mb-1">
                  الشكل
                </label>
                <select
                  id="corp-shape"
                  data-testid="corp-shape"
                  value={shapeId}
                  onChange={(e) => setShapeId(e.target.value)}
                  className={fieldClass(false)}
                >
                  {PACKAGES.quote_shapes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="corp-pkg" className="block text-xs text-[#E8EDF2]/70 mb-1">
                  التغليف
                </label>
                <select
                  id="corp-pkg"
                  data-testid="corp-pkg"
                  value={brandedPkg ? 'branded' : 'standard'}
                  onChange={(e) => setBrandedPkg(e.target.value === 'branded')}
                  className={fieldClass(false)}
                >
                  <option value="standard">قياسي أسود</option>
                  <option value="branded">بهوية الشركة (+12%)</option>
                </select>
              </div>

              <div>
                <label htmlFor="corp-occ" className="block text-xs text-[#E8EDF2]/70 mb-1">
                  المناسبة
                </label>
                <select
                  id="corp-occ"
                  data-testid="corp-occ"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className={fieldClass(false)}
                >
                  {PACKAGES.occasions.map((occ) => (
                    <option key={occ.id} value={occ.ar}>
                      {occ.ar}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-[rgba(200,169,106,0.2)] space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="text-xs text-[#E8EDF2]/60 block mb-1">التقدير الإرشادي</span>
                  <div
                    data-testid="quote-output"
                    aria-live="polite"
                    className="font-ar-display text-2xl md:text-3xl text-[#F1DCA8]"
                  >
                    {quoteResult ? quoteResult.formattedRange : '—'}
                  </div>
                </div>
                <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-1 text-xs m-0">
                  <dt className="text-[#E8EDF2]/60">سعر القطعة الأساسي</dt>
                  <dd className="m-0 num-tabular text-[#F7F2E8]">
                    {formatAed(selectedShape.basePerPiece)}
                  </dd>
                  {quoteResult && !quoteResult.isBespoke && (
                    <>
                      <dt className="text-[#E8EDF2]/60">معامل الكمية</dt>
                      <dd className="m-0 num-tabular text-[#F7F2E8]">
                        ×{quoteResult.factor.toFixed(3)}
                      </dd>
                    </>
                  )}
                  <dt className="text-[#E8EDF2]/60">التغليف</dt>
                  <dd className="m-0 text-[#F7F2E8]">
                    {brandedPkg ? 'بهوية الشركة (+12%)' : 'قياسي أسود'}
                  </dd>
                </dl>
              </div>

              <p className="text-xs text-[#E8EDF2]/65 m-0">
                {quoteResult
                  ? quoteResult.isBespoke
                    ? 'الكميات فوق 250 قطعة تُدار كمشروع تصميم خاص — أرسل المتطلبات لنقترح بدقة.'
                    : 'تقدير إرشادي. السعر النهائي بعد مراجعة التصميم والتغليف، وغير شامل الضريبة.'
                  : `أدخل عددًا صحيحًا بين ${LEAD_LIMITS.minQuantity} و${LEAD_LIMITS.maxQuantity} لحساب التقدير.`}
              </p>

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={handleDownloadSummary}
                  disabled={!quoteResult}
                  data-testid="quote-export-download"
                  className="btn btn--ghost btn--sm"
                >
                  <DownloadIcon className="w-3.5 h-3.5" />
                  <span>تنزيل ملخص العرض (.txt)</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  disabled={!quoteResult}
                  data-testid="quote-export-copy"
                  className="btn btn--ghost btn--sm"
                >
                  <CopyIcon className="w-3.5 h-3.5" />
                  <span>نسخ الملخص</span>
                </button>
              </div>

              {summaryCopyMsg && (
                <p
                  role={summaryCopyFailed ? 'alert' : 'status'}
                  data-testid="quote-export-copy-note"
                  className="text-xs text-[#C8A96A] m-0"
                >
                  {summaryCopyMsg}
                </p>
              )}
              {summaryDownloadNote && (
                <p
                  role="status"
                  data-testid="quote-export-download-note"
                  className="text-xs text-[#C8A96A] m-0"
                >
                  {summaryDownloadNote}
                </p>
              )}

              {quoteResult && (
                <details
                  ref={summaryDetailsRef}
                  className="ka-disclosure"
                  data-testid="quote-export-preview"
                >
                  <summary>معاينة ملخص العرض</summary>
                  <textarea
                    ref={summaryTextRef}
                    readOnly
                    rows={8}
                    value={summaryText}
                    onFocus={(e) => e.currentTarget.select()}
                    aria-label="نص ملخص العرض"
                    data-testid="quote-export-text"
                    dir="rtl"
                    className="mt-3 w-full bg-[#111114] text-[#E8EDF2] text-xs leading-relaxed border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                  />
                </details>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 4. Process & 5. Delivery Types (Abstract Monograms — no fake client logos) */}
      <section className="ka-container py-20 space-y-16" data-reveal>
        <div className="space-y-8">
          <h2 className="font-ar-display text-3xl text-[#F7F2E8] m-0">كيف نعمل</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 border-t border-[rgba(200,169,106,0.2)] pt-6">
            <div>
              <span className="font-en-label text-xs text-[#C8A96A]">01</span>
              <h3 className="text-lg text-[#F7F2E8] my-1">نقاش</h3>
              <p className="text-sm text-[#E8EDF2]/70 m-0">
                المناسبة، العدد، الشكل، التاريخ المستهدف.
              </p>
            </div>
            <div>
              <span className="font-en-label text-xs text-[#C8A96A]">02</span>
              <h3 className="text-lg text-[#F7F2E8] my-1">عيّنة</h3>
              <p className="text-sm text-[#E8EDF2]/70 m-0">قطعة نموذجية قبل الإنتاج.</p>
            </div>
            <div>
              <span className="font-en-label text-xs text-[#C8A96A]">03</span>
              <h3 className="text-lg text-[#F7F2E8] my-1">إنتاج</h3>
              <p className="text-sm text-[#E8EDF2]/70 m-0">نقش، فحص، تغليف.</p>
            </div>
            <div>
              <span className="font-en-label text-xs text-[#C8A96A]">04</span>
              <h3 className="text-lg text-[#F7F2E8] my-1">تسليم</h3>
              <p className="text-sm text-[#E8EDF2]/70 m-0">على دفعة واحدة أو مجدول.</p>
            </div>
          </div>
        </div>

        <div className="space-y-8">
          <h2 className="font-ar-display text-3xl text-[#F7F2E8] m-0">أين نُستخدم</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {['جوائز الموظفين', 'هدايا العملاء', 'تسليم العقارات', 'الفنادق والأجنحة'].map(
              (title, idx) => (
                <div
                  key={title}
                  className="border border-[rgba(200,169,106,0.18)] p-6 rounded-[2px] space-y-4 bg-[#0b0b0d]"
                >
                  {/* Abstract geometric crystal monogram (not fake client logo) */}
                  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                    <polygon
                      points="14,2 26,14 14,26 2,14"
                      stroke="#C8A96A"
                      strokeWidth="1"
                      opacity={0.75}
                    />
                    <circle cx="14" cy="14" r={2 + idx * 0.4} fill="#F1DCA8" opacity="0.8" />
                  </svg>
                  <p className="text-base text-[#F7F2E8] m-0">{title}</p>
                </div>
              )
            )}
          </div>
        </div>
      </section>

      {/* 6. Corporate Quote Form */}
      <section
        id="corporate-quote-form"
        className="border-t border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-20"
      >
        <div className="ka-container max-w-3xl space-y-8">
          <div className="space-y-2">
            <span className="eyebrow">DIRECT REQUEST</span>
            <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
              اطلب عرض سعر
            </h2>
            <p className="text-xs text-[#E8EDF2]/65 m-0">
              نستخدم صوركم وبياناتكم لهذا الطلب فقط، ولا نستخدمها في أي عرض دون موافقة مكتوبة.
              لا يوجد إرسال مباشر من الموقع — نجهّز مسودة بريد كاملة ترسلها أنت.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            noValidate
            data-testid="corporate-form"
            className="panel space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cq-name" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الاسم *
                </label>
                <input
                  id="cq-name"
                  data-testid="corp-form-name"
                  type="text"
                  required
                  autoComplete="name"
                  maxLength={LEAD_LIMITS.name}
                  value={name}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'cq-name-err' : undefined}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError('name');
                  }}
                  className={fieldClass(Boolean(errors.name))}
                />
                {errors.name && (
                  <p id="cq-name-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="cq-company" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الشركة *
                </label>
                <input
                  id="cq-company"
                  data-testid="corp-form-company"
                  type="text"
                  required
                  autoComplete="organization"
                  maxLength={LEAD_LIMITS.company}
                  value={company}
                  aria-invalid={Boolean(errors.company)}
                  aria-describedby={errors.company ? 'cq-company-err' : undefined}
                  onChange={(e) => {
                    setCompany(e.target.value);
                    clearError('company');
                  }}
                  className={fieldClass(Boolean(errors.company))}
                />
                {errors.company && (
                  <p id="cq-company-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                    {errors.company}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="cq-email" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  البريد الإلكتروني *
                </label>
                <input
                  id="cq-email"
                  data-testid="corp-form-email"
                  type="email"
                  required
                  autoComplete="email"
                  maxLength={LEAD_LIMITS.email}
                  dir="ltr"
                  value={email}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'cq-email-err' : undefined}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError('email');
                  }}
                  className={`${fieldClass(Boolean(errors.email))} text-left`}
                />
                {errors.email && (
                  <p id="cq-email-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="cq-phone" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الجوال (اختياري)
                </label>
                <input
                  id="cq-phone"
                  data-testid="corp-form-phone"
                  type="tel"
                  autoComplete="tel"
                  maxLength={LEAD_LIMITS.phone}
                  dir="ltr"
                  value={phone}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? 'cq-phone-err' : undefined}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    clearError('phone');
                  }}
                  className={`${fieldClass(Boolean(errors.phone))} text-left`}
                />
                {errors.phone && (
                  <p id="cq-phone-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                    {errors.phone}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cq-tier" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الباقة المختارة
                </label>
                <select
                  id="cq-tier"
                  data-testid="corp-form-tier"
                  value={selectedTier}
                  onChange={(e) => setSelectedTier(e.target.value)}
                  className={fieldClass(false)}
                >
                  {PACKAGES.tiers.map((t) => (
                    <option key={t.id} value={t.name_ar}>
                      {t.name_ar} ({t.pieces})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cq-qty-input" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  العدد التقريبي *
                </label>
                <input
                  id="cq-qty-input"
                  data-testid="corp-form-qty"
                  type="number"
                  inputMode="numeric"
                  required
                  min={LEAD_LIMITS.minQuantity}
                  max={LEAD_LIMITS.maxQuantity}
                  step={1}
                  value={qtyText}
                  aria-invalid={Boolean(errors.quantity)}
                  aria-describedby={errors.quantity ? 'cq-qty-err' : undefined}
                  onChange={(e) => {
                    setQtyText(e.target.value);
                    clearError('quantity');
                  }}
                  className={`${fieldClass(Boolean(errors.quantity))} num-tabular`}
                />
                {errors.quantity && (
                  <p id="cq-qty-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                    {errors.quantity}
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs mb-1">
                <label htmlFor="cq-notes" className="text-[#E8EDF2]/80">
                  ملاحظات
                </label>
                <span
                  data-testid="corp-notes-count"
                  className={`num-tabular ${
                    notes.length >= LEAD_LIMITS.message ? 'text-[#C8A96A]' : 'text-[#E8EDF2]/65'
                  }`}
                >
                  {notes.length}/{LEAD_LIMITS.message}
                </span>
              </div>
              <textarea
                id="cq-notes"
                data-testid="corp-form-notes"
                rows={4}
                maxLength={LEAD_LIMITS.message}
                value={notes}
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'cq-notes-err' : undefined}
                onChange={(e) => {
                  setNotes(e.target.value);
                  clearError('message');
                }}
                className={fieldClass(Boolean(errors.message))}
              />
              {errors.message && (
                <p id="cq-notes-err" role="alert" className="text-xs text-[#f2a8b1] mt-1 mb-0">
                  {errors.message}
                </p>
              )}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="submit"
                data-testid="corporate-submit"
                className="btn btn--primary"
              >
                <MailIcon className="w-4 h-4" />
                <span>{draft ? 'إعادة تجهيز الطلب' : 'جهّز طلب عرض السعر'}</span>
              </button>
              <p className="text-[11px] text-[#E8EDF2]/60 m-0">
                لا يوجد إرسال مباشر — نجهّز مسودة بريد فقط.
              </p>
            </div>
          </form>

          {draft && (
            <MailDraftPanel
              href={draft.href}
              bodyText={draft.bodyText}
              downloadFileName="KA-CRYSTAL-corporate-request.txt"
              testId="corporate-draft"
              stale={draftStale}
              heading="جهّزنا مسودة طلب عرض السعر — ولم يُرسل شيء بعد."
            />
          )}
        </div>
      </section>
    </div>
  );
};
