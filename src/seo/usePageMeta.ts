import { useEffect } from 'react';
import { SITE_INFO, withBase } from '../data/siteData';

export interface PageMetaOptions {
  title: string;
  description: string;
  path: string;
  image?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const CANONICAL_DOMAIN = 'https://kacrystal.com';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function buildOrganizationJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_INFO.brand.name_en,
    alternateName: SITE_INFO.brand.name_ar,
    url: CANONICAL_DOMAIN,
    logo: `${CANONICAL_DOMAIN}/assets/brand/logo_symbol_gold.png`,
    email: SITE_INFO.contact.email,
    founder: {
      '@type': 'Person',
      name: SITE_INFO.brand.manager_partner,
    },
    areaServed: {
      '@type': 'Country',
      name: 'United Arab Emirates',
    },
  };
}

export function buildWebSiteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_INFO.brand.name_en,
    url: CANONICAL_DOMAIN,
    inLanguage: 'ar',
  };
}

export function usePageMeta({ title, description, path, image, jsonLd }: PageMetaOptions): void {
  const serializedLd = JSON.stringify(jsonLd ?? null);

  useEffect(() => {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const canonicalUrl = `${CANONICAL_DOMAIN}${cleanPath}`;
    const origin =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? window.location.origin
        : CANONICAL_DOMAIN;
    const rawImg = image || '/assets/brand/kacrystal-og.png';
    const resolvedImg = /^https?:\/\//i.test(rawImg)
      ? rawImg
      : `${origin}${withBase(rawImg.replace(/^\/+/, '/'))}`;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertLink('canonical', canonicalUrl);

    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', resolvedImg);
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', resolvedImg);

    const parsedExtra = JSON.parse(serializedLd) as
      | Record<string, unknown>
      | Record<string, unknown>[]
      | null;
    const graph: Record<string, unknown>[] = [buildOrganizationJsonLd(), buildWebSiteJsonLd()];
    if (Array.isArray(parsedExtra)) {
      graph.push(...parsedExtra);
    } else if (parsedExtra) {
      graph.push(parsedExtra);
    }

    let ldScript = document.head.querySelector('script[data-ka-seo-ld="true"]');
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.setAttribute('type', 'application/ld+json');
      ldScript.setAttribute('data-ka-seo-ld', 'true');
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(graph);
  }, [description, image, path, serializedLd, title]);
}
