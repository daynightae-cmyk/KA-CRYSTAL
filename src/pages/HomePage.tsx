import React, { Suspense, lazy, useState } from 'react';
import { UploadIcon } from '../components/Icons';
import {
  COLLECTIONS,
  PRODUCTS,
  cropToObjectPosition,
  resolveSceneAsset,
} from '../data/siteData';
import { AppLink, useAppRouter } from '../components/AppRouterContext';
import { GoldDustField } from '../components/GoldDustField';
import { SplashIntro } from '../components/SplashIntro';
import { usePageMeta } from '../seo/usePageMeta';

const CrystalViewport3D = lazy(() =>
  import('../components/CrystalViewport3D').then((m) => ({ default: m.CrystalViewport3D }))
);

export const HomePage: React.FC = () => {
  usePageMeta({
    title: 'KA CRYSTAL — ذكرياتٌ محفورةٌ في الضوء',
    description:
      'دار هدايا فاخرة في الإمارات متخصصة في نقش صور العائلة ثلاثية الأبعاد داخل الكريستال البصري. المتجر، استوديو التخصيص المباشر، وهدايا الشركات.',
    path: '/',
  });

  const { navigate } = useAppRouter();
  const [hoveredCollection, setHoveredCollection] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [heroViewMode, setHeroViewMode] = useState<'photo' | '3d'>('photo');

  const heroPiece = PRODUCTS.find((p) => p.slug === 'led-crystal-facet-130') ?? PRODUCTS[12];
  const activeCollection = COLLECTIONS.find((c) => c.id === hoveredCollection);

  /** Tracks the pointer inside a .ka-spotlight element for the gold glow. */
  const trackSpotlight = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--spot-x', `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty('--spot-y', `${e.clientY - rect.top}px`);
  };

  const handleTeaserFile = (file: File | null) => {
    if (!file) return;
    try {
      window.sessionStorage.setItem('kacrystal_handoff_name', file.name);
    } catch {
      // ignore
    }
    navigate('/studio/?handoff=1');
  };

  return (
    <div data-page="home">
      {/* PLATE 01 — 2.6s LIGHT SEAM SPLASH INTRO */}
      <SplashIntro />

      {/* PLATE 02 — HERO (Composition A: Product Right, Type Left) */}
      <section
        data-plate="01"
        aria-label="الواجهة الرئيسية"
        className="plate bg-[#050506]"
      >
        <img
          src={resolveSceneAsset('assets/scenes/S01_Cover.png')}
          alt="مكعب كريستال بصري يحتوي صورة عائلة منقوشة ثلاثيًا بعمق، على قاعدة ذهبية مضيئة."
          fetchPriority="high"
          loading="eager"
          decoding="async"
          width={2048}
          height={1152}
          className="ka-hero-media absolute inset-0 w-full h-full object-cover object-right pointer-events-none select-none"
        />
        {/* Measured scrim protecting the left-side typography */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(5,5,6,0.92) 0%, rgba(5,5,6,0.74) 42%, rgba(5,5,6,0.18) 72%, rgba(5,5,6,0.35) 100%), linear-gradient(180deg, rgba(5,5,6,0.55) 0%, transparent 25%, transparent 75%, rgba(5,5,6,0.85) 100%)',
          }}
        />
        {/* Ambient gold dust drifting through the hero light */}
        <GoldDustField className="absolute inset-0" testId="hero-gold-dust" />

        {/* In RTL grid, justify-end places this block cleanly over the dark LEFT side */}
        <div className="ka-container relative z-10 pt-24 pb-16 flex justify-end">
          <div className="w-full lg:w-[40%] max-w-[540px] text-right space-y-5">
            <div className="ka-hero-rise flex justify-start pb-2" style={{ '--rise-delay': '2100ms' } as React.CSSProperties}>
              <span className="eyebrow">UNITED ARAB EMIRATES · PERSONALIZED LUXURY</span>
            </div>

            <h1
              className="ka-hero-rise font-ar-display text-[#F7F2E8] leading-[1.35] text-balance m-0"
              style={{ fontSize: 'clamp(36px, 4.6vw, 72px)', '--rise-delay': '2300ms' } as React.CSSProperties}
            >
              ذكرياتٌ محفورةٌ <span className="ka-gold-shimmer">في الضوء.</span>
            </h1>

            <p className="ka-hero-rise text-[#E8EDF2]/80 text-base md:text-lg max-w-md leading-relaxed pt-1" style={{ '--rise-delay': '2550ms' } as React.CSSProperties}>
              نحوّل صورتك إلى كتلة ضوء تبقى للأبد.
            </p>

            <div className="ka-hero-rise pt-2 flex flex-wrap items-center gap-6" style={{ '--rise-delay': '2800ms' } as React.CSSProperties}>
              <AppLink to="/studio/" className="btn btn--primary ka-btn-halo">
                ابدأ ذكراك
              </AppLink>
              <AppLink to="/collections/" className="btn btn--text">
                شاهد المتجر
              </AppLink>
            </div>
          </div>
        </div>

        {/* Bottom-left plate number & animated 1px gold scroll cue */}
        <div className="absolute bottom-7 left-8 md:left-16 z-10 flex items-center gap-4">
          <span className="text-[11px] text-[#E8EDF2]/65 flex items-center gap-1.5">
            <span className="font-en-label tracking-[0.16em]">01</span>
            <span aria-hidden="true">—</span>
            <span>الضوء</span>
          </span>
          <div className="w-[1px] h-9 bg-[#C8A96A]/70 animate-scroll-line" aria-hidden="true" />
        </div>
      </section>

      {/* PLATE 03 — THE PROMISE (Composition B: Full-bleed macro + bottom scrim, pure silence) */}
      <section
        data-plate="02"
        aria-label="الفكرة الكبرى"
        className="plate items-end pb-16 md:pb-24"
      >
        <img
          src={resolveSceneAsset('assets/scenes/S02_BigIdea.png')}
          alt="تفصيل ماكرو لنقاط النقش الضوئية داخل الكريستال البصري."
          loading="lazy"
          decoding="async"
          width={2048}
          height={1152}
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(5,5,6,0.45) 0%, rgba(5,5,6,0.22) 40%, rgba(5,5,6,0.92) 92%)',
          }}
        />
        <div className="ka-container relative z-10 flex flex-col items-start gap-4" data-reveal>
          <span className="eyebrow">THE BIG IDEA</span>
          <h2
            className="font-ar-display text-[#F7F2E8] max-w-3xl leading-[1.2] text-balance"
            style={{ fontSize: 'clamp(30px, 4.2vw, 60px)' }}
          >
            «نحن لا نبيع الكريستال… نمنح اللحظات عمرًا أطول.»
          </h2>
          <p className="font-en-label text-xs tracking-[0.22em] text-[#C8A96A]/85 uppercase">
            WE DON&apos;T SELL CRYSTAL. WE PRESERVE MOMENTS.
          </p>
        </div>
        <span className="absolute top-8 left-8 md:left-16 text-[11px] text-[#E8EDF2]/65 flex items-center gap-1.5">
          <span className="font-en-label tracking-[0.16em]">02</span>
          <span aria-hidden="true">—</span>
          <span>الوعد</span>
        </span>
      </section>

      {/* PLATE 04 — OUR UNIVERSE (Composition E: 6 Collections interactive rail) */}
      <section
        data-plate="03"
        aria-label="عالم الأشكال"
        className="plate plate--tall bg-[#050506]"
      >
        <img
          src={resolveSceneAsset('assets/scenes/S05_Universe.png')}
          alt="تشكيلة منتجات KA CRYSTAL من تعليقات السيارة والميداليات والمكعبات المضيئة."
          loading="lazy"
          decoding="async"
          width={2048}
          height={1152}
          className={`absolute inset-0 w-full h-full object-cover object-right transition-all duration-700 pointer-events-none ${
            hoveredCollection ? 'brightness-90' : 'brightness-100'
          }`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(5,5,6,0.94) 0%, rgba(5,5,6,0.8) 46%, rgba(5,5,6,0.28) 100%)',
          }}
        />

        <div className="ka-container relative z-10 py-20 flex justify-end">
          <div className="w-full lg:w-[54%] space-y-7" data-reveal>
            <span className="eyebrow">OUR UNIVERSE</span>
            <h2
              className="font-ar-display text-[#F7F2E8] leading-[1.12] text-balance"
              style={{ fontSize: 'clamp(32px, 4vw, 60px)' }}
            >
              ذكرى واحدة… بلا حدود من الأشكال.
            </h2>
            <p className="text-[#E8EDF2]/75 text-base md:text-lg">
              {activeCollection
                ? `${activeCollection.name_ar}: ${activeCollection.meaning_ar}`
                : 'ست مجموعات… كلٌّ منها يحمل معنى مختلفًا.'}
            </p>

            {/* 6 collection links — plain links when JS off, interactive meaning preview on hover */}
            <div className="flex flex-wrap gap-3 pt-2">
              {COLLECTIONS.map((col) => (
                <AppLink
                  key={col.id}
                  to={`/collections/?c=${col.slug}`}
                  onMouseEnter={() => setHoveredCollection(col.id)}
                  onMouseLeave={() => setHoveredCollection(null)}
                  onFocus={() => setHoveredCollection(col.id)}
                  onBlur={() => setHoveredCollection(null)}
                  className={`chip ${hoveredCollection === col.id ? 'is-active' : ''}`}
                >
                  {col.name_ar}
                </AppLink>
              ))}
            </div>

            <div className="pt-2 h-6 flex items-center gap-3 text-xs text-[#C8A96A]">
              <span className="w-8 h-[1px] bg-[#C8A96A]/60" aria-hidden="true" />
              <span>
                {activeCollection
                  ? `من ${activeCollection.from_aed} د.إ · إرشادي`
                  : 'اختر مجموعة لاستعراض الأشكال'}
              </span>
            </div>
          </div>
        </div>
        <span className="absolute top-8 left-8 md:left-16 text-[11px] text-[#E8EDF2]/40 flex items-center gap-1.5">
          <span className="font-en-label tracking-[0.16em]">03</span>
          <span aria-hidden="true">—</span>
          <span>الأشكال</span>
        </span>
      </section>

      {/* PLATE 05 — THE HERO PIECE (Composition A mirrored layout + optional interactive 3D showcase) */}
      <section
        data-plate="04"
        aria-label="القطعة البطلة"
        className="plate bg-[#050506]"
      >
        <img
          src={resolveSceneAsset(heroPiece.image)}
          alt="قطعة كريستال مضيئة LED متعددة الأوجه تتوسط المجلس."
          loading="lazy"
          decoding="async"
          width={2048}
          height={1152}
          style={{ objectPosition: cropToObjectPosition(heroPiece.crop) }}
          className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-700 ${
            heroViewMode === '3d' ? 'opacity-20' : 'opacity-100'
          }`}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(90deg, rgba(5,5,6,0.92) 0%, rgba(5,5,6,0.72) 45%, rgba(5,5,6,0.2) 100%)',
          }}
        />
        <div className="ka-container relative z-10 py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 lg:order-2 flex justify-center">
            {heroViewMode === '3d' ? (
              <Suspense
                fallback={
                  <div className="w-full max-w-[440px] aspect-square border border-[rgba(200,169,106,0.2)] rounded-[4px] bg-[#0b0b0d]" />
                }
              >
                <div className="w-full max-w-[440px]">
                  <CrystalViewport3D
                    modelId="faceted"
                    withLedBase={true}
                    lightOn={true}
                    kelvin={3200}
                    intensity={80}
                    showCalibrationLattice={true}
                    posterSrc={resolveSceneAsset(heroPiece.image)}
                    posterAlt="معاينة ثلاثية الأبعاد للقطعة البطلة"
                    testId="hero-piece-3d"
                  />
                </div>
              </Suspense>
            ) : null}
          </div>

          <div className="lg:col-span-6 lg:order-1 space-y-6" data-reveal>
            <span className="eyebrow">THE HERO PIECE</span>
            <h2
              className="font-ar-display text-[#F7F2E8] leading-[1.28] text-balance"
              style={{ fontSize: 'clamp(32px, 3.8vw, 54px)' }}
            >
              قطعةٌ تتصدّر المجلس… وتُروى حكايتها.
            </h2>
            <p className="text-[#E8EDF2]/78 text-base md:text-lg leading-relaxed">
              صورة العائلة، محفورة بأبعادها الثلاثة، ومضيئة من الداخل.
            </p>

            {/* Unboxed typographic specs derived from data */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#E8EDF2]/70 border-y border-[rgba(200,169,106,0.18)] py-3">
              <span>كريستال بصري</span>
              <span aria-hidden="true">·</span>
              <span>نقش ليزر 3D</span>
              {heroPiece.led && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>إضاءة متعددة الألوان</span>
                  <span aria-hidden="true">·</span>
                  <span>ريموت اختياري</span>
                </>
              )}
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-sm text-[#E8EDF2]/65">من</span>
              <span className="num-tabular text-2xl text-[#C8A96A]">
                {heroPiece.price_aed.toLocaleString('en-US')}
              </span>
              <span className="text-sm text-[#C8A96A]">د.إ</span>
              <sup className="text-[10px] text-[#E8EDF2]/65 mr-1">سعر إرشادي</sup>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <AppLink to={`/studio/?p=${heroPiece.slug}`} className="btn btn--primary">
                تخصيص هذه القطعة
              </AppLink>
              <button
                type="button"
                onClick={() => setHeroViewMode((m) => (m === 'photo' ? '3d' : 'photo'))}
                className="btn btn--ghost"
              >
                {heroViewMode === '3d' ? 'صورة المعرض' : 'معاينة 3D تفاعلية'}
              </button>
            </div>
          </div>
        </div>
        <span className="absolute top-8 left-8 md:left-16 text-[11px] text-[#E8EDF2]/40 flex items-center gap-1.5">
          <span className="font-en-label tracking-[0.16em]">04</span>
          <span aria-hidden="true">—</span>
          <span>القطعة</span>
        </span>
      </section>

      {/* PLATE 06 — THE CRAFT (Composition D: Left 3 numbered rows + Right craft visual) */}
      <section
        data-plate="05"
        aria-label="الحرفة والتقنية"
        className="plate bg-[#0b0b0d] py-20"
      >
        <div className="ka-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-8" data-reveal>
            <div className="space-y-3">
              <span className="eyebrow">THE CRAFT</span>
              <h2
                className="font-ar-display text-[#F7F2E8] leading-[1.15]"
                style={{ fontSize: 'clamp(30px, 3.6vw, 52px)' }}
              >
                دقةٌ تحت السطح… يكشفها الضوء.
              </h2>
            </div>

            <div className="divide-y divide-[rgba(200,169,106,0.2)] border-y border-[rgba(200,169,106,0.2)]">
              <div className="ka-craft-row py-5 flex items-baseline gap-5">
                <span className="ka-craft-index font-en-label text-xs tracking-[0.18em] text-[#C8A96A]">
                  01 MAP
                </span>
                <p className="text-sm md:text-base text-[#E8EDF2]/80 m-0">
                  نرسم صورتك في ملايين نقطة داخل الكريستال.
                </p>
              </div>
              <div className="ka-craft-row py-5 flex items-baseline gap-5">
                <span className="ka-craft-index font-en-label text-xs tracking-[0.18em] text-[#C8A96A]">
                  02 ENGRAVE
                </span>
                <p className="text-sm md:text-base text-[#E8EDF2]/80 m-0">
                  الليزر يكتب داخل الزجاج… لا على سطحه.
                </p>
              </div>
              <div className="ka-craft-row py-5 flex items-baseline gap-5">
                <span className="ka-craft-index font-en-label text-xs tracking-[0.18em] text-[#C8A96A]">
                  03 ILLUMINATE
                </span>
                <p className="text-sm md:text-base text-[#E8EDF2]/80 m-0">
                  الضوء يوقظ النقش من الداخل.
                </p>
              </div>
            </div>

            <div>
              <AppLink to="/craft/" className="btn btn--text">
                كيف نصنعها
              </AppLink>
            </div>
          </div>

          <div className="lg:col-span-7" data-reveal>
            <div className="relative overflow-hidden border border-[rgba(200,169,106,0.18)] rounded-[2px]">
              <img
                src={resolveSceneAsset('assets/scenes/S06_Craft.png')}
                alt="مراحل النقش بالليزر ثلاثي الأبعاد داخل الكريستال البصري."
                loading="lazy"
                decoding="async"
                width={2048}
                height={1152}
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>
        <span className="absolute top-8 left-8 md:left-16 text-[11px] text-[#E8EDF2]/40 flex items-center gap-1.5">
          <span className="font-en-label tracking-[0.16em]">05</span>
          <span aria-hidden="true">—</span>
          <span>الحرفة</span>
        </span>
      </section>

      {/* PLATE 07 — STUDIO TEASER (Composition D reversed: interactive handoff dropzone) */}
      <section
        data-plate="06"
        aria-label="مدخل استوديو التخصيص"
        className="plate bg-[#050506] py-20"
      >
        <img
          src={resolveSceneAsset('assets/scenes/S11_ARPreview.png')}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          width={2048}
          height={1152}
          className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#050506] via-[#050506]/80 to-[#050506]"
        />

        <div className="ka-container relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6" data-reveal>
            <label
              onPointerMove={trackSpotlight}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                const file = e.dataTransfer.files?.[0] ?? null;
                handleTeaserFile(file);
              }}
              className={`ka-spotlight block cursor-pointer p-10 md:p-14 border border-dashed rounded-[4px] text-center transition-colors duration-300 bg-[#0b0b0d]/70 backdrop-blur-md ${
                isDraggingOver
                  ? 'border-[#F1DCA8] bg-[#17171b]/80'
                  : 'border-[rgba(200,169,106,0.4)] hover:border-[#C8A96A]'
              }`}
            >
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => handleTeaserFile(e.target.files?.[0] ?? null)}
              />
              <UploadIcon className="w-7 h-7 text-[#C8A96A] mx-auto mb-4" strokeWidth={1.5} />
              <p className="text-base md:text-lg text-[#F7F2E8] mb-2">
                اسحب صورتك هنا — أو اضغط للاختيار
              </p>
              <p className="text-xs text-[#E8EDF2]/65 m-0">تبقى الصورة على جهازك.</p>
            </label>
          </div>

          <div className="lg:col-span-6 space-y-6" data-reveal>
            <span className="eyebrow">PERSONALIZATION STUDIO</span>
            <h2
              className="font-ar-display text-[#F7F2E8] leading-[1.15]"
              style={{ fontSize: 'clamp(32px, 4vw, 56px)' }}
            >
              صورك… شكلك… وحكايتك.
            </h2>
            <p className="text-[#E8EDF2]/75 text-base md:text-lg max-w-md">
              ارفع صورتك، اختر الشكل، اضبط العمق والضوء، وشاهد النتيجة داخل الكريستال قبل الطلب.
            </p>
            <div>
              <AppLink to="/studio/" className="btn btn--primary">
                افتح الاستوديو
              </AppLink>
            </div>
          </div>
        </div>
        <span className="absolute top-8 left-8 md:left-16 text-[11px] text-[#E8EDF2]/40 flex items-center gap-1.5">
          <span className="font-en-label tracking-[0.16em]">06</span>
          <span aria-hidden="true">—</span>
          <span>الاستوديو</span>
        </span>
      </section>

      {/* PLATE 08 — THE JOURNEY (Composition C: Center type + 21:9 letterbox band) */}
      <section
        data-plate="07"
        aria-label="رحلة العميل"
        className="plate bg-[#0b0b0d] py-20"
      >
        <div className="ka-container space-y-12" data-reveal>
          <div className="max-w-2xl space-y-3">
            <span className="eyebrow">THE JOURNEY</span>
            <h2
              className="font-ar-display text-[#F7F2E8] leading-[1.15]"
              style={{ fontSize: 'clamp(30px, 3.8vw, 54px)' }}
            >
              من الذكرى إلى التحفة… في ثلاث خطوات.
            </h2>
          </div>

          <div className="w-full aspect-[21/9] overflow-hidden border border-[rgba(200,169,106,0.2)] rounded-[2px]">
            <img
              src={resolveSceneAsset('assets/scenes/S12_Journey.png')}
              alt="رحلة العميل من رفع الصورة إلى الاعتماد الرقمي ثم التسليم في علبة KA CRYSTAL."
              loading="lazy"
              decoding="async"
              width={2048}
              height={1152}
              className="w-full h-full object-cover object-center ka-kenburns"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-2 border-t border-[rgba(200,169,106,0.2)]">
            <div className="ka-journey-step pt-6 space-y-2">
              <div className="font-en-label text-xs tracking-[0.2em] text-[#C8A96A]">
                01 CREATE
              </div>
              <h3 className="text-xl text-[#F7F2E8] font-medium m-0">أنشئ</h3>
              <p className="text-sm text-[#E8EDF2]/70 m-0">
                ارفع صورتك، اختر الشكل، وشاهد النتيجة.
              </p>
            </div>
            <div className="ka-journey-step pt-6 space-y-2">
              <div className="font-en-label text-xs tracking-[0.2em] text-[#C8A96A]">
                02 APPROVE
              </div>
              <h3 className="text-xl text-[#F7F2E8] font-medium m-0">اعتمد</h3>
              <p className="text-sm text-[#E8EDF2]/70 m-0">
                لا نقش قبل موافقتك على المعاينة.
              </p>
            </div>
            <div className="ka-journey-step pt-6 space-y-2">
              <div className="font-en-label text-xs tracking-[0.2em] text-[#C8A96A]">
                03 RECEIVE
              </div>
              <h3 className="text-xl text-[#F7F2E8] font-medium m-0">استلم</h3>
              <p className="text-sm text-[#E8EDF2]/70 m-0">
                نصنع، نفحص، ونسلّم في علبة KA CRYSTAL.
              </p>
            </div>
          </div>
        </div>
        <span className="absolute top-8 left-8 md:left-16 text-[11px] text-[#E8EDF2]/40 flex items-center gap-1.5">
          <span className="font-en-label tracking-[0.16em]">07</span>
          <span aria-hidden="true">—</span>
          <span>الرحلة</span>
        </span>
      </section>

      {/* PLATE 09 — TWO DOORS (55/45 split panels) */}
      <section
        data-plate="08"
        aria-label="بوابتان للأفراد والشركات"
        className="plate bg-[#050506] py-20"
      >
        <div className="ka-container grid grid-cols-1 lg:grid-cols-12 gap-6" data-reveal>
          <AppLink
            to="/collections/"
            onPointerMove={trackSpotlight}
            className="ka-spotlight lg:col-span-7 group relative min-h-[42svh] lg:min-h-[62svh] flex items-end p-8 md:p-12 border border-[rgba(200,169,106,0.2)] hover:border-[#C8A96A] rounded-[2px] overflow-hidden transition-colors duration-500"
          >
            <img
              src={resolveSceneAsset('assets/scenes/S07_Collections.png')}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:opacity-45 group-hover:brightness-105 transition-all duration-700"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#050506] via-[#050506]/60 to-transparent"
            />
            <div className="relative z-10 space-y-3">
              <span className="eyebrow">PRIVATE GIFTING</span>
              <h2 className="font-ar-display text-3xl md:text-5xl text-[#F7F2E8] m-0">
                للأفراد
              </h2>
              <p className="text-sm md:text-base text-[#E8EDF2]/75 m-0">
                هدية تحمل صورتك. ← المتجر
              </p>
            </div>
          </AppLink>

          <AppLink
            to="/corporate/"
            onPointerMove={trackSpotlight}
            className="ka-spotlight lg:col-span-5 group relative min-h-[42svh] lg:min-h-[62svh] flex items-end p-8 md:p-12 border border-[rgba(200,169,106,0.2)] hover:border-[#C8A96A] rounded-[2px] overflow-hidden transition-colors duration-500"
          >
            <img
              src={resolveSceneAsset('assets/scenes/S09_Ecosystem.png')}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="absolute inset-0 w-full h-full object-cover opacity-35 group-hover:opacity-45 group-hover:brightness-105 transition-all duration-700"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#050506] via-[#050506]/60 to-transparent"
            />
            <div className="relative z-10 space-y-3">
              <span className="eyebrow">CORPORATE GIFTING</span>
              <h2 className="font-ar-display text-3xl md:text-5xl text-[#F7F2E8] m-0">
                للشركات
              </h2>
              <p className="text-sm md:text-base text-[#E8EDF2]/75 m-0">
                ذكريات بحجم علامتك. ← الشركات
              </p>
            </div>
          </AppLink>
        </div>
        <span className="absolute top-8 left-8 md:left-16 text-[11px] text-[#E8EDF2]/40 flex items-center gap-1.5">
          <span className="font-en-label tracking-[0.16em]">08</span>
          <span aria-hidden="true">—</span>
          <span>البوابتان</span>
        </span>
      </section>

      {/* PLATE 10 — TRUST STRIP (Compact typographic stillness, no images) */}
      <section
        data-plate="09"
        aria-label="الضمان والخصوصية"
        className="plate plate--compact bg-[#0b0b0d] border-y border-[rgba(200,169,106,0.16)]"
      >
        <div className="ka-container py-16" data-reveal>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 divide-y sm:divide-y-0 sm:divide-x sm:divide-x-reverse divide-[rgba(200,169,106,0.18)] text-center">
            <div className="pt-4 sm:pt-0 sm:px-4">
              <p className="text-base text-[#E8EDF2]/75 m-0">
                صورتك <span className="text-[#C8A96A]">لا تترك</span> جهازك
              </p>
            </div>
            <div className="pt-4 sm:pt-0 sm:px-4">
              <p className="text-base text-[#E8EDF2]/75 m-0">
                لا نقش قبل <span className="text-[#C8A96A]">اعتمادك</span>
              </p>
            </div>
            <div className="pt-4 sm:pt-0 sm:px-4">
              <p className="text-base text-[#E8EDF2]/75 m-0">
                <span className="text-[#C8A96A]">كريستال</span> بصري
              </p>
            </div>
            <div className="pt-4 sm:pt-0 sm:px-4">
              <p className="text-base text-[#E8EDF2]/75 m-0">
                تغليف <span className="text-[#C8A96A]">توقيع الدار</span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PLATE 11 — CLOSING (Composition F: Full-screen type + single gold line) */}
      <section
        data-plate="10"
        aria-label="الختام"
        className="plate bg-[#050506]"
      >
        <img
          src={resolveSceneAsset('assets/textures/closing-fade.webp')}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover opacity-60 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#050506] via-[#050506]/45 to-[#050506]/85"
        />
        {/* Closing-plate ember dust rising toward the next chapter */}
        <GoldDustField className="absolute inset-0" density={0.00006} testId="closing-gold-dust" />

        <div className="ka-container relative z-10 text-center space-y-8" data-reveal>
          <span className="font-en-label text-xs tracking-[0.26em] text-[#C8A96A] uppercase block">
            THE NEXT CHAPTER
          </span>
          <h2
            className="font-ar-display text-[#F7F2E8] mx-auto max-w-3xl leading-[1.15] text-balance"
            style={{ fontSize: 'clamp(36px, 5vw, 72px)' }}
          >
            الذكرى القادمة… تبدأ من هنا.
          </h2>
          <div className="w-20 h-[1px] bg-[#C8A96A]/65 mx-auto" aria-hidden="true" />
          <div className="pt-2 flex flex-col items-center gap-4">
            <AppLink to="/studio/" className="btn btn--primary ka-btn-halo">
              ابدأ الآن
            </AppLink>
            <span className="font-en-label text-xs tracking-[0.22em] text-[#E8EDF2]/65">
              Kacrystal.com
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
