import React, { useEffect, useMemo, useState } from 'react';
import {
  ADDONS,
  ADDONS_META,
  COLLECTIONS,
  PRODUCTS,
  ProductItem,
  getProductAnglePaths,
} from '../data/siteData';
import {
  buildProductInquiryMailto,
  filterAddonsForCollection,
  parseSizeMm,
} from '../utils/logic';
import { AppLink } from '../components/AppRouterContext';
import { CrystalViewport3D } from '../components/CrystalViewport3D';
import { SampleRotator } from '../components/SampleRotator';
import { MultiAngleCard } from '../components/MultiAngleCard';
import { productToModelId } from '../three/crystalModelSpecs';
import { usePageMeta } from '../seo/usePageMeta';

interface ProductPageProps {
  product: ProductItem;
}

const ANGLE_LABELS = ['ثلاثي الأرباع', 'أمامي', 'جانبي 90°', 'تفصيل الحافة'];

export const ProductPage: React.FC<ProductPageProps> = ({ product }) => {
  const [viewMode, setViewMode] = useState<'angles' | '3d'>('angles');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  const modelId = productToModelId(product.slug, product.collection);
  const collection = COLLECTIONS.find((c) => c.id === product.collection);
  const angles = useMemo(() => getProductAnglePaths(product.slug), [product.slug]);
  const compatibleAddons = useMemo(
    () => filterAddonsForCollection(ADDONS, product.collection),
    [product.collection]
  );

  useEffect(() => {
    setViewMode('angles');
    setSelectedAddonIds([]);
  }, [product.slug]);

  const pageUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://kacrystal.com/collections/${product.collection}/${product.slug}/`;

  const canonicalPath = `/collections/${product.collection}/${product.slug}/`;
  const canonicalUrl = `https://kacrystal.com${canonicalPath}`;
  const metaDesc = `${product.name_ar} (${product.size}) — ${product.bullets_ar.join(' · ')}. من ${product.price_aed} د.إ (إرشادي).`;
  const origin =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? window.location.origin
      : 'https://kacrystal.com';

  const productFaq = [
    {
      q: 'هل السعر نهائي؟',
      a: 'الأسعار إرشادية وتُعتمد عند الطلب، وغير شاملة 5٪ ضريبة قيمة مضافة.',
    },
    {
      q: 'هل يمكن تغيير الصورة بعد الطلب؟',
      a: 'لا يبدأ النقش قبل موافقتك على المعاينة الرقمية للصورة والنص.',
    },
    {
      q: 'كيف أعتني بالقطعة؟',
      a: 'امسحها بقطعة قماش ناعمة وجافة، وتجنّب المواد الكاشطة والمنظفات القوية.',
    },
  ];

  usePageMeta({
    title: `${product.name_ar} — ${product.size} | KA CRYSTAL`,
    description: metaDesc,
    path: canonicalPath,
    image: angles.hasMaster ? angles.masters[0] : angles.a,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.name_ar,
        alternateName: product.name_en,
        description: metaDesc,
        sku: product.id,
        url: canonicalUrl,
        image: (angles.hasMaster ? angles.masters : angles.list).map((p) => `${origin}${p}`),
        brand: {
          '@type': 'Brand',
          name: 'KA CRYSTAL',
        },
        offers: {
          '@type': 'Offer',
          priceCurrency: 'AED',
          price: product.price_aed,
          url: canonicalUrl,
          priceSpecification: {
            '@type': 'UnitPriceSpecification',
            priceCurrency: 'AED',
            price: product.price_aed,
            valueAddedTaxIncluded: false,
          },
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
          { '@type': 'ListItem', position: 2, name: 'المتجر', item: 'https://kacrystal.com/collections/' },
          {
            '@type': 'ListItem',
            position: 3,
            name: collection?.name_ar ?? product.collection,
            item: `https://kacrystal.com/collections/?c=${product.collection}`,
          },
          { '@type': 'ListItem', position: 4, name: product.name_ar, item: canonicalUrl },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: productFaq.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  });

  const related = useMemo(
    () =>
      PRODUCTS.filter((p) => p.slug !== product.slug)
        .sort((a, b) => {
          const sameA = a.collection === product.collection ? 0 : 1;
          const sameB = b.collection === product.collection ? 0 : 1;
          if (sameA !== sameB) return sameA - sameB;
          return (
            Math.abs(a.price_aed - product.price_aed) -
            Math.abs(b.price_aed - product.price_aed)
          );
        })
        .slice(0, 3),
    [product.collection, product.price_aed, product.slug]
  );

  const selectedAddonLabels = compatibleAddons
    .filter((a) => selectedAddonIds.includes(a.id))
    .map((a) => `${a.name_ar} (+${a.price_aed} د.إ)`);

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const primaryMm = parseSizeMm(product.size) || 100;

  return (
    <div data-page="product" className="pt-24">
      {/* 1. Hairline Breadcrumb */}
      <nav
        aria-label="مسار التنقل"
        className="ka-container py-4 text-xs text-[#E8EDF2]/60 flex flex-wrap items-center gap-2 border-b border-[rgba(200,169,106,0.14)]"
      >
        <AppLink to="/collections/" className="hover:text-[#F1DCA8]">
          المتجر
        </AppLink>
        <span className="text-[#C8A96A]" aria-hidden="true">/</span>
        <AppLink to={`/collections/?c=${product.collection}`} className="hover:text-[#F1DCA8]">
          {collection?.name_ar ?? product.collection}
        </AppLink>
        <span className="text-[#C8A96A]" aria-hidden="true">/</span>
        <span className="text-[#F7F2E8]">{product.name_ar}</span>
      </nav>

      {/* 2. 58/42 Buy Plate (4-Angle Interactive Viewer + 3D Toggle + Sticky Glass Panel) */}
      <section className="ka-container py-10 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Sticky Glass Details Panel (Right in RTL = 5 cols ~42%) */}
        <div className="order-2 lg:order-1 lg:col-span-5 lg:sticky lg:top-24">
          <div className="panel space-y-6">
            <div className="space-y-2">
              <span className="eyebrow">{collection?.name_en ?? 'KA CRYSTAL'}</span>
              <h1
                className="font-ar-display text-[#F7F2E8] leading-[1.15] m-0"
                style={{ fontSize: 'clamp(30px, 3vw, 44px)' }}
              >
                {product.name_ar}
              </h1>
              <p className="font-en-label text-xs tracking-[0.12em] text-[#E8EDF2]/65 m-0">
                {product.size}
              </p>
              <p
                className="font-en-label text-[11px] tracking-[0.12em] text-[#C8A96A]/75 m-0"
                data-testid="product-sku"
              >
                SKU · {product.id}
              </p>
            </div>

            <div className="pt-2 border-t border-[rgba(200,169,106,0.18)] space-y-1">
              <div className="flex items-baseline gap-2">
                <span className="text-sm text-[#E8EDF2]/65">من</span>
                <span className="num-tabular text-3xl text-[#C8A96A]">
                  {product.price_aed.toLocaleString('en-US')}
                </span>
                <span className="text-base text-[#C8A96A]">د.إ</span>
                <sup className="text-[11px] text-[#E8EDF2]/65">إرشادي</sup>
              </div>
              <p className="text-xs text-[#E8EDF2]/65 m-0">
                سعر إرشادي · غير شامل 5٪ ضريبة قيمة مضافة
              </p>
              {product.led && product.note_ar && (
                <p className="text-xs text-[#F1DCA8]/80 pt-1 m-0">{product.note_ar}</p>
              )}
            </div>

            <ul className="space-y-2.5 text-sm text-[#E8EDF2]/80 list-none p-0 m-0 border-y border-[rgba(232,237,242,0.08)] py-4">
              {product.bullets_ar.map((bullet) => (
                <li key={bullet} className="flex items-center gap-3">
                  <span className="w-3 h-[1px] bg-[#C8A96A]" aria-hidden="true" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="space-y-3">
              <AppLink to={`/studio/?p=${product.slug}`} className="btn btn--primary w-full">
                ابدأ التخصيص
              </AppLink>
              <a
                href={buildProductInquiryMailto(product.name_ar, pageUrl, selectedAddonLabels)}
                data-testid="product-inquiry-mailto"
                className="btn btn--ghost w-full"
              >
                استفسار بالبريد
              </a>
              <p className="text-xs text-[#E8EDF2]/65 text-center m-0 pt-1">
                لا نقش قبل اعتماد المعاينة.
              </p>
            </div>
          </div>
        </div>

        {/* Visual Column (Left in RTL = 7 cols ~58%) */}
        <div className="order-1 lg:order-2 lg:col-span-7">
          <div className="max-w-[500px] w-full mx-auto space-y-3 ka-product-stage">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2" role="group" aria-label="طريقة المشاهدة">
                <button
                  type="button"
                  aria-pressed={viewMode === 'angles'}
                  onClick={() => setViewMode('angles')}
                  className={`chip ${viewMode === 'angles' ? 'is-active' : ''}`}
                >
                  زوايا القطعة (4)
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === '3d'}
                  onClick={() => setViewMode('3d')}
                  className={`chip ${viewMode === '3d' ? 'is-active' : ''}`}
                >
                  معاينة ثلاثية الأبعاد 3D
                </button>
              </div>
              <span className="font-en-label text-xs text-[#E8EDF2]/65">{product.size}</span>
            </div>

            {viewMode === 'angles' ? (
              <SampleRotator
                frames={angles.list}
                srcSets={angles.srcSets}
                sizes="(min-width: 1024px) 500px, 92vw"
                fetchPriority="high"
                alt={product.name_ar}
                width={600}
                height={750}
                initialIndex={0}
                reducedMotionIndex={0}
                autoRotateMs={0}
                showHint={true}
                testId="product-angle-viewer"
                thumbnails={angles.list.map((src, idx) => ({
                  src,
                  label: ANGLE_LABELS[idx] ?? `زاوية ${idx + 1}`,
                }))}
              />
            ) : (
              <div className="p-3 border border-[rgba(200,169,106,0.22)] rounded-[2px] bg-[#050506]">
                <CrystalViewport3D
                  modelId={modelId}
                  withLedBase={product.led}
                  lightOn={true}
                  kelvin={3200}
                  intensity={75}
                  showCalibrationLattice={true}
                  posterSrc={angles.a}
                  posterAlt={`${product.name_ar} — معاينة ثلاثية الأبعاد`}
                  aspectClassName="aspect-[4/5]"
                  testId="product-3d-viewport"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. What's Inside */}
      <section className="border-t border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-16">
        <div className="ka-container space-y-8" data-reveal>
          <h2 className="font-ar-display text-2xl md:text-3xl text-[#F7F2E8] m-0">ماذا يوجد</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border-t border-[rgba(200,169,106,0.28)] pt-5 space-y-2">
              <h3 className="text-base text-[#C8A96A] m-0">القطعة</h3>
              <p className="text-sm text-[#E8EDF2]/75 m-0">
                كريستال بصري سميك، حواف مصقولة.
              </p>
            </div>
            <div className="border-t border-[rgba(200,169,106,0.28)] pt-5 space-y-2">
              <h3 className="text-base text-[#C8A96A] m-0">القاعدة</h3>
              <p className="text-sm text-[#E8EDF2]/75 m-0">
                {product.led
                  ? 'قاعدة إضاءة LED مرفقة.'
                  : 'رخام أسود أو قاعدة إضاءة حسب الاختيار.'}
              </p>
            </div>
            <div className="border-t border-[rgba(200,169,106,0.28)] pt-5 space-y-2">
              <h3 className="text-base text-[#C8A96A] m-0">التغليف</h3>
              <p className="text-sm text-[#E8EDF2]/75 m-0">
                علبة سوداء، شريط ذهبي، بطاقة عناية.
              </p>
            </div>
          </div>

          {/* Specs, materials & care (honest, data-backed) */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-6 pt-8 border-t border-[rgba(200,169,106,0.16)] m-0">
            <div className="space-y-1.5">
              <dt className="text-xs text-[#C8A96A]">المادة</dt>
              <dd className="text-sm text-[#E8EDF2]/80 m-0">كريستال بصري مصقول</dd>
            </div>
            <div className="space-y-1.5">
              <dt className="text-xs text-[#C8A96A]">المقاس</dt>
              <dd className="text-sm text-[#E8EDF2]/80 m-0 num-tabular">{product.size}</dd>
            </div>
            <div className="space-y-1.5">
              <dt className="text-xs text-[#C8A96A]">الإضاءة</dt>
              <dd className="text-sm text-[#E8EDF2]/80 m-0">
                {product.led
                  ? 'قاعدة إضاءة LED مرفقة'
                  : 'بدون إضاءة مدمجة — تتوفر قواعد اختيارية'}
              </dd>
            </div>
            <div className="space-y-1.5">
              <dt className="text-xs text-[#C8A96A]">العناية</dt>
              <dd className="text-sm text-[#E8EDF2]/80 m-0">
                قطعة قماش ناعمة وجافة؛ تُجنَّب المواد الكاشطة
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* 4. Collection-Filtered Add-Ons Block (Updates mailto preferences only; never sums fake total) */}
      <section className="border-t border-[rgba(200,169,106,0.16)] bg-[#050506] py-16">
        <div className="ka-container space-y-6" data-reveal>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="eyebrow">OPTIONAL ADD-ONS</span>
              <h2 className="font-ar-display text-2xl md:text-3xl text-[#F7F2E8] m-0">
                إضافات مناسبة لهذه القطعة
              </h2>
            </div>
            <p className="text-xs text-[#E8EDF2]/65 m-0">{ADDONS_META.note}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {compatibleAddons.map((addon) => {
              const checked = selectedAddonIds.includes(addon.id);
              return (
                <label
                  key={addon.id}
                  className={`flex items-start gap-4 p-4 rounded-[2px] border cursor-pointer transition-colors ${
                    checked
                      ? 'border-[#C8A96A] bg-[#111114]'
                      : 'border-[rgba(200,169,106,0.18)] bg-[#0b0b0d] hover:border-[rgba(200,169,106,0.4)]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleAddon(addon.id)}
                    className="mt-1 accent-[#C8A96A] w-4 h-4 shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm text-[#F7F2E8] font-medium">{addon.name_ar}</span>
                      <span className="font-en-label text-xs text-[#C8A96A] shrink-0">
                        + <span className="num-tabular">{addon.price_aed}</span> د.إ
                      </span>
                    </div>
                    <p className="text-xs text-[#E8EDF2]/60 m-0">{addon.desc_ar}</p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. How It's Made & Scoped Size Guide */}
      <section className="ka-container py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center" data-reveal>
        <div className="lg:col-span-6 space-y-6">
          <h2 className="font-ar-display text-2xl md:text-3xl text-[#F7F2E8] m-0">كيف تُصنع</h2>
          <div className="space-y-4 text-sm text-[#E8EDF2]/75">
            <p className="m-0">
              <span className="font-en-label text-[#C8A96A] ml-2">01</span>
              نقرأ صورتك ونحوّلها إلى خريطة نقاط.
            </p>
            <p className="m-0">
              <span className="font-en-label text-[#C8A96A] ml-2">02</span>
              ليزر يكتب داخل الكريستال، لا على سطحه.
            </p>
            <p className="m-0">
              <span className="font-en-label text-[#C8A96A] ml-2">03</span>
              الضوء يوقظ النقش… فيظهر العمق.
            </p>
          </div>
          <AppLink to="/craft/" className="btn btn--text">
            تفاصيل الحرفة
          </AppLink>
        </div>

        <div className="lg:col-span-6 panel space-y-4">
          <h2 className="font-ar-display text-2xl text-[#F7F2E8] m-0">دليل الحجم</h2>
          <svg
            viewBox="0 0 360 150"
            className="w-full h-auto"
            role="img"
            aria-label={`مقاس القطعة ${product.size}`}
          >
            <rect
              x="40"
              y={120 - Math.min(95, Math.round(primaryMm * 0.65))}
              width={Math.min(120, Math.round(primaryMm * 0.72))}
              height={Math.min(95, Math.round(primaryMm * 0.65))}
              fill="rgba(200,169,106,0.14)"
              stroke="#C8A96A"
              strokeWidth="1.5"
            />
            <text x="180" y="75" fill="#F7F2E8" fontSize="14" fontFamily="Inter, sans-serif">
              {product.size}
            </text>
            <text x="180" y="98" fill="rgba(232,237,242,0.72)" fontSize="12" fontFamily="Tajawal, sans-serif">
              المقاسات تقريبية ±2 مم
            </text>
          </svg>
        </div>
      </section>

      {/* 6. Pair With (3 Related MultiAngleCards) */}
      <section className="border-t border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-16">
        <div className="ka-container space-y-8" data-reveal>
          <h2 className="font-ar-display text-2xl md:text-3xl text-[#F7F2E8] m-0">معها</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {related.map((item) => (
              <MultiAngleCard key={item.id} product={item} eager={false} showSize={false} />
            ))}
          </div>
        </div>
      </section>

      {/* 7. Quick Questions (native accessible disclosure, mirrored in FAQPage JSON-LD) */}
      <section
        className="ka-container py-16 space-y-6"
        data-reveal
        aria-labelledby="product-faq-heading"
      >
        <h2 id="product-faq-heading" className="font-ar-display text-2xl md:text-3xl text-[#F7F2E8] m-0">
          أسئلة سريعة
        </h2>
        <div className="border-b border-[rgba(200,169,106,0.22)]">
          {productFaq.map((item) => (
            <details key={item.q} className="ka-disclosure">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
};
