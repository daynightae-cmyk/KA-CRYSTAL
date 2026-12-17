import React, { useMemo, useState } from 'react';
import {
  ADDONS,
  ADDONS_META,
  COLLECTIONS,
  CollectionId,
  DUPLICATE_LADDER,
  PRODUCTS,
  PRODUCT_SAMPLE_SLUG,
  getProductAnglePaths,
  getSampleFramePaths,
  resolveSceneAsset,
} from '../data/siteData';
import { SortOption, computeBlockPriceForMm } from '../utils/logic';
import { filterCatalog } from '../utils/catalogSearch';
import { AppLink, useAppRouter } from '../components/AppRouterContext';
import { GoldDustField } from '../components/GoldDustField';
import { CloseIcon, SearchIcon } from '../components/Icons';
import { SampleRotator } from '../components/SampleRotator';
import { MultiAngleCard } from '../components/MultiAngleCard';
import { usePageMeta } from '../seo/usePageMeta';

const SIZE_COMPARATOR_BLOCKS = [50, 100, 130, 150];

export const StorePage: React.FC = () => {
  const { search, navigate } = useAppRouter();
  const params = new URLSearchParams(search);
  const rawC = params.get('c') ?? 'all';
  const rawSortParam = params.get('sort');
  const rawSort: SortOption =
    rawSortParam === 'price-asc' ||
    rawSortParam === 'price-desc' ||
    rawSortParam === 'size'
      ? rawSortParam
      : 'latest';
  const rawQ = params.get('q') ?? '';

  const validCollection: CollectionId | 'all' = COLLECTIONS.some((c) => c.id === rawC)
    ? (rawC as CollectionId)
    : 'all';
  const activeCollectionMeta = COLLECTIONS.find((c) => c.id === validCollection);

  usePageMeta({
    title: activeCollectionMeta
      ? `${activeCollectionMeta.name_ar} | متجر KA CRYSTAL`
      : 'المتجر — كل الأشكال والمجموعات | KA CRYSTAL',
    description: activeCollectionMeta
      ? `${activeCollectionMeta.name_ar}: ${activeCollectionMeta.meaning_ar} — ابتداءً من ${activeCollectionMeta.from_aed} د.إ (إرشادي).`
      : 'استعرض 17 قطعة كريستال بصري في 6 مجموعات بأسعار إرشادية واضحة، مع عارض 8 زوايا ومقارنة المقاسات.',
    path: validCollection === 'all' ? '/collections/' : `/collections/?c=${validCollection}`,
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
        {
          '@type': 'ListItem',
          position: 2,
          name: activeCollectionMeta ? activeCollectionMeta.name_ar : 'المتجر',
          item:
            validCollection === 'all'
              ? 'https://kacrystal.com/collections/'
              : `https://kacrystal.com/collections/?c=${validCollection}`,
        },
      ],
    },
  });

  const [selectedSizeMm, setSelectedSizeMm] = useState<number>(100);

  const visibleProducts = useMemo(
    () =>
      filterCatalog(PRODUCTS, COLLECTIONS, {
        collection: validCollection,
        sort: rawSort,
        query: rawQ,
      }),
    [validCollection, rawSort, rawQ]
  );

  const sampleProduct = useMemo(
    () => PRODUCTS.find((p) => p.slug === PRODUCT_SAMPLE_SLUG) ?? PRODUCTS[0],
    []
  );
  const sampleFrames = useMemo(() => getSampleFramePaths(), []);
  const ledProducts = useMemo(() => PRODUCTS.filter((p) => p.collection === 'led'), []);
  const rotatingAddon = useMemo(
    () => ADDONS.find((a) => a.id === 'led-rotating-base'),
    []
  );

  const selectedBlockPrice = computeBlockPriceForMm(PRODUCTS, selectedSizeMm);

  const buildFilterHref = (nextC: string, nextSort: string, nextQ: string = rawQ) => {
    const q = new URLSearchParams();
    if (nextC !== 'all') q.set('c', nextC);
    if (nextSort !== 'latest') q.set('sort', nextSort);
    if (nextQ.trim()) q.set('q', nextQ.trim());
    const qs = q.toString();
    return qs ? `/collections/?${qs}` : '/collections/';
  };

  const updateSortUrl = (nextSort: string) => {
    // Keep the viewport on the grid when sorting; the URL stays shareable.
    navigate(buildFilterHref(validCollection, nextSort), { scroll: false });
  };

  const updateQuery = (nextQ: string) => {
    // Typing replaces the history entry (no history spam) and never scrolls away.
    navigate(buildFilterHref(validCollection, rawSort, nextQ), {
      replace: true,
      scroll: false,
    });
  };

  const trimmedQuery = rawQ.trim();

  const scrollToGrid = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const grid = document.getElementById('store-grid');
    if (grid) {
      e.preventDefault();
      grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div data-page="store">
      {/* Plate 1 — THE ROOM (72svh, no CTA) */}
      <section className="relative min-h-[72svh] flex items-end pt-28 pb-16 md:pb-24 overflow-hidden bg-[#050506]">
        <img
          src={resolveSceneAsset('assets/scenes/S07_Collections.png')}
          alt="قطع كريستال محفورة على رخام أسود في غرفة KA CRYSTAL."
          loading="eager"
          decoding="async"
          width={2048}
          height={1152}
          className="absolute inset-0 w-full h-full object-cover object-center opacity-45 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 85% 75% at 50% 45%, rgba(5,5,6,0.38) 0%, rgba(5,5,6,0.86) 76%, #050506 100%)',
          }}
        />
        {/* Sparse gold dust drifting over the display room */}
        <GoldDustField className="absolute inset-0" density={0.00005} testId="store-gold-dust" />
        <div className="ka-container relative z-10 max-w-3xl mx-auto text-center space-y-5">
          <span className="ka-hero-rise eyebrow justify-center" style={{ '--rise-delay': '150ms' } as React.CSSProperties}>THE STORE</span>
          <h1
            className="ka-hero-rise font-ar-display text-[#F7F2E8] leading-[1.2] m-0"
            style={{ fontSize: 'clamp(36px, 4.6vw, 66px)', '--rise-delay': '320ms' } as React.CSSProperties}
          >
            لكل شكل… معنى.
          </h1>
          <p className="ka-hero-rise text-[#E8EDF2]/80 text-base md:text-lg m-0" style={{ '--rise-delay': '500ms' } as React.CSSProperties}>
            سبعة عشر شكلًا… كلٌّ منها يحمل ذكرى مختلفة.
          </p>
          <div className="ka-divider-draw w-[40%] max-w-[260px] h-[1px] bg-[#C8A96A]/70 mx-auto" aria-hidden="true" />
          <p className="ka-hero-rise text-[11px] text-[#C8A96A]/85 m-0" style={{ '--rise-delay': '750ms' } as React.CSSProperties}>
            <span className="num-tabular">17</span> قطعة · <span className="num-tabular">6</span> مجموعات
          </p>
        </div>
      </section>

      {/* Plate 2 — THE SAMPLE (100svh, 58% 8-frame rotator + 42% glass spec panel) */}
      <section className="relative min-h-[100svh] flex items-center py-20 border-t border-[rgba(200,169,106,0.16)] bg-[#050506]">
        <div className="ka-container grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Right in RTL (42% / 5 cols on desktop, order-2 on mobile) */}
          <div className="order-2 lg:order-1 lg:col-span-5">
            <div className="panel space-y-6">
              <div className="space-y-2">
                <span className="eyebrow">SIGNATURE SAMPLE</span>
                <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
                  {sampleProduct.name_ar}
                </h2>
                <p className="font-en-label text-xs tracking-[0.12em] text-[#E8EDF2]/65 m-0">
                  {sampleProduct.size}
                </p>
              </div>

              <div className="pt-3 border-t border-[rgba(200,169,106,0.18)] flex items-baseline gap-2">
                <span className="text-sm text-[#E8EDF2]/65">من</span>
                <span className="num-tabular text-3xl text-[#C8A96A]">
                  {sampleProduct.price_aed.toLocaleString('en-US')}
                </span>
                <span className="text-base text-[#C8A96A]">د.إ</span>
                <sup className="text-[11px] text-[#E8EDF2]/65">إرشادي</sup>
              </div>

              <ul className="space-y-2.5 text-sm text-[#E8EDF2]/80 list-none p-0 m-0 border-y border-[rgba(232,237,242,0.08)] py-4">
                {sampleProduct.bullets_ar.map((bullet) => (
                  <li key={bullet} className="flex items-center gap-3">
                    <span className="w-3 h-[1px] bg-[#C8A96A]" aria-hidden="true" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-3">
                <AppLink to={`/studio/?p=${sampleProduct.slug}`} className="btn btn--primary flex-1">
                  ابدأ التخصيص
                </AppLink>
                <a
                  href="#store-grid"
                  onClick={scrollToGrid}
                  className="btn btn--ghost"
                >
                  كل الأشكال
                </a>
              </div>

              <p className="text-xs text-[#E8EDF2]/65 m-0">
                الصور من القطعة نفسها… الإضاءة والزوايا ثابتة.
              </p>
            </div>
          </div>

          {/* Left in RTL (58% / 7 cols on desktop, order-1 on mobile) */}
          <div className="order-1 lg:order-2 lg:col-span-7 max-w-[600px] w-full mx-auto">
            <SampleRotator
              frames={sampleFrames}
              alt={`${sampleProduct.name_ar} — عينة بثماني زوايا`}
              width={720}
              height={900}
              initialIndex={0}
              reducedMotionIndex={2}
              autoRotateMs={2500}
              showHint={true}
              testId="store-sample-rotator"
            />
          </div>
        </div>
      </section>

      {/* Plate 3 — THE SIX COLLECTIONS (100svh editorial rows) */}
      <section className="min-h-[100svh] flex items-center border-t border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-20">
        <div className="ka-container space-y-10" data-reveal>
          <div className="space-y-3">
            <span className="eyebrow">SIX COLLECTIONS</span>
            <h2 className="font-ar-display text-3xl md:text-5xl text-[#F7F2E8] m-0">
              ست مجموعات… لكل مناسبة شكلها.
            </h2>
          </div>

          <div className="border-t border-[rgba(200,169,106,0.16)]">
            {COLLECTIONS.map((col) => {
              const pieceCount = PRODUCTS.filter((p) => p.collection === col.id).length;
              return (
                <AppLink
                  key={col.id}
                  to={`/collections/?c=${col.id}`}
                  className="collection-row"
                  data-testid={`collection-row-${col.id}`}
                >
                  <div className="collection-row__text flex-1 min-w-0 flex flex-col md:flex-row md:items-baseline md:justify-between gap-2 md:gap-8">
                    <div className="space-y-1">
                      <h3 className="font-ar-display text-2xl md:text-[34px] text-[#F7F2E8] leading-tight m-0">
                        {col.name_ar}
                      </h3>
                      <p className="text-sm text-[#E8EDF2]/65 m-0">{col.meaning_ar}</p>
                    </div>

                    <div className="flex items-center gap-6 shrink-0 text-sm">
                      <span className="text-[#E8EDF2]/65">{pieceCount} قطع</span>
                      <span className="text-[#C8A96A]">
                        من <span className="num-tabular">{col.from_aed.toLocaleString('en-US')}</span> د.إ
                      </span>
                    </div>
                  </div>

                  <div className="collection-row__thumb w-16 h-16 md:w-24 md:h-24 shrink-0 overflow-hidden rounded-[2px] border border-[rgba(200,169,106,0.2)] bg-[#050506]">
                    <img
                      src={resolveSceneAsset(col.hero_image)}
                      alt={col.name_ar}
                      width={600}
                      height={750}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </AppLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* Plate 4 — THE GRID (Sticky 56px filter bar + MultiAngleCard 3/2/1 grid) */}
      <section id="store-grid" className="border-t border-[rgba(200,169,106,0.16)] bg-[#050506]">
        {/* Header bar above sticky filter */}
        <div className="ka-container pt-14 pb-6 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="space-y-1">
            <span className="eyebrow">THE CATALOG</span>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
                كل القطع
              </h2>
              <span
                className="text-xs text-[#C8A96A]"
                role="status"
                aria-live="polite"
                data-testid="store-grid-count"
              >
                {visibleProducts.length} قطعة
                {trimmedQuery ? ` · نتائج «${trimmedQuery}»` : ''}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
            {/* URL-persisted catalog search: /collections/?q=… */}
            <form
              role="search"
              onSubmit={(e) => e.preventDefault()}
              className="relative flex-1 lg:w-80 lg:flex-none"
            >
              <label htmlFor="store-search" className="sr-only">
                ابحث في المتجر
              </label>
              <SearchIcon
                className="w-4 h-4 absolute right-3 top-1/2 -translate-y-1/2 text-[#C8A96A] pointer-events-none"
              />
              <input
                id="store-search"
                type="search"
                value={rawQ}
                onChange={(e) => updateQuery(e.target.value)}
                placeholder="ابحث باسم الشكل أو المقاس…"
                autoComplete="off"
                spellCheck={false}
                data-testid="store-search-input"
                className="ka-search-input w-full min-h-[44px] bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] pl-11 pr-9 py-2 placeholder:text-[#E8EDF2]/45 focus:outline-none focus:border-[#C8A96A]"
              />
              {rawQ && (
                <button
                  type="button"
                  onClick={() => updateQuery('')}
                  aria-label="مسح البحث"
                  data-testid="store-search-clear"
                  className="absolute left-1 top-1/2 -translate-y-1/2 w-9 h-9 inline-flex items-center justify-center rounded-[2px] text-[#E8EDF2]/70 hover:text-[#F1DCA8] transition-colors cursor-pointer bg-transparent border-0"
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              )}
            </form>

            <div className="flex items-center gap-3 shrink-0">
              <label htmlFor="store-sort" className="text-xs text-[#E8EDF2]/60">
                الترتيب
              </label>
              <select
                id="store-sort"
                value={rawSort}
                onChange={(e) => updateSortUrl(e.target.value)}
                className="bg-[#111114] text-[#F7F2E8] text-xs border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2 min-h-[44px]"
              >
                <option value="latest">الأحدث</option>
                <option value="price-asc">السعر ↑</option>
                <option value="price-desc">السعر ↓</option>
                <option value="size">الحجم</option>
              </select>
            </div>
          </div>
        </div>

        {/* Sticky 56px Glass Filter Strip with real anchor links */}
        <div className="sticky top-16 z-30 min-h-[56px] flex items-center bg-[#0b0b0d]/90 backdrop-blur-md border-y border-[rgba(200,169,106,0.18)]">
          <nav
            className="ka-container py-2 flex items-center gap-2 overflow-x-auto"
            aria-label="تصفية حسب المجموعة"
          >
            <AppLink
              to={buildFilterHref('all', rawSort)}
              scroll={false}
              aria-current={validCollection === 'all' ? 'true' : undefined}
              className={`chip ${validCollection === 'all' ? 'is-active' : ''}`}
            >
              الكل
            </AppLink>
            {COLLECTIONS.map((col) => {
              const isActive = validCollection === col.id;
              return (
                <AppLink
                  key={col.id}
                  to={buildFilterHref(col.id, rawSort)}
                  scroll={false}
                  aria-current={isActive ? 'true' : undefined}
                  className={`chip ${isActive ? 'is-active' : ''}`}
                >
                  {col.name_ar}
                </AppLink>
              );
            })}
          </nav>
        </div>

        {/* Product Grid */}
        <div className="ka-container py-14 md:py-20 space-y-12" aria-label="قائمة المنتجات">
          {visibleProducts.length === 0 ? (
            <div className="state py-20 items-center text-center" data-testid="store-empty-state">
              <p className="state__title">
                {trimmedQuery ? `لا نتائج لـ «${trimmedQuery}».` : 'لا شيء هنا بعد.'}
              </p>
              {trimmedQuery && (
                <p className="text-sm text-[#E8EDF2]/65 m-0">
                  جرّب اسم شكل (مكعب، قلب، تعليقة) أو مقاسًا (130).
                </p>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {trimmedQuery && (
                  <AppLink
                    to={buildFilterHref(validCollection, rawSort, '')}
                    replace
                    scroll={false}
                    className="btn btn--ghost"
                  >
                    مسح البحث
                  </AppLink>
                )}
                <AppLink to="/collections/" className="btn btn--ghost">
                  كل الأشكال
                </AppLink>
                <AppLink to="/studio/" className="btn btn--text">
                  أرسل صورتك… ونقترح الشكل
                </AppLink>
              </div>
            </div>
          ) : (
            <div
              data-testid="store-grid"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7"
            >
              {visibleProducts.map((item, idx) => (
                <MultiAngleCard key={item.id} product={item} eager={idx < 6} />
              ))}
            </div>
          )}

          {/* Subtle Studio fallback line below grid */}
          <div className="pt-6 border-t border-[rgba(200,169,106,0.14)] flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-[#E8EDF2]/65 m-0">لا تجد شكلك؟</p>
            <AppLink to="/studio/" className="btn btn--text">
              أرسل صورتك… ونقترح الشكل
            </AppLink>
          </div>
        </div>
      </section>

      {/* Plate 5 — THE LADDER (65svh Real-scale mm SVG + dynamic JSON price) */}
      <section className="min-h-[65svh] flex items-center border-y border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-20">
        <div className="ka-container grid grid-cols-1 lg:grid-cols-12 gap-10 items-center" data-reveal>
          <div className="lg:col-span-5 space-y-5">
            <span className="eyebrow">SCALE REFERENCE</span>
            <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
              كم كبير؟ — قارن المقاس قبل أن تختار.
            </h2>
            <p className="text-sm text-[#E8EDF2]/70 m-0">
              مقياس نسبي تقريبي بالنسبة لكف اليد (<span className="num-tabular">90 mm</span>).
            </p>
            <div className="space-y-3 pt-2">
              <div className="flex items-baseline justify-between gap-4">
                <label htmlFor="size-range" className="text-xs text-[#C8A96A]">
                  المقاس المحدد: <span className="num-tabular">{selectedSizeMm} mm</span>
                </label>
                {selectedBlockPrice !== null && (
                  <span
                    data-testid="ladder-active-price"
                    className="text-sm text-[#F1DCA8]"
                  >
                    من <span className="num-tabular">{selectedBlockPrice.toLocaleString('en-US')}</span> د.إ{' '}
                    <sup className="text-[10px] text-[#E8EDF2]/65">إرشادي</sup>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {SIZE_COMPARATOR_BLOCKS.map((mm) => (
                  <button
                    key={mm}
                    type="button"
                    aria-pressed={selectedSizeMm === mm}
                    onClick={() => setSelectedSizeMm(mm)}
                    className={`chip font-en-label ${selectedSizeMm === mm ? 'is-active' : ''}`}
                  >
                    {mm} mm
                  </button>
                ))}
              </div>
              <input
                id="size-range"
                type="range"
                min={0}
                max={3}
                step={1}
                value={SIZE_COMPARATOR_BLOCKS.indexOf(selectedSizeMm)}
                onChange={(e) => setSelectedSizeMm(SIZE_COMPARATOR_BLOCKS[Number(e.target.value)])}
                aria-valuetext={`${selectedSizeMm} مليمتر`}
                className="w-full accent-[#C8A96A]"
              />
            </div>
            <p className="text-xs text-[#E8EDF2]/65 m-0">
              المقاسات تقريبية ±2 مم. القطعة تصل مع قاعدة مناسبة لحجمها.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="panel flex items-center justify-center overflow-x-auto">
              <svg
                viewBox="0 0 640 250"
                className="w-full max-w-[620px] h-auto"
                role="img"
                aria-label="مقارنة مقاسات المكعبات 50 و 100 و 130 و 150 مليمتر بالنسبة لكف اليد"
              >
                {/* Reference Hand Silhouette (90mm baseline) */}
                <g transform="translate(36, 42)" opacity="0.58">
                  <path
                    d="M35 155 V95 C35 88 44 88 44 95 V115 V45 C44 37 54 37 54 45 V105 V32 C54 24 65 24 65 32 V105 V40 C65 32 76 32 76 40 V108 V62 C76 55 86 55 86 62 V125 C86 148 70 165 55 165 H45 C39 165 35 160 35 155 Z"
                    fill="none"
                    stroke="#E8EDF2"
                    strokeWidth="1.2"
                  />
                  <text
                    x="60"
                    y="192"
                    fill="rgba(232,237,242,0.72)"
                    fontSize="11"
                    textAnchor="middle"
                    fontFamily="Inter, sans-serif"
                  >
                    كف يد (90mm)
                  </text>
                </g>

                {SIZE_COMPARATOR_BLOCKS.map((mm, idx) => {
                  const xOffsets = [155, 235, 360, 505];
                  const pxSize = Math.round(mm * 0.72);
                  const yPos = 198 - pxSize;
                  const active = selectedSizeMm === mm;
                  const blockPrice = computeBlockPriceForMm(PRODUCTS, mm);
                  return (
                    <g
                      key={mm}
                      className="cursor-pointer"
                      onClick={() => setSelectedSizeMm(mm)}
                    >
                      <rect
                        x={xOffsets[idx]}
                        y={yPos}
                        width={pxSize}
                        height={pxSize}
                        fill={active ? 'rgba(200,169,106,0.14)' : 'rgba(232,237,242,0.03)'}
                        stroke={active ? '#F1DCA8' : 'rgba(200,169,106,0.28)'}
                        strokeWidth={active ? 1.8 : 1}
                      />
                      <text
                        x={xOffsets[idx] + pxSize / 2}
                        y={220}
                        fill={active ? '#F1DCA8' : 'rgba(232,237,242,0.72)'}
                        fontSize="12"
                        textAnchor="middle"
                        fontFamily="Inter, sans-serif"
                      >
                        {mm} mm
                      </text>
                      {active && blockPrice !== null && (
                        <text
                          x={xOffsets[idx] + pxSize / 2}
                          y={yPos - 10}
                          fill="#C8A96A"
                          fontSize="11"
                          textAnchor="middle"
                          fontFamily="Inter, sans-serif"
                        >
                          {blockPrice} AED
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      </section>

      {/* Plate 6 — THE LIGHT (80svh, 3 wide 16:9 LED cards + rotating base note) */}
      <section className="min-h-[80svh] flex items-center bg-[#050506] py-20">
        <div className="ka-container space-y-10" data-reveal>
          <div className="space-y-3">
            <span className="eyebrow">LED SPOTLIGHT</span>
            <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
              حين يصبح الضوء جزءًا من الذكرى.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {ledProducts.map((item) => {
              const angles = getProductAnglePaths(item.slug);
              return (
                <AppLink
                  key={item.id}
                  to={`/collections/${item.collection}/${item.slug}/`}
                  className="led-spot-card group block border border-[rgba(200,169,106,0.2)] hover:border-[#C8A96A] rounded-[2px] overflow-hidden bg-[#0b0b0d] transition-colors duration-500"
                >
                  <div className="aspect-[16/9] overflow-hidden relative bg-[#050506]">
                    <img
                      src={angles.a}
                      alt={item.name_ar}
                      width={600}
                      height={750}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-center"
                    />
                    <div className="led-spot-card__glow" aria-hidden="true" />
                    <div className="product-card__sweep" aria-hidden="true" />
                  </div>
                  <div className="p-5 space-y-2">
                    <h3 className="text-base text-[#F7F2E8] m-0">{item.name_ar}</h3>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="text-sm text-[#C8A96A] m-0">
                        من <span className="num-tabular">{item.price_aed.toLocaleString('en-US')}</span> د.إ{' '}
                        <sup className="text-[10px] text-[#E8EDF2]/65">إرشادي</sup>
                      </p>
                      {rotatingAddon && (
                        <span className="text-[11px] text-[#E8EDF2]/65">
                          + <span className="num-tabular">{rotatingAddon.price_aed}</span> د.إ قاعدة دوّارة
                        </span>
                      )}
                    </div>
                  </div>
                </AppLink>
              );
            })}
          </div>
        </div>
      </section>

      {/* Plate 7 — THE ADD-ONS (60svh, transparent options from data/addons.json) */}
      <section className="min-h-[60svh] flex items-center border-t border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-20">
        <div className="ka-container space-y-10" data-reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-3">
              <span className="eyebrow">ATELIER ADD-ONS</span>
              <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
                إضافات اختيارية عند الاعتماد.
              </h2>
            </div>
            <p className="text-xs text-[#C8A96A]/85 m-0" data-testid="addons-honesty-note">
              {ADDONS_META.note}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-[rgba(200,169,106,0.16)]">
            {ADDONS.map((addon) => (
              <div
                key={addon.id}
                className="py-5 border-b border-[rgba(200,169,106,0.16)] flex items-start justify-between gap-6"
              >
                <div className="space-y-1">
                  <h3 className="text-base text-[#F7F2E8] m-0">{addon.name_ar}</h3>
                  <p className="text-xs text-[#E8EDF2]/60 m-0">{addon.desc_ar}</p>
                </div>
                <span className="shrink-0 font-en-label text-sm text-[#C8A96A] pt-0.5">
                  + <span className="num-tabular">{addon.price_aed}</span> د.إ
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 text-xs text-[#E8EDF2]/65">
            {DUPLICATE_LADDER.map((tier) => (
              <div
                key={tier.copies}
                className="border border-[rgba(200,169,106,0.16)] bg-[#050506]/60 px-4 py-3 rounded-[2px] space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[#F1DCA8] font-medium">{tier.copies}</strong>
                  {tier.discount && (
                    <span className="font-en-label text-[#C8A96A]">−{tier.discount}</span>
                  )}
                </div>
                <p className="text-[11px] text-[#E8EDF2]/60 m-0 leading-relaxed">{tier.note_ar}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plate 8 — THE INVITATION (70svh) */}
      <section className="min-h-[70svh] flex items-center border-t border-[rgba(200,169,106,0.16)] bg-[#050506] py-24 text-center">
        <div className="ka-container max-w-2xl mx-auto space-y-6" data-reveal>
          <span className="eyebrow justify-center">YOUR NEXT MEMORY</span>
          <h2 className="font-ar-display text-3xl md:text-5xl text-[#F7F2E8] m-0">
            الذكرى القادمة… تبدأ من هنا.
          </h2>
          <p className="text-base text-[#E8EDF2]/70 m-0">
            أرسل صورتك… ونعدّ لك المعاينة قبل أن يبدأ الليزر.
          </p>
          <div className="pt-2">
            <AppLink to="/studio/" className="btn btn--primary">
              ابدأ ذكراك
            </AppLink>
          </div>
        </div>
      </section>
    </div>
  );
};
