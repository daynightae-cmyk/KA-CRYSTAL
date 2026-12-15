import React, { useMemo, useState } from 'react';
import { CopyIcon, MailIcon } from '../components/Icons';
import { PACKAGES, resolveSceneAsset } from '../data/siteData';
import {
  ValidationErrors,
  buildCorporateQuoteMailto,
  calculateCorporateQuote,
  validateLeadForm,
} from '../utils/logic';
import { usePageMeta } from '../seo/usePageMeta';

export const CorporatePage: React.FC = () => {
  usePageMeta({
    title: 'هدايا الشركات والمؤسسات | KA CRYSTAL',
    description:
      'جوائز الموظفين، هدايا كبار الشخصيات، وتسليم العقارات. ثلاث باقات إرشادية وحاسبة تقديرية لطلبات الشركات.',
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
  const [qty, setQty] = useState<number>(100);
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
  const [draftReady, setDraftReady] = useState<{ href: string; bodyText: string } | null>(null);
  const [copyMsg, setCopyMsg] = useState<string | null>(null);

  const selectedShape =
    PACKAGES.quote_shapes.find((s) => s.id === shapeId) ?? PACKAGES.quote_shapes[1];

  const quoteResult = useMemo(
    () =>
      calculateCorporateQuote({
        quantity: qty,
        basePerPieceAed: selectedShape.basePerPiece,
        brandedPackaging: brandedPkg,
      }),
    [qty, selectedShape, brandedPkg]
  );

  const handleChooseTier = (tierName: string) => {
    setSelectedTier(tierName);
    const el = document.getElementById('corporate-quote-form');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCopyMsg(null);
    const errs = validateLeadForm(
      {
        name,
        email,
        phone,
        company,
        message: notes || 'طلب عرض سعر شركات',
      },
      { requireCompany: true, messageOptional: true }
    );
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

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
    });
    setDraftReady(built);
    window.location.href = built.href;
  };

  const handleCopy = async () => {
    if (!draftReady) return;
    try {
      await navigator.clipboard.writeText(draftReady.bodyText);
      setCopyMsg('تم النسخ.');
    } catch {
      setCopyMsg('لم نتمكن من النسخ — حدّد النص يدويًا.');
    }
  };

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
        <div className="ka-container relative z-10 space-y-6">
          <span className="eyebrow">CORPORATE GIFTING</span>
          <h1
            className="font-ar-display text-[#F7F2E8] leading-[1.1] m-0"
            style={{ fontSize: 'clamp(36px, 5vw, 70px)' }}
          >
            ذكريات… بحجم علامتك.
          </h1>
          <p className="text-base md:text-lg text-[#E8EDF2]/80 m-0">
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
              className={`panel flex flex-col justify-between space-y-6 ${
                tier.featured ? 'border-2 border-[#C8A96A] lg:-translate-y-1.5' : ''
              }`}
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
          </div>

          <div className="lg:col-span-7 panel space-y-6">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <label htmlFor="corp-qty" className="text-[#F7F2E8]">
                  عدد القطع
                </label>
                <span className="num-tabular text-lg text-[#C8A96A]">{qty} قطعة</span>
              </div>
              <input
                id="corp-qty"
                type="range"
                min={25}
                max={500}
                step={25}
                value={qty}
                aria-valuetext={`${qty} قطعة`}
                onChange={(e) => setQty(Number(e.target.value))}
                className="w-full accent-[#C8A96A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="corp-shape" className="block text-xs text-[#E8EDF2]/70 mb-1">
                  الشكل
                </label>
                <select
                  id="corp-shape"
                  value={shapeId}
                  onChange={(e) => setShapeId(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-xs border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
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
                  value={brandedPkg ? 'branded' : 'standard'}
                  onChange={(e) => setBrandedPkg(e.target.value === 'branded')}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-xs border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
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
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-xs border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                >
                  {PACKAGES.occasions.map((occ) => (
                    <option key={occ.id} value={occ.ar}>
                      {occ.ar}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-4 border-t border-[rgba(200,169,106,0.2)] space-y-1">
              <div
                data-testid="quote-output"
                className="font-ar-display text-2xl md:text-3xl text-[#F1DCA8]"
              >
                {quoteResult.formattedRange}
              </div>
              <p className="text-xs text-[#E8EDF2]/65 m-0">
                تقدير إرشادي. السعر النهائي بعد مراجعة التصميم والتغليف.
              </p>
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
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="panel space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cq-name" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الاسم *
                </label>
                <input
                  id="cq-name"
                  type="text"
                  required
                  value={name}
                  aria-invalid={Boolean(errors.name)}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
                {errors.name && <p className="text-xs text-[#f2a8b1] mt-1 mb-0">{errors.name}</p>}
              </div>

              <div>
                <label htmlFor="cq-company" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الشركة *
                </label>
                <input
                  id="cq-company"
                  type="text"
                  required
                  value={company}
                  aria-invalid={Boolean(errors.company)}
                  onChange={(e) => setCompany(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
                {errors.company && (
                  <p className="text-xs text-[#f2a8b1] mt-1 mb-0">{errors.company}</p>
                )}
              </div>

              <div>
                <label htmlFor="cq-email" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  البريد الإلكتروني *
                </label>
                <input
                  id="cq-email"
                  type="email"
                  required
                  value={email}
                  aria-invalid={Boolean(errors.email)}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
                {errors.email && <p className="text-xs text-[#f2a8b1] mt-1 mb-0">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="cq-phone" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الجوال (اختياري)
                </label>
                <input
                  id="cq-phone"
                  type="tel"
                  value={phone}
                  aria-invalid={Boolean(errors.phone)}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
                {errors.phone && <p className="text-xs text-[#f2a8b1] mt-1 mb-0">{errors.phone}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cq-tier" className="block text-xs text-[#E8EDF2]/80 mb-1">
                  الباقة المختارة
                </label>
                <select
                  id="cq-tier"
                  value={selectedTier}
                  onChange={(e) => setSelectedTier(e.target.value)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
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
                  العدد التقريبي
                </label>
                <input
                  id="cq-qty-input"
                  type="number"
                  min={25}
                  max={5000}
                  value={qty}
                  onChange={(e) => setQty(Number(e.target.value) || 25)}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cq-notes" className="block text-xs text-[#E8EDF2]/80 mb-1">
                ملاحظات
              </label>
              <textarea
                id="cq-notes"
                rows={4}
                maxLength={1200}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
              />
            </div>

            <button type="submit" className="btn btn--primary">
              <MailIcon className="w-4 h-4" />
              <span>جهّز طلب عرض السعر</span>
            </button>

            {draftReady && (
              <div className="border border-[rgba(200,169,106,0.3)] bg-[#050506] p-4 rounded-[2px] space-y-3">
                <p className="text-sm text-[#F1DCA8] m-0">
                  جهّزنا رسالتك — أكمل الإرسال من تطبيق البريد.
                </p>
                <div className="flex flex-wrap gap-3">
                  <a href={draftReady.href} className="btn btn--ghost btn--sm">
                    فتح البريد
                  </a>
                  <button type="button" onClick={handleCopy} className="btn btn--ghost btn--sm">
                    <CopyIcon className="w-3.5 h-3.5" />
                    <span>نسخ النص</span>
                  </button>
                </div>
                {copyMsg && <p className="text-xs text-[#C8A96A] m-0">{copyMsg}</p>}
              </div>
            )}
          </form>
        </div>
      </section>
    </div>
  );
};
