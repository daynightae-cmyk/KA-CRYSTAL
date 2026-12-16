import type { CollectionId, CollectionItem, ProductItem } from '../data/siteData';
import { SortOption, filterAndSortProducts } from './logic';

type CollectionInfo = Pick<CollectionItem, 'id' | 'name_ar' | 'name_en'>;

export interface CatalogFilterOptions {
  collection: CollectionId | 'all';
  sort: SortOption;
  query?: string;
}

export interface CatalogSearchHit {
  product: ProductItem;
  collection?: CollectionInfo;
  score: number;
}

/**
 * Arabic-aware search normalisation.
 *
 * Shoppers type Arabic with or without hamza/tashkeel, with ta marbuta vs ha,
 * alef maksura vs ya, Arabic-Indic digits, and extra whitespace. Normalising
 * both the query and the indexed text makes those variants equivalent without
 * changing the visible product names.
 */
const ARABIC_DIACRITICS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
const ALEF_VARIANTS = /[\u0622\u0623\u0625\u0671]/g;
const ARABIC_INDIC_DIGITS = /[\u0660-\u0669]/g;

export function normalizeSearchText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(ARABIC_DIACRITICS, '')
    .replace(ALEF_VARIANTS, '\u0627')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(ARABIC_INDIC_DIGITS, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenizeSearchQuery(query: string): string[] {
  const normalized = normalizeSearchText(query);
  return normalized ? normalized.split(' ').filter(Boolean) : [];
}

/**
 * A query token such as "المكعب" should also match the bare stem "مكعب".
 * Only the definite article "ال" is stripped, and only for tokens long enough
 * that the stem stays meaningful.
 */
function tokenVariants(token: string): string[] {
  if (token.startsWith('\u0627\u0644') && token.length > 3) {
    return [token, token.slice(2)];
  }
  return [token];
}

function collectionMap(collections: CollectionInfo[]): Map<string, CollectionInfo> {
  return new Map(collections.map((c) => [c.id, c]));
}

export function buildProductSearchText(
  product: ProductItem,
  collection?: CollectionInfo
): string {
  const parts = [
    product.name_ar,
    product.name_en,
    product.size,
    product.badge_ar ?? '',
    product.note_ar ?? '',
    product.collection,
    product.led ? 'led \u0645\u0636\u064A\u0626\u0629 \u0625\u0636\u0627\u0621\u0629' : '',
    ...product.bullets_ar,
    ...product.bullets_en,
    collection?.name_ar ?? '',
    collection?.name_en ?? '',
  ];
  return parts.map(normalizeSearchText).join(' ');
}

export function productMatchesTokens(
  product: ProductItem,
  collection: CollectionInfo | undefined,
  tokens: string[]
): boolean {
  if (tokens.length === 0) return true;
  const haystack = buildProductSearchText(product, collection);
  return tokens.every((token) =>
    tokenVariants(token).some((variant) => haystack.includes(variant))
  );
}

/**
 * Filters the catalog by collection AND free-text query, then applies the
 * requested deterministic sort. With an empty query this is identical to
 * `filterAndSortProducts`.
 */
export function filterCatalog(
  items: ProductItem[],
  collections: CollectionInfo[],
  options: CatalogFilterOptions
): ProductItem[] {
  const tokens = tokenizeSearchQuery(options.query ?? '');
  if (tokens.length === 0) {
    return filterAndSortProducts(items, options.collection, options.sort);
  }
  const byId = collectionMap(collections);
  const scoped =
    options.collection === 'all'
      ? items
      : items.filter((item) => item.collection === options.collection);
  const matched = scoped.filter((item) =>
    productMatchesTokens(item, byId.get(item.collection), tokens)
  );
  return filterAndSortProducts(matched, 'all', options.sort);
}

/**
 * Ranked matches for the global search dialog. Name matches rank above
 * collection/size/bullet matches; equal scores fall back to lower price so the
 * result order is deterministic.
 */
export function rankCatalogMatches(
  items: ProductItem[],
  collections: CollectionInfo[],
  query: string,
  limit = 8
): CatalogSearchHit[] {
  const normalized = normalizeSearchText(query);
  const tokens = tokenizeSearchQuery(query);
  if (!normalized || tokens.length === 0 || limit <= 0) return [];

  const byId = collectionMap(collections);
  const hits: CatalogSearchHit[] = [];

  for (const product of items) {
    const collection = byId.get(product.collection);
    if (!productMatchesTokens(product, collection, tokens)) continue;

    const nameAr = normalizeSearchText(product.name_ar);
    const nameEn = normalizeSearchText(product.name_en);
    const collectionText = collection
      ? normalizeSearchText(`${collection.name_ar} ${collection.name_en}`)
      : '';
    const sizeText = normalizeSearchText(product.size);

    let score = 10;
    if (nameAr === normalized || nameEn === normalized) {
      score = 120;
    } else if (nameAr.startsWith(normalized) || nameEn.startsWith(normalized)) {
      score = 100;
    } else if (nameAr.includes(normalized) || nameEn.includes(normalized)) {
      score = 70;
    } else if (collectionText.includes(normalized)) {
      score = 45;
    } else if (sizeText.includes(normalized)) {
      score = 35;
    }
    for (const token of tokens) {
      const variants = tokenVariants(token);
      if (variants.some((v) => nameAr.includes(v) || nameEn.includes(v))) score += 8;
    }

    hits.push({ product, collection, score });
  }

  hits.sort((a, b) => b.score - a.score || a.product.price_aed - b.product.price_aed);
  return hits.slice(0, limit);
}
