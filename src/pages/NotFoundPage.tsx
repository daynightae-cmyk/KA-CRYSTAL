import React from 'react';
import { resolveSceneAsset } from '../data/siteData';
import { AppLink } from '../components/AppRouterContext';
import { GoldDustField } from '../components/GoldDustField';
import { usePageMeta } from '../seo/usePageMeta';

export const NotFoundPage: React.FC = () => {
  usePageMeta({
    title: '404 — الضوء لم يجد طريقه | KA CRYSTAL',
    description: 'الصفحة غير موجودة. عد إلى الصفحة الرئيسية أو استكشف متجر KA CRYSTAL.',
    path: '/404.html',
  });

  return (
    <section
      data-page="404"
      aria-label="صفحة غير موجودة"
      className="plate bg-[#050506] text-center"
    >
      <img
        src={resolveSceneAsset('assets/textures/evolution-seam.webp')}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#050506]/65"
      />
      {/* Gold dust keeps the lost-light mood alive on 404 */}
      <GoldDustField className="absolute inset-0" density={0.00007} testId="notfound-gold-dust" />
      <div className="ka-container relative z-10 space-y-6">
        <span className="ka-gold-shimmer font-en-label text-xs tracking-[0.26em] text-[#C8A96A] block">404</span>
        <h1
          className="ka-hero-rise font-ar-display text-[#F7F2E8] m-0"
          style={{ fontSize: 'clamp(32px, 4.5vw, 60px)', '--rise-delay': '200ms' } as React.CSSProperties}
        >
          الضوء لم يجد طريقه.
        </h1>
        <div className="ka-hero-rise pt-2" style={{ '--rise-delay': '420ms' } as React.CSSProperties}>
          <AppLink to="/" className="btn btn--primary ka-btn-halo">
            إلى البيت
          </AppLink>
        </div>
      </div>
    </section>
  );
};
