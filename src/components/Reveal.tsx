import { useEffect, useState } from 'react';

/**
 * Single shared IntersectionObserver per page view.
 * Observes all [data-reveal] elements and marks them `.in` once visible.
 *
 * Lazy route chunks (React.Suspense) mount their [data-reveal] sections AFTER
 * this effect first runs. A MutationObserver re-scans whenever new nodes are
 * inserted so late-mounted sections are registered immediately and can never
 * stay stuck at opacity: 0.
 */
export function useRevealObserver(routeKey: string) {
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supportsIO = typeof IntersectionObserver !== 'undefined';

    if (reduced || !supportsIO) {
      const markAll = () => {
        document
          .querySelectorAll<HTMLElement>('[data-reveal]')
          .forEach((el) => el.classList.add('in'));
      };
      markAll();
      const mo = new MutationObserver((mutations) => {
        if (mutations.some((m) => m.addedNodes.length > 0)) markAll();
      });
      mo.observe(document.body, { childList: true, subtree: true });
      return () => mo.disconnect();
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -4% 0px' }
    );

    const seen = new WeakSet<Element>();
    let order = 0;

    const register = (el: HTMLElement) => {
      if (seen.has(el)) return;
      seen.add(el);
      el.style.setProperty('--delay', `${(order % 6) * 80}ms`);
      order++;

      // Elements already near the top of the viewport become visible immediately.
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) {
        el.classList.add('in');
      } else {
        io.observe(el);
      }
    };

    const scan = () => {
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach(register);
    };

    scan();

    const mo = new MutationObserver((mutations) => {
      if (mutations.some((m) => m.addedNodes.length > 0)) scan();
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
    };
  }, [routeKey]);
}

/**
 * Tracks scroll progress (0..1) and whether page is scrolled past 80px.
 */
export function useScrollMetrics() {
  const [progress, setProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(1, Math.max(0, y / docHeight)) : 0;
      setProgress(ratio);
      setScrolled(y > 72);
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return { progress, scrolled };
}
