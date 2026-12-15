import React from 'react';
import { resolveSceneAsset } from '../data/siteData';
import { AppLink } from '../components/AppRouterContext';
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
      <div className="ka-container relative z-10 space-y-6">
        <span className="font-en-label text-xs tracking-[0.26em] text-[#C8A96A] block">404</span>
        <h1
          className="font-ar-display text-[#F7F2E8] m-0"
          style={{ fontSize: 'clamp(32px, 4.5vw, 60px)' }}
        >
          الضوء لم يجد طريقه.
        </h1>
        <div className="pt-2">
          <AppLink to="/" className="btn btn--primary">
            إلى البيت
          </AppLink>
        </div>
      </div>
    </section>
  );
};
