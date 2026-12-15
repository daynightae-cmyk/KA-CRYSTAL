/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { PRODUCTS } from './data/siteData';
import { AppRouterProvider, useAppRouter } from './components/AppRouterContext';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { StorePage } from './pages/StorePage';
import { ProductPage } from './pages/ProductPage';
import { StudioPage } from './pages/StudioPage';
import { CorporatePage } from './pages/CorporatePage';
import { CraftPage } from './pages/CraftPage';
import { AboutPage } from './pages/AboutPage';
import { ContactPage } from './pages/ContactPage';
import { NotFoundPage } from './pages/NotFoundPage';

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
  } else {
    pageNode = <NotFoundPage />;
  }

  return <Layout routeKey={pathname}>{pageNode}</Layout>;
}

export default function App() {
  return (
    <AppRouterProvider>
      <PageView />
    </AppRouterProvider>
  );
}
