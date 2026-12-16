import { PRODUCTS, ProductItem } from './data/siteData';

/**
 * Single source of truth for the client-side route map.
 * App.tsx renders from `resolveRoute(pathname)`; the route smoke tests
 * (src/utils/routes.test.ts) assert that every static route, every product
 * in data/products.json, the primary navigation and the generated sitemap
 * all agree with this table.
 */
export const STATIC_ROUTE_PAGES = {
  '/': 'home',
  '/collections/': 'store',
  '/studio/': 'studio',
  '/corporate/': 'corporate',
  '/craft/': 'craft',
  '/about/': 'about',
  '/contact/': 'contact',
  '/privacy/': 'privacy',
  '/terms/': 'terms',
  '/returns/': 'returns',
  '/faq/': 'faq',
} as const;

export type StaticPageId = (typeof STATIC_ROUTE_PAGES)[keyof typeof STATIC_ROUTE_PAGES];
export type PageId = StaticPageId | 'product' | 'notfound';

export interface ResolvedRoute {
  page: PageId;
  pathname: string;
  product?: ProductItem;
}

export const STATIC_ROUTE_PATHS = Object.keys(STATIC_ROUTE_PAGES) as Array<
  keyof typeof STATIC_ROUTE_PAGES
>;

/** Mirrors AppRouterContext.normalizePathname: every app path ends with "/". */
export function normalizeRoutePath(rawPath: string): string {
  if (!rawPath || rawPath === '/') return '/';
  const cleaned = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return cleaned.endsWith('/') ? cleaned : `${cleaned}/`;
}

/** Canonical product URL: /collections/<collection>/<slug>/ */
export function productPath(product: Pick<ProductItem, 'collection' | 'slug'>): string {
  return `/collections/${product.collection}/${product.slug}/`;
}

export function resolveRoute(rawPath: string): ResolvedRoute {
  const pathname = normalizeRoutePath(rawPath);

  const staticPage = (STATIC_ROUTE_PAGES as Record<string, StaticPageId>)[pathname];
  if (staticPage) {
    return { page: staticPage, pathname };
  }

  if (pathname.startsWith('/collections/')) {
    const parts = pathname.split('/').filter(Boolean); // ['collections', collection, slug]
    if (parts.length === 3) {
      const product = PRODUCTS.find(
        (p) => p.collection === parts[1] && p.slug === parts[2]
      );
      if (product) {
        return { page: 'product', pathname, product };
      }
    }
  }

  return { page: 'notfound', pathname };
}
