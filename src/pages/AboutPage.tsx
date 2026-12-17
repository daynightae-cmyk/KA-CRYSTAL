import React from 'react';
import { resolveSceneAsset } from '../data/siteData';
import { AppLink } from '../components/AppRouterContext';
import { GoldDustField } from '../components/GoldDustField';
import { usePageMeta } from '../seo/usePageMeta';

const PILLARS = [
  'العاطفة أولًا',
  'الحرفة أولًا',
  'الاعتماد أولًا',
  'الخصوصية',
  'التواصل المباشر',
  'جاهزون للشركات',
];

const UAE_CONCEPTS = [
  { name: 'الصقر', line: 'رمز الصعود.' },
  { name: 'السفينة', line: 'حكاية البحر.' },
  { name: 'شجرة الغاف', line: 'جذور في الأرض.' },
  { name: 'السدو', line: 'ذاكرة الحرفة.' },
];

export const AboutPage: React.FC = () => {
  usePageMeta({
    title: 'الدار — هوية إماراتية وحرفة عالمية | KA CRYSTAL',
    description:
      'KA CRYSTAL دار هدايا فاخرة في الإمارات العربية المتحدة متخصصة في نقش الذكريات ثلاثيًا داخل الكريستال.',
    path: '/about/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
        { '@type': 'ListItem', position: 2, name: 'الدار', item: 'https://kacrystal.com/about/' },
      ],
    },
  });

  return (
    <div data-page="about">
      {/* 1. Header (100svh) */}
      <section className="plate bg-[#050506]">
        <img
          src={resolveSceneAsset('assets/scenes/S03_Atelier.png')}
          alt="أتيليه KA CRYSTAL في الإمارات عند الغروب."
          loading="eager"
          decoding="async"
          width={2048}
          height={1152}
          className="absolute inset-0 w-full h-full object-cover object-right pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(5,5,6,0.92) 0%, rgba(5,5,6,0.72) 48%, rgba(5,5,6,0.22) 100%)',
          }}
        />
        {/* Sparse gold dust drifting through the atelier light */}
        <GoldDustField className="absolute inset-0" density={0.00005} testId="about-gold-dust" />
        <div className="ka-container relative z-10 py-24 flex justify-end">
          <div className="w-full lg:w-[42%] space-y-5">
            <span className="ka-hero-rise eyebrow" style={{ '--rise-delay': '150ms' } as React.CSSProperties}>THE HOUSE</span>
            <h1
              className="ka-hero-rise font-ar-display text-[#F7F2E8] leading-[1.3] m-0"
              style={{ fontSize: 'clamp(32px, 4.2vw, 60px)', '--rise-delay': '320ms' } as React.CSSProperties}
            >
              هويةٌ إماراتية… وحرفةٌ عالمية.
            </h1>
          </div>
        </div>
      </section>

      {/* 2. Story (Exactly two concise paragraphs) */}
      <section className="ka-container py-20 max-w-3xl space-y-6" data-reveal>
        <p className="text-lg md:text-xl text-[#F7F2E8] leading-relaxed m-0">
          KA CRYSTAL دار هدايا فاخرة في الإمارات، متخصصة في نقش الصور ثلاثية الأبعاد داخل الكريستال.
        </p>
        <p className="text-base md:text-lg text-[#E8EDF2]/75 leading-relaxed m-0">
          نحوّل الصور الشخصية إلى تحف مضيئة تليق بالإهداء والعرض والذكرى — بدقة تُرى بالعين، وبهدوء
          يشبه دار المجوهرات.
        </p>
      </section>

      {/* 3. Six Pillars (2x3 hairline-separated text grid, no cards, no icons) */}
      <section className="border-y border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-20">
        <div className="ka-container space-y-10" data-reveal>
          <span className="eyebrow">SIX PILLARS</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-8">
            {PILLARS.map((pillar, idx) => (
              <div
                key={pillar}
                className="border-t border-[rgba(200,169,106,0.24)] pt-5 space-y-2"
              >
                <span className="font-en-label text-xs text-[#C8A96A]">0{idx + 1}</span>
                <h2 className="font-ar-display text-2xl text-[#F7F2E8] m-0">{pillar}</h2>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. UAE Limited Edition (Marked clearly as "مفهوم قادم") */}
      <section className="ka-container py-20 space-y-10" data-reveal>
        <div className="space-y-2">
          <span className="eyebrow">UAE LIMITED EDITION</span>
          <h2 className="font-ar-display text-3xl md:text-4xl text-[#F7F2E8] m-0">
            الإصدار الإماراتي — مفهوم قادم
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {UAE_CONCEPTS.map((item) => (
            <div
              key={item.name}
              className="border-t border-[rgba(200,169,106,0.28)] pt-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-ar-display text-2xl text-[#F7F2E8] m-0">{item.name}</h3>
                <span className="text-[11px] text-[#C8A96A]">مفهوم قادم</span>
              </div>
              <p className="text-sm text-[#E8EDF2]/70 m-0">{item.line}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Signature & CTA */}
      <section className="border-t border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-16">
        <div className="ka-container flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-en-display text-2xl text-[#F7F2E8] m-0">
              Ahmed Al Hamidi — Manager Partner
            </p>
            <p className="text-xs text-[#E8EDF2]/65 m-0">KA CRYSTAL · الإمارات العربية المتحدة</p>
          </div>
          <AppLink to="/collections/" className="btn btn--primary">
            شاهد المتجر
          </AppLink>
        </div>
      </section>
    </div>
  );
};
