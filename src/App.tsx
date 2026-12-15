/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { Suspense, lazy } from 'react';
import { PRODUCTS } from './data/siteData';
import { AppRouterProvider, useAppRouter } from './components/AppRouterContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';

const StorePage = lazy(() => import('./pages/StorePage').then((m) => ({ default: m.StorePage })));
const ProductPage = lazy(() =>
  import('./pages/ProductPage').then((m) => ({ default: m.ProductPage }))
);
const StudioPage = lazy(() => import('./pages/StudioPage').then((m) => ({ default: m.StudioPage })));
const CorporatePage = lazy(() =>
  import('./pages/CorporatePage').then((m) => ({ default: m.CorporatePage }))
);
const CraftPage = lazy(() => import('./pages/CraftPage').then((m) => ({ default: m.CraftPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ContactPage = lazy(() =>
  import('./pages/ContactPage').then((m) => ({ default: m.ContactPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.PrivacyPage }))
);
const TermsPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.TermsPage }))
);
const ReturnsPage = lazy(() =>
  import('./pages/LegalPages').then((m) => ({ default: m.ReturnsPage }))
);
const FaqPage = lazy(() => import('./pages/FaqPage').then((m) => ({ default: m.FaqPage })));
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);

function RouteFallback() {
  return (
    <div className="min-h-[70svh] flex items-center justify-center bg-[#050506]">
      <div className="w-24 h-[1px] bg-[#C8A96A]/50" aria-label="جاري التحميل" />
    </div>
  );
}

function PageView() {
  const { pathname } = useAppRouter();

  let pageNode: React.ReactNode;
  if (pathname === '/') {
    pageNode = <HomePage />;
  } else if (pathname === '/collections/') {
    pageNode = <StorePage />;
  } else if (pathname.startsWith('/collections/')) {
    const parts = pathname.split('/').filter(Boolean); // ['collections', collection, slug]
    const matched =
      parts.length === 3
        ? PRODUCTS.find((p) => p.collection === parts[1] && p.slug === parts[2])
        : undefined;
    pageNode = matched ? <ProductPage product={matched} /> : <NotFoundPage />;
  } else if (pathname === '/studio/') {
    pageNode = <StudioPage />;
  } else if (pathname === '/corporate/') {
    pageNode = <CorporatePage />;
  } else if (pathname === '/craft/') {
    pageNode = <CraftPage />;
  } else if (pathname === '/about/') {
    pageNode = <AboutPage />;
  } else if (pathname === '/contact/') {
    pageNode = <ContactPage />;
  } else if (pathname === '/privacy/') {
    pageNode = <PrivacyPage />;
  } else if (pathname === '/terms/') {
    pageNode = <TermsPage />;
  } else if (pathname === '/returns/') {
    pageNode = <ReturnsPage />;
  } else if (pathname === '/faq/') {
    pageNode = <FaqPage />;
  } else {
    pageNode = <NotFoundPage />;
  }

  return (
    <Layout routeKey={pathname}>
      <Suspense fallback={<RouteFallback />}>{pageNode}</Suspense>
    </Layout>
  );
}

export default function App() {
  return (
    <AppRouterProvider>
      <PageView />
    </AppRouterProvider>
  );
}
