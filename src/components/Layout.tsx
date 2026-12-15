import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SITE_INFO } from '../data/siteData';
import { BrandMark } from './BrandMark';
import { AppLink, useAppRouter } from './AppRouterContext';
import { useRevealObserver, useScrollMetrics } from './Reveal';

interface LayoutProps {
  children: React.ReactNode;
  routeKey: string;
}

export const Layout: React.FC<LayoutProps> = ({ children, routeKey }) => {
  const { pathname } = useAppRouter();
  const { progress, scrolled } = useScrollMetrics();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useRevealObserver(routeKey);

  // Close mobile menu on route change or Escape
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-500 ${
          scrolled
            ? 'h-16 bg-[#0b0b0d]/85 backdrop-blur-md border-b border-[rgba(232,237,242,0.1)]'
            : 'h-[76px] bg-gradient-to-b from-[#050506]/85 via-[#050506]/40 to-transparent'
        }`}
      >
        <div className="ka-container h-full flex items-center justify-between gap-6">
          {/* Brand Zone (single compact lockup) */}
          <AppLink
            to="/"
            className="flex items-center gap-3 shrink-0 group text-decoration-none"
            aria-label="KA CRYSTAL — الصفحة الرئيسية"
          >
            <BrandMark
              size={scrolled ? 22 : 26}
              className="transition-transform duration-500"
            />
            <span
              className="font-en-label text-[14px] md:text-[15px] tracking-[0.26em] uppercase text-[#F7F2E8] whitespace-nowrap"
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
                    active ? 'text-[#F1DCA8]' : 'text-[#E8EDF2]/75 hover:text-[#F7F2E8]'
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

          {/* Primary Header CTA + Mobile Menu Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <AppLink
              to={SITE_INFO.nav_cta.href}
              className="btn btn--ghost btn--sm hidden sm:inline-flex"
            >
              {SITE_INFO.nav_cta.ar}
            </AppLink>

            <button
              type="button"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 border border-[rgba(200,169,106,0.22)] rounded-[2px] text-[#F7F2E8] hover:border-[#C8A96A] transition-colors"
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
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

      {/* Mobile Full-Screen Glass Navigation */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="القائمة الرئيسية"
          className="fixed inset-0 z-40 lg:hidden bg-[#050506]/95 backdrop-blur-xl flex flex-col justify-center px-8 pt-20 pb-10"
        >
          <nav className="flex flex-col gap-5">
            {SITE_INFO.nav.map((item) => (
              <AppLink
                key={item.id}
                to={item.href}
                className="font-ar-display text-3xl text-[#F7F2E8] hover:text-[#F1DCA8] py-2 border-b border-[rgba(200,169,106,0.14)]"
              >
                {item.ar}
              </AppLink>
            ))}
          </nav>
          <div className="mt-8">
            <AppLink to="/studio/" className="btn btn--primary w-full">
              {SITE_INFO.nav_cta.ar}
            </AppLink>
          </div>
        </div>
      )}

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
      <main id="main" className="flex-1">
        {children}
      </main>

      {/* Unified Footer */}
      <footer className="relative bg-[#050506] border-t border-[rgba(200,169,106,0.2)] pt-16 pb-10">
        <div className="ka-container">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-[rgba(232,237,242,0.08)]">
            {/* Column 1: Brand */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 opacity-85">
                <BrandMark size={22} />
                <span className="font-en-label text-xs tracking-[0.26em] uppercase text-[#F7F2E8]">
                  KA CRYSTAL
                </span>
              </div>
              <p className="text-sm text-[#E8EDF2]/65 leading-relaxed">
                ذكرياتٌ محفورةٌ في الضوء.
              </p>
              <p className="font-en-label text-[11px] tracking-[0.18em] text-[#C8A96A]/80 uppercase">
                Memories. Set in Light.
              </p>
            </div>

            {/* Column 2: Store */}
            <div className="space-y-3">
              <h2 className="text-xs text-[#C8A96A] font-medium">المتجر</h2>
              <ul className="space-y-2.5 text-sm text-[#E8EDF2]/70 list-none p-0 m-0">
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
              <ul className="space-y-2.5 text-sm text-[#E8EDF2]/70 list-none p-0 m-0">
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
              </ul>
            </div>

            {/* Column 4: The House */}
            <div className="space-y-3">
              <h2 className="text-xs text-[#C8A96A] font-medium">العلامة</h2>
              <ul className="space-y-2.5 text-sm text-[#E8EDF2]/70 list-none p-0 m-0">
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
                    className="font-en-label text-xs tracking-[0.06em] text-[#F1DCA8]/85 hover:text-[#F1DCA8]"
                  >
                    admin@kacrystal.com
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#E8EDF2]/45">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-en-label tracking-[0.14em]">Kacrystal.com</span>
              <span aria-hidden="true">·</span>
              <span>الإمارات العربية المتحدة</span>
              <span aria-hidden="true">·</span>
              <span className="font-en-label">Manager Partner: Ahmed Al Hamidi</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-en-label">© 2026 KA CRYSTAL</span>
              <AppLink to="/contact/" className="hover:text-[#E8EDF2]/80 transition-colors">
                سياسة الخصوصية · الشروط
              </AppLink>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
