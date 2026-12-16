/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { Suspense, lazy } from 'react';
import { AppRouterProvider, useAppRouter } from './components/AppRouterContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { resolveRoute } from './routes';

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

function renderPage(pathname: string): React.ReactNode {
  const route = resolveRoute(pathname);

  switch (route.page) {
    case 'home':
      return <HomePage />;
    case 'store':
      return <StorePage />;
    case 'product':
      return route.product ? (
        <ProductPage product={route.product} />
      ) : (
        <NotFoundPage />
      );
    case 'studio':
      return <StudioPage />;
    case 'corporate':
      return <CorporatePage />;
    case 'craft':
      return <CraftPage />;
    case 'about':
      return <AboutPage />;
    case 'contact':
      return <ContactPage />;
    case 'privacy':
      return <PrivacyPage />;
    case 'terms':
      return <TermsPage />;
    case 'returns':
      return <ReturnsPage />;
    case 'faq':
      return <FaqPage />;
    case 'notfound':
    default:
      return <NotFoundPage />;
  }
}

function PageView() {
  const { pathname } = useAppRouter();

  return (
    <Layout routeKey={pathname}>
      <Suspense fallback={<RouteFallback />}>{renderPage(pathname)}</Suspense>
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
