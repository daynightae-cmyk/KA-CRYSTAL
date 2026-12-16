import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  COLLECTIONS,
  PRODUCTS,
  getProductAnglePaths,
} from '../data/siteData';
import { normalizeSearchText, rankCatalogMatches } from '../utils/catalogSearch';
import { productPath } from '../routes';
import { AppLink, useAppRouter } from './AppRouterContext';
import { CloseIcon, SearchIcon } from './Icons';

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Global catalog search (Ctrl/Cmd+K or the header search button).
 *
 * Indexes the real catalog in memory — 17 products, no network calls. Arabic
 * input is normalised (hamza, tashkeel, ta marbuta, Arabic-Indic digits) so
 * "المكعب" and "مكعب" both find the blocks. Keyboard: ArrowUp/Down move the
 * active option, Enter opens it, Escape closes and restores focus.
 */
export const SearchDialog: React.FC<SearchDialogProps> = ({ open, onClose }) => {
  const { navigate } = useAppRouter();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  const normalizedQuery = normalizeSearchText(query);
  const hasQuery = normalizedQuery.length > 0;
  const hits = useMemo(
    () => rankCatalogMatches(PRODUCTS, COLLECTIONS, query, 8),
    [query]
  );

  // Fresh query each time the dialog opens.
  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
    }
  }, [open]);

  // Reset the active option whenever the result set changes.
  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedQuery]);

  // Body scroll lock, background inert, focus trap, Escape, focus restore.
  useEffect(() => {
    if (!open) return;

    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const bgNodes = Array.from(document.querySelectorAll<HTMLElement>('header, main, footer'));
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    bgNodes.forEach((node) => node.setAttribute('inert', ''));

    const focusTimer = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab') {
        const dialog = dialogRef.current;
        if (!dialog) return;
        const focusables = Array.from(
          dialog.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]):not([tabindex="-1"]), input:not([disabled])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || !dialog.contains(active))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      bgNodes.forEach((node) => node.removeAttribute('inert'));
      document.body.style.overflow = prevOverflow;
      restoreFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const go = (path: string) => {
    onClose();
    navigate(path);
  };

  const onInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!hasQuery || hits.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % hits.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + hits.length) % hits.length);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveIndex(hits.length - 1);
    } else if (e.key === 'Enter') {
      const hit = hits[activeIndex];
      if (hit) {
        e.preventDefault();
        go(productPath(hit.product));
      }
    }
  };

  const activeHitId =
    hasQuery && hits[activeIndex] ? `search-hit-${hits[activeIndex].product.id}` : undefined;

  return (
    <div
      id="catalog-search-dialog"
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="البحث في المتجر"
      className="fixed inset-0 z-[70] flex items-start justify-center px-4 pt-[9svh] pb-6 bg-[#050506]/88 backdrop-blur-md overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[#0b0b0d] border border-[rgba(200,169,106,0.3)] rounded-[2px] shadow-[0_40px_120px_-30px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Search field row */}
        <div className="flex items-center gap-3 px-4 sm:px-5 border-b border-[rgba(200,169,106,0.2)]">
          <SearchIcon className="w-5 h-5 text-[#C8A96A] shrink-0" />
          <input
            ref={inputRef}
            id="catalog-search-input"
            type="search"
            role="combobox"
            aria-expanded={hasQuery && hits.length > 0}
            aria-controls="catalog-search-results"
            aria-autocomplete="list"
            aria-activedescendant={activeHitId}
            aria-label="ابحث في المتجر"
            autoComplete="off"
            spellCheck={false}
            placeholder="ابحث باسم الشكل أو المقاس…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKeyDown}
            className="ka-search-input flex-1 min-w-0 bg-transparent border-0 outline-none text-[#F7F2E8] text-base sm:text-lg py-4 placeholder:text-[#E8EDF2]/45"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق البحث"
            className="inline-flex items-center justify-center w-11 h-11 -mr-2 shrink-0 border border-transparent rounded-[2px] text-[#E8EDF2]/75 hover:text-[#F7F2E8] hover:border-[rgba(200,169,106,0.28)] transition-colors cursor-pointer bg-transparent"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        {/* Results / suggestions */}
        {hasQuery ? (
          hits.length > 0 ? (
            <ul
              id="catalog-search-results"
              role="listbox"
              aria-label="نتائج البحث"
              className="list-none m-0 p-0 max-h-[56svh] overflow-y-auto"
            >
              {hits.map((hit, idx) => {
                const selected = idx === activeIndex;
                return (
                  <li key={hit.product.id} role="presentation">
                    <button
                      id={`search-hit-${hit.product.id}`}
                      data-testid={`search-hit-${hit.product.id}`}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      tabIndex={-1}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => go(productPath(hit.product))}
                      className={`relative w-full text-right flex items-center gap-3 sm:gap-4 px-4 sm:px-5 py-3 transition-colors cursor-pointer border-0 border-b border-[rgba(232,237,242,0.06)] ${
                        selected ? 'bg-[#15141a]' : 'bg-transparent hover:bg-[#101013]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute inset-y-0 right-0 w-[2px] bg-[#C8A96A] transition-opacity ${
                          selected ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                      <img
                        src={getProductAnglePaths(hit.product.slug).a}
                        alt=""
                        width={48}
                        height={60}
                        loading="eager"
                        decoding="async"
                        className="w-12 h-[60px] object-cover rounded-[2px] border border-[rgba(200,169,106,0.18)] bg-[#050506] shrink-0"
                      />
                      <span className="flex-1 min-w-0">
                        <span className="block text-[#F7F2E8] text-sm font-medium truncate">
                          {hit.product.name_ar}
                        </span>
                        <span className="block text-[11px] text-[#E8EDF2]/60 truncate pt-0.5">
                          {hit.collection?.name_ar ?? hit.product.collection} · {hit.product.size}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-[#C8A96A] num-tabular">
                        من {hit.product.price_aed.toLocaleString('en-US')} د.إ
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div
              id="catalog-search-results"
              role="status"
              className="px-5 py-9 text-center space-y-3"
            >
              <p className="text-sm text-[#F7F2E8] m-0">لا نتائج لـ «{query.trim()}».</p>
              <p className="text-xs text-[#E8EDF2]/60 m-0">
                جرّب اسم شكل (مكعب، قلب، تعليقة) أو مقاسًا (130).
              </p>
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                <AppLink to="/collections/" onClick={onClose} className="btn btn--ghost btn--sm">
                  كل الأشكال
                </AppLink>
                <AppLink to="/studio/" onClick={onClose} className="btn btn--primary btn--sm">
                  أرسل صورتك… ونقترح الشكل
                </AppLink>
              </div>
            </div>
          )
        ) : (
          <div className="px-4 sm:px-5 py-5 space-y-5">
            <div className="space-y-2.5">
              <p className="eyebrow m-0">المجموعات</p>
              <div className="flex flex-wrap gap-2">
                {COLLECTIONS.map((col) => (
                  <AppLink
                    key={col.id}
                    to={`/collections/?c=${col.id}`}
                    onClick={onClose}
                    className="chip"
                  >
                    {col.name_ar}
                  </AppLink>
                ))}
              </div>
            </div>
            <div className="border-t border-[rgba(200,169,106,0.14)] pt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs">
              <AppLink to="/collections/" onClick={onClose} className="text-[#C8A96A] hover:text-[#F1DCA8] transition-colors">
                كل الأشكال
              </AppLink>
              <AppLink to="/studio/" onClick={onClose} className="text-[#C8A96A] hover:text-[#F1DCA8] transition-colors">
                الاستوديو
              </AppLink>
              <AppLink to="/corporate/" onClick={onClose} className="text-[#C8A96A] hover:text-[#F1DCA8] transition-colors">
                للشركات
              </AppLink>
              <AppLink to="/craft/" onClick={onClose} className="text-[#C8A96A] hover:text-[#F1DCA8] transition-colors">
                الحرفة
              </AppLink>
            </div>
          </div>
        )}

        {/* Keyboard hints */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 border-t border-[rgba(200,169,106,0.16)] bg-[#08080a] text-[11px] text-[#E8EDF2]/55">
          <span className="hidden sm:inline">↑ ↓ للتنقل · Enter للفتح · Esc للإغلاق</span>
          <span className="sm:hidden">اضغط نتيجة للفتح · Esc للإغلاق</span>
          <span className="font-en-label tracking-[0.12em] text-[#C8A96A]/80">KA CRYSTAL SEARCH</span>
        </div>
      </div>
    </div>
  );
};
