import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CloseIcon, MenuIcon, SearchIcon } from './Icons';
import { SITE_INFO } from '../data/siteData';
import { BrandMark } from './BrandMark';
import { AppLink, useAppRouter } from './AppRouterContext';
import { SearchDialog } from './SearchDialog';
import { useRevealObserver, useScrollMetrics } from './Reveal';

interface LayoutProps {
  children: React.ReactNode;
  routeKey: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, routeKey }) => {
  const { pathname } = useAppRouter();
  const { progress, scrolled } = useScrollMetrics();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  const headerRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const footerRef = useRef<HTMLElement>(null);
  const mobileMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const mobileMenuDialogRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef(false);

  useRevealObserver(routeKey);

  // Close mobile menu / search on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  // Ctrl/Cmd+K toggles the catalog search dialog (unless the mobile menu is open).
  useEffect(() => {
    const onShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        if (mobileMenuOpen) return;
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [mobileMenuOpen]);

  // Body scroll lock, background inert, Tab focus trap, Escape close, and focus restoration
  useEffect(() => {
    const bgNodes = [headerRef.current, mainRef.current, footerRef.current].filter(
      (n): n is HTMLElement => n !== null
    );

    if (!mobileMenuOpen) {
      bgNodes.forEach((n) => n.removeAttribute('inert'));
      document.body.style.overflow = '';
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        mobileMenuTriggerRef.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    bgNodes.forEach((n) => n.setAttribute('inert', ''));

    const dialog = mobileMenuDialogRef.current;
    const getFocusable = () => {
      if (!dialog) return [];
      return Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
    };

    const focusTimer = window.requestAnimationFrame(() => {
      const items = getFocusable();
      items[0]?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setMobileMenuOpen(false);
        return;
      }
      if (e.key === 'Tab') {
        const items = getFocusable();
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      bgNodes.forEach((n) => n.removeAttribute('inert'));
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);

  const isNavActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      <a className="skip-link" href="#main">
        تجاوز إلى المحتوى
      </a>

      {/* Sticky Luxury Header */}
      <header
        ref={headerRef}
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
          scrolled
            ? 'h-16 bg-[#0b0b0d]/85 backdrop-blur-md border-b border-[rgba(232,237,242,0.1)]'
            : 'h-[76px] bg-gradient-to-b from-[#050506]/85 via-[#050506]/40 to-transparent'
        }`}
      >
        <div className="ka-container h-full flex items-center justify-between gap-3 sm:gap-6">
          {/* Brand Zone (single compact lockup) */}
          <AppLink
            to="/"
            className="flex items-center gap-2.5 sm:gap-3 shrink-0 group text-decoration-none"
            aria-label="KA CRYSTAL — الصفحة الرئيسية"
          >
            <BrandMark
              size={scrolled ? 22 : 26}
              className="transition-transform duration-500"
            />
            <span
              className="font-en-label text-[12px] tracking-[0.18em] sm:text-[14px] sm:tracking-[0.26em] md:text-[15px] uppercase text-[#F7F2E8] whitespace-nowrap"
            >
              KA CRYSTAL
            </span>
          </AppLink>

          {/* Desktop Navigation (6 single-line links) */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-7"
          >
            {SITE_INFO.nav.map((item) => {
              const active = isNavActive(item.href);
              return (
                <AppLink
                  key={item.id}
                  to={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-2 text-[14px] whitespace-nowrap shrink-0 transition-colors duration-300 ${
                    active ? 'text-[#F1DCA8]' : 'text-[#E8EDF2]/80 hover:text-[#F7F2E8]'
                  }`}
                >
                  {item.ar}
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 inset-x-0 h-[1px] bg-[#C8A96A] transition-transform duration-500 origin-right ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </AppLink>
              );
            })}
          </nav>

          {/* Catalog Search + Primary Header CTA + Mobile Menu Trigger */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* The wrapper (not `.btn`) owns the responsive visibility: `.btn` is
                unlayered custom CSS and would otherwise override the `hidden` utility,
                pushing the menu trigger off-screen on 320px viewports. */}
            <span className="hidden sm:block">
              <AppLink
                to={SITE_INFO.nav_cta.href}
                className="btn btn--ghost btn--sm"
              >
                {SITE_INFO.nav_cta.ar}
              </AppLink>
            </span>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center justify-center w-11 h-11 border border-[rgba(200,169,106,0.22)] rounded-[2px] text-[#F7F2E8] hover:border-[#C8A96A] transition-colors cursor-pointer bg-transparent"
              aria-label="ابحث في المتجر"
              aria-haspopup="dialog"
              aria-expanded={searchOpen}
              aria-controls="catalog-search-dialog"
              title="ابحث في المتجر (Ctrl+K)"
              data-testid="header-search-trigger"
            >
              <SearchIcon className="w-[18px] h-[18px]" />
            </button>

            <button
              ref={mobileMenuTriggerRef}
              type="button"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 border border-[rgba(200,169,106,0.22)] rounded-[2px] text-[#F7F2E8] hover:border-[#C8A96A] transition-colors cursor-pointer bg-transparent"
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-dialog"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? <CloseIcon className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* 1px Gold Light Seam Scroll Progress Bar */}
        <div
          aria-hidden="true"
          className="absolute bottom-0 right-0 h-[1px] bg-gradient-to-l from-[#C8A96A] via-[#F1DCA8] to-[#8A6A2F] pointer-events-none"
          style={{ width: `${Math.round(progress * 1000) / 10}%` }}
        />
      </header>

      {/* Mobile Full-Screen Glass Navigation Dialog */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-dialog"
          ref={mobileMenuDialogRef}
          role="dialog"
          aria-modal="true"
          aria-label="القائمة الرئيسية"
          className="fixed inset-0 z-[60] lg:hidden bg-[#050506]/96 backdrop-blur-xl flex flex-col justify-between px-8 py-6 overflow-y-auto"
        >
          <div className="flex items-center justify-between">
            <span className="font-en-label text-[14px] tracking-[0.26em] uppercase text-[#F7F2E8]">
              KA CRYSTAL
            </span>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="إغلاق القائمة"
              className="inline-flex items-center justify-center w-11 h-11 border border-[rgba(200,169,106,0.3)] rounded-[2px] text-[#F7F2E8] hover:border-[#C8A96A] transition-colors cursor-pointer bg-transparent"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>

          <nav aria-label="روابط الجوال" className="flex flex-col gap-4 my-auto py-8">
            {SITE_INFO.nav.map((item) => {
              const active = isNavActive(item.href);
              return (
                <AppLink
                  key={item.id}
                  to={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`font-ar-display text-3xl py-2 border-b border-[rgba(200,169,106,0.14)] ${
                    active ? 'text-[#F1DCA8]' : 'text-[#F7F2E8] hover:text-[#F1DCA8]'
                  }`}
                >
                  {item.ar}
                </AppLink>
              );
            })}
            <AppLink
              to="/faq/"
              aria-current={isNavActive('/faq/') ? 'page' : undefined}
              className={`font-ar-display text-2xl py-2 border-b border-[rgba(200,169,106,0.14)] ${
                isNavActive('/faq/') ? 'text-[#F1DCA8]' : 'text-[#E8EDF2]/80 hover:text-[#F1DCA8]'
              }`}
            >
              الأسئلة الشائعة
            </AppLink>
          </nav>

          <div className="pt-4">
            <AppLink to="/studio/" className="btn btn--primary w-full">
              {SITE_INFO.nav_cta.ar}
            </AppLink>
          </div>
        </div>
      )}

      {/* Global Catalog Search Dialog */}
      <SearchDialog open={searchOpen} onClose={closeSearch} />

      {/* Vertical 1px Gold Light Seam Rail (Desktop >= 768px) */}
      <div
        aria-hidden="true"
        className="hidden md:block fixed top-0 left-5 lg:left-7 bottom-0 w-[2px] z-30 pointer-events-none opacity-60"
      >
        <svg
          className="w-full h-full"
          viewBox="0 0 2 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="seamGradVertical" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8A6A2F" stopOpacity="0.2" />
              <stop offset="50%" stopColor="#C8A96A" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#F1DCA8" stopOpacity="1" />
            </linearGradient>
          </defs>
          <path
            d="M1 0 V100"
            stroke="rgba(200, 169, 106, 0.12)"
            strokeWidth="0.6"
          />
          <path
            d="M1 0 V100"
            stroke="url(#seamGradVertical)"
            strokeWidth="0.8"
            strokeDasharray="100"
            strokeDashoffset={100 - progress * 100}
          />
        </svg>
      </div>

      {/* Main Page Content */}
      <main id="main" ref={mainRef} className="flex-1">
        {children}
      </main>

      {/* Cinematic film grain veil (desktop only, purely decorative) */}
      <div aria-hidden="true" className="ka-grain hidden md:block" />

      {/* Unified Footer */}
      <footer
        ref={footerRef}
        className="relative bg-[#050506] border-t border-[rgba(200,169,106,0.2)] pt-16 pb-10"
      >
        <div className="ka-container">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[rgba(232,237,242,0.08)]">
            {/* Column 1: Brand */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 opacity-90">
                <BrandMark size={22} />
                <span className="font-en-label text-xs tracking-[0.26em] uppercase text-[#F7F2E8]">
                  KA CRYSTAL
                </span>
              </div>
              <p className="text-sm text-[#E8EDF2]/75 leading-relaxed">
                ذكرياتٌ محفورةٌ في الضوء.
              </p>
              <p className="font-en-label text-[11px] tracking-[0.18em] text-[#C8A96A] uppercase">
                Memories. Set in Light.
              </p>
            </div>

            {/* Column 2: Store */}
            <div className="space-y-3">
              <h2 className="text-xs text-[#C8A96A] font-medium">المتجر</h2>
              <ul className="space-y-2.5 text-sm text-[#E8EDF2]/80 list-none p-0 m-0">
                <li>
                  <AppLink to="/collections/?c=car" className="hover:text-[#F1DCA8] transition-colors">
                    تعليقات السيارة
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/collections/?c=blocks" className="hover:text-[#F1DCA8] transition-colors">
                    المكعبات الكلاسيكية
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/collections/?c=led" className="hover:text-[#F1DCA8] transition-colors">
                    المضيئة LED
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/collections/?c=corporate" className="hover:text-[#F1DCA8] transition-colors">
                    جوائز الشركات
                  </AppLink>
                </li>
              </ul>
            </div>

            {/* Column 3: Services */}
            <div className="space-y-3">
              <h2 className="text-xs text-[#C8A96A] font-medium">الخدمات</h2>
              <ul className="space-y-2.5 text-sm text-[#E8EDF2]/80 list-none p-0 m-0">
                <li>
                  <AppLink to="/studio/" className="hover:text-[#F1DCA8] transition-colors">
                    الاستوديو
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/corporate/" className="hover:text-[#F1DCA8] transition-colors">
                    للشركات
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/craft/" className="hover:text-[#F1DCA8] transition-colors">
                    الحرفة
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/faq/" className="hover:text-[#F1DCA8] transition-colors">
                    الأسئلة الشائعة
                  </AppLink>
                </li>
              </ul>
            </div>

            {/* Column 4: The House */}
            <div className="space-y-3">
              <h2 className="text-xs text-[#C8A96A] font-medium">العلامة</h2>
              <ul className="space-y-2.5 text-sm text-[#E8EDF2]/80 list-none p-0 m-0">
                <li>
                  <AppLink to="/about/" className="hover:text-[#F1DCA8] transition-colors">
                    عن KA CRYSTAL
                  </AppLink>
                </li>
                <li>
                  <AppLink to="/contact/" className="hover:text-[#F1DCA8] transition-colors">
                    تواصل
                  </AppLink>
                </li>
                <li>
                  <a
                    href="mailto:admin@kacrystal.com"
                    className="font-en-label text-xs tracking-[0.06em] text-[#F1DCA8] hover:text-[#C8A96A]"
                  >
                    admin@kacrystal.com
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#E8EDF2]/70">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-en-label tracking-[0.14em]">Kacrystal.com</span>
              <span aria-hidden="true">·</span>
              <span>الإمارات العربية المتحدة</span>
              <span aria-hidden="true">·</span>
              <span className="font-en-label">Manager Partner: Ahmed Al Hamidi</span>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="font-en-label">© 2026 KA CRYSTAL</span>
              <AppLink to="/privacy/" className="hover:text-[#F1DCA8] transition-colors">
                الخصوصية
              </AppLink>
              <AppLink to="/terms/" className="hover:text-[#F1DCA8] transition-colors">
                الشروط
              </AppLink>
              <AppLink to="/returns/" className="hover:text-[#F1DCA8] transition-colors">
                الاسترجاع
              </AppLink>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
