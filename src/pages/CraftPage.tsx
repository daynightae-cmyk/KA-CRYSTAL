import React, { useState } from 'react';
import { resolveSceneAsset } from '../data/siteData';
import { AppLink } from '../components/AppRouterContext';
import { GoldDustField } from '../components/GoldDustField';
import { CrystalViewport3D } from '../components/CrystalViewport3D';
import { CRYSTAL_MODEL_SPECS, CrystalModelId } from '../three/crystalModelSpecs';
import { usePageMeta } from '../seo/usePageMeta';

interface Hotspot {
  id: string;
  label: string;
  detail: string;
  x: number;
  y: number;
}

const HOTSPOTS: Hotspot[] = [
  {
    id: 'edge',
    label: 'الحافة المصقولة',
    detail: 'تُقطَع وتُلمَّع يدويًا حتى تعكس الضوء بخط رفيع.',
    x: 118,
    y: 44,
  },
  {
    id: 'plane',
    label: 'مستوى النقش',
    detail: 'الصورة تُرسم في مستوى داخلي، لا على الوجه.',
    x: 210,
    y: 120,
  },
  {
    id: 'depth',
    label: 'عمق الصورة',
    detail: 'النقاط تُوزَّع على أعماق مختلفة، فيظهر الحجم.',
    x: 265,
    y: 165,
  },
  {
    id: 'base',
    label: 'قاعدة الإضاءة',
    detail: 'الضوء يأتي من الأسفل عبر الكتلة.',
    x: 210,
    y: 262,
  },
  {
    id: 'qc',
    label: 'الفحص النهائي',
    detail: 'يُفحص كل وجه قبل التغليف.',
    x: 302,
    y: 215,
  },
];

export const CraftPage: React.FC = () => {
  usePageMeta({
    title: 'الحرفة والتقنية — النقش تحت السطح | KA CRYSTAL',
    description:
      'تعرّف على تقنية النقش بالليزر ثلاثي الأبعاد داخل الكريستال البصري، تشريح القطعة، ومختبر النماذج ثلاثية الأبعاد.',
    path: '/craft/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
        { '@type': 'ListItem', position: 2, name: 'الحرفة', item: 'https://kacrystal.com/craft/' },
      ],
    },
  });

  const [activeHotspot, setActiveHotspot] = useState<string>('plane');
  const [selectedModelId, setSelectedModelId] = useState<CrystalModelId>('hero-block');
  const [labLedOn, setLabLedOn] = useState<boolean>(true);
  const currentHotspot = HOTSPOTS.find((h) => h.id === activeHotspot) ?? HOTSPOTS[1];
  const allModels = Object.values(CRYSTAL_MODEL_SPECS);
  const activeModel = CRYSTAL_MODEL_SPECS[selectedModelId];

  return (
    <div data-page="craft">
      {/* 1. Hero */}
      <section className="plate bg-[#050506]">
        <img
          src={resolveSceneAsset('assets/scenes/S06_Craft.png')}
          alt="تفاصيل النقش بالليزر داخل الكريستال البصري."
          loading="eager"
          decoding="async"
          width={2048}
          height={1152}
          className="absolute inset-0 w-full h-full object-cover object-right opacity-80 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(5,5,6,0.94) 0%, rgba(5,5,6,0.74) 46%, rgba(5,5,6,0.22) 100%)',
          }}
        />
        {/* Sparse gold dust drifting through the craft plate light */}
        <GoldDustField className="absolute inset-0" density={0.00005} testId="craft-gold-dust" />
        <div className="ka-container relative z-10 py-24 flex justify-end">
          <div className="w-full lg:w-[42%] space-y-5">
            <span className="ka-hero-rise eyebrow" style={{ '--rise-delay': '150ms' } as React.CSSProperties}>THE CRAFT</span>
            <h1
              className="ka-hero-rise font-ar-display text-[#F7F2E8] leading-[1.3] m-0"
              style={{ fontSize: 'clamp(32px, 4.2vw, 60px)', '--rise-delay': '320ms' } as React.CSSProperties}
            >
              دقةٌ تحت السطح… يكشفها الضوء.
            </h1>
            <p className="ka-hero-rise text-base md:text-lg text-[#E8EDF2]/75 m-0" style={{ '--rise-delay': '500ms' } as React.CSSProperties}>
              ملايين النقاط… داخل الزجاج، لا على سطحه.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Scroll-Linked Triptych (Sticky column, no scroll hijacking) */}
      <section className="border-y border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-20">
        <div className="ka-container space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
              <span className="eyebrow">SUBSURFACE LASER</span>
              <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
                ثلاث خطوات من الضوء
              </h2>
              <p className="text-sm text-[#E8EDF2]/65 m-0">
                لا حبر، لا ملصق، لا تآكل مع الزمن.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-10">
              <div className="border-t border-[rgba(200,169,106,0.28)] pt-8 pb-12 space-y-3" data-reveal>
                <span className="font-en-label text-xs tracking-[0.22em] text-[#C8A96A]">
                  01 · MAP
                </span>
                <h3 className="font-ar-display text-2xl text-[#F7F2E8] m-0">خريطة النقاط</h3>
                <p className="text-base text-[#E8EDF2]/75 m-0">
                  نقرأ صورتك ونحوّلها إلى خريطة نقاط.
                </p>
              </div>

              <div className="border-t border-[rgba(200,169,106,0.28)] pt-8 pb-12 space-y-3" data-reveal>
                <span className="font-en-label text-xs tracking-[0.22em] text-[#C8A96A]">
                  02 · ENGRAVE
                </span>
                <h3 className="font-ar-display text-2xl text-[#F7F2E8] m-0">النقش الداخلي</h3>
                <p className="text-base text-[#E8EDF2]/75 m-0">
                  شعاع ليزر يكتب داخل الكريستال دون أن يمسّ سطحه.
                </p>
              </div>

              <div className="border-t border-[rgba(200,169,106,0.28)] pt-8 pb-6 space-y-3" data-reveal>
                <span className="font-en-label text-xs tracking-[0.22em] text-[#C8A96A]">
                  03 · ILLUMINATE
                </span>
                <h3 className="font-ar-display text-2xl text-[#F7F2E8] m-0">الإضاءة</h3>
                <p className="text-base text-[#E8EDF2]/75 m-0">
                  قاعدة الضوء توقظ النقش، فيظهر العمق.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Exploded View Interactive SVG (5 Hotspots) */}
      <section className="ka-container py-20 space-y-10" data-reveal>
        <div className="space-y-2">
          <span className="eyebrow">ANATOMY</span>
          <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
            تشريح القطعة
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 panel flex justify-center">
            <svg
              viewBox="0 0 420 310"
              className="w-full max-w-[480px] h-auto"
              role="img"
              aria-label="رسم تخطيطي لكتلة الكريستال وقاعدة الإضاءة ومستوى النقش"
            >
              {/* Crystal outer block */}
              <polygon
                points="115,35 305,35 320,55 320,230 305,245 115,245 100,230 100,55"
                fill="rgba(232,237,242,0.04)"
                stroke="rgba(200,169,106,0.45)"
                strokeWidth="1.2"
              />
              {/* Inner engraving plane */}
              <rect
                x="145"
                y="75"
                width="130"
                height="135"
                fill="rgba(200,169,106,0.06)"
                stroke="rgba(241,220,168,0.4)"
                strokeDasharray="4 4"
                strokeWidth="1"
              />
              {/* Laser beam line */}
              <line
                x1="210"
                y1="5"
                x2="210"
                y2="145"
                stroke="#F1DCA8"
                strokeWidth="1.2"
                opacity="0.7"
              />
              {/* Base pedestal */}
              <rect
                x="110"
                y="252"
                width="200"
                height="22"
                fill="rgba(200,169,106,0.16)"
                stroke="#C8A96A"
                strokeWidth="1"
              />

              {/* 5 Interactive Hotspots */}
              {HOTSPOTS.map((spot) => {
                const active = spot.id === activeHotspot;
                return (
                  <g key={spot.id}>
                    <circle
                      cx={spot.x}
                      cy={spot.y}
                      r={active ? 11 : 8}
                      fill={active ? 'rgba(241,220,168,0.22)' : 'rgba(5,5,6,0.8)'}
                      stroke={active ? '#F1DCA8' : '#C8A96A'}
                      strokeWidth="1.5"
                      className="cursor-pointer"
                      onClick={() => setActiveHotspot(spot.id)}
                    />
                    <circle
                      cx={spot.x}
                      cy={spot.y}
                      r="3"
                      fill="#F1DCA8"
                      className="pointer-events-none"
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              {HOTSPOTS.map((spot) => (
                <button
                  key={spot.id}
                  type="button"
                  aria-expanded={activeHotspot === spot.id}
                  onClick={() => setActiveHotspot(spot.id)}
                  className={`chip ${activeHotspot === spot.id ? 'is-active' : ''}`}
                >
                  {spot.label}
                </button>
              ))}
            </div>

            <div className="panel space-y-2">
              <h3 className="text-lg text-[#F1DCA8] m-0">{currentHotspot.label}</h3>
              <p className="text-sm text-[#E8EDF2]/80 m-0">{currentHotspot.detail}</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3B. Interactive 3D CAD Crystal Lab (T3D-01 through T3D-10) */}
      <section className="border-t border-[rgba(200,169,106,0.16)] py-20" data-reveal>
        <div className="ka-container space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <span className="eyebrow">OPTICAL GEOMETRY LAB</span>
              <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
                نماذج الكريستال ثلاثية الأبعاد
              </h2>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-[#E8EDF2]/80 cursor-pointer">
              <input
                type="checkbox"
                checked={labLedOn}
                onChange={(e) => setLabLedOn(e.target.checked)}
                className="accent-[#C8A96A]"
              />
              <span>إضاءة القاعدة (T3D-08)</span>
            </label>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <CrystalViewport3D
                modelId={selectedModelId}
                withLedBase={activeModel.supportsLedBase && labLedOn}
                lightOn={labLedOn}
                kelvin={3200}
                intensity={78}
                showCalibrationLattice={activeModel.supportsEngraving}
                aspectClassName="aspect-[4/3]"
                testId="craft-3d-lab"
              />
            </div>

            <div className="lg:col-span-5 panel space-y-5">
              <div className="space-y-1">
                <span className="font-en-label text-xs text-[#C8A96A]">{activeModel.code}</span>
                <h3 className="font-ar-display text-2xl text-[#F7F2E8] m-0">
                  {activeModel.nameAr}
                </h3>
                <p className="font-en-label text-xs text-[#E8EDF2]/60 m-0">
                  {activeModel.dimensionsMm}
                </p>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="اختر نموذجًا ثلاثي الأبعاد">
                {allModels.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={selectedModelId === m.id}
                    onClick={() => setSelectedModelId(m.id)}
                    className={`chip ${selectedModelId === m.id ? 'is-active' : ''}`}
                  >
                    {m.nameAr}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Specs Table & 5. QC */}
      <section className="border-t border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-20">
        <div className="ka-container grid grid-cols-1 lg:grid-cols-12 gap-12" data-reveal>
          <div className="lg:col-span-7 space-y-6">
            <h2 className="font-ar-display text-3xl text-[#F7F2E8] m-0">المواصفات</h2>
            <dl className="divide-y divide-[rgba(200,169,106,0.2)] border-y border-[rgba(200,169,106,0.2)] m-0">
              {[
                ['المادة', 'كريستال بصري عالي النقاء'],
                ['السماكة', '20 إلى 70 مم حسب الشكل'],
                ['النقش', 'تحت السطح، لا يبهت ولا يقشر'],
                ['القاعدة', 'رخام أسود أو قاعدة إضاءة'],
                ['التغليف', 'علبة توقيع الدار'],
              ].map(([k, v]) => (
                <div key={k} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <dt className="text-sm text-[#E8EDF2]/60">{k}</dt>
                  <dd className="text-sm text-[#F7F2E8] m-0">{v}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <h2 className="font-ar-display text-3xl text-[#F7F2E8] m-0">الفحص</h2>
            <ul className="space-y-4 list-none p-0 m-0 border-t border-[rgba(200,169,106,0.2)] pt-5">
              {['وضوح الوجوه', 'استقامة القاعدة', 'نظافة الحواف', 'التغليف قبل التسليم'].map(
                (item, idx) => (
                  <li key={item} className="flex items-center gap-3 text-sm text-[#E8EDF2]/80">
                    <span className="font-en-label text-xs text-[#C8A96A]">0{idx + 1}</span>
                    <span>{item}</span>
                  </li>
                )
              )}
            </ul>
            <div className="pt-4">
              <AppLink to="/studio/" className="btn btn--primary">
                ابدأ ذكراك
              </AppLink>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
