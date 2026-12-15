import React, { useEffect, useState } from 'react';
import { stripRouterBase } from './AppRouterContext';

type SplashPhase = 'idle' | 'drawing' | 'lockup' | 'dissolve' | 'done';

const SPLASH_SESSION_KEY = 'kc_splash_v1';

interface SplashIntroProps {
  onComplete?: () => void;
}

/**
 * 2.6-second Light-Seam Splash Intro (Prompt #3):
 * - 0.00-0.35s: Single gold luminous point at center (#F1DCA8, 4px + halo)
 * - 0.35-1.25s: Continuous 1px gold stroke drawing KA monogram (easeInOutQuint)
 * - 1.25-1.70s: Stroke ignites (1.5px + sweep) & crystal diamond outer frame fades in
 * - 1.70-2.15s: "KA CRYSTAL" wordmark + gold hairline + Arabic tagline
 * - 2.15-2.60s: Holds, then scales 1.00 -> 1.02 & dissolves over 600ms cleanly
 */
export const SplashIntro: React.FC<SplashIntroProps> = ({ onComplete }) => {
  const [reducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  const [phase, setPhase] = useState<SplashPhase>(() => {
    if (typeof window === 'undefined') return 'done';
    const params = new URLSearchParams(window.location.search);
    if (params.get('splash') === '1') return 'idle';
    if (params.get('autostart') === '1') return 'done';
    if (window.location.hash) return 'done';
    const appPath = stripRouterBase(window.location.pathname);
    if (appPath !== '/') return 'done';
    try {
      if (window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1') return 'done';
    } catch {
      return 'done';
    }
    return 'idle';
  });

  const [skipAnnouncement, setSkipAnnouncement] = useState('');

  useEffect(() => {
    if (phase === 'done') {
      document.body.style.overflow = '';
      onComplete?.();
      return;
    }

    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore storage restriction
    }

    const hadScrollRestoration = 'scrollRestoration' in window.history;
    const prevRestoration = hadScrollRestoration ? window.history.scrollRestoration : 'auto';
    if (hadScrollRestoration) {
      window.history.scrollRestoration = 'manual';
    }
    if (window.scrollY !== 0) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    // Lock vertical scroll cleanly while overlay plays without shifting layout height
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let t1 = 0;
    let t2 = 0;
    let t3 = 0;
    let t4 = 0;

    if (reducedMotion) {
      setPhase('lockup');
      t1 = window.setTimeout(() => setPhase('dissolve'), 700);
      t2 = window.setTimeout(() => setPhase('done'), 920);
    } else {
      t1 = window.setTimeout(() => setPhase('drawing'), 350);
      t2 = window.setTimeout(() => setPhase('lockup'), 1700);
      t3 = window.setTimeout(() => setPhase('dissolve'), 2150);
      t4 = window.setTimeout(() => setPhase('done'), 2750);
    }

    const skip = () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      setSkipAnnouncement('تم تخطي الافتتاحية.');
      setPhase((curr) => (curr === 'done' || curr === 'dissolve' ? curr : 'dissolve'));
      window.setTimeout(() => setPhase('done'), 210);
    };

    const onKeyDown = () => skip();
    const onPointerDown = () => skip();
    const onWheel = () => skip();

    window.addEventListener('keydown', onKeyDown, { once: true });
    window.addEventListener('pointerdown', onPointerDown, { once: true });
    window.addEventListener('wheel', onWheel, { once: true, passive: true });

    return () => {
      document.body.style.overflow = prevOverflow;
      if (hadScrollRestoration) {
        window.history.scrollRestoration = prevRestoration;
      }
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('wheel', onWheel);
    };
  }, [phase === 'done', reducedMotion]);

  if (phase === 'done') {
    return skipAnnouncement ? (
      <div className="sr-only" aria-live="polite">
        {skipAnnouncement}
      </div>
    ) : null;
  }

  return (
    <>
      <div className="sr-only" aria-live="polite">
        {skipAnnouncement}
      </div>
      <div
        aria-hidden="true"
        data-testid="splash-intro"
        data-phase={phase}
        className={`ka-splash ${
          phase === 'dissolve' ? 'ka-splash--dissolve' : ''
        } ${reducedMotion ? 'ka-splash--reduced' : ''}`}
      >
        <div className="ka-splash__inner">
          {/* Center Point & Inline SVG Light-Seam Monogram */}
          <div className="ka-splash__mark-wrap">
            <div className="ka-splash__halo" />
            <div className="ka-splash__seed" />

            <svg
              width="124"
              height="174"
              viewBox="0 0 100 140"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="ka-splash__svg"
            >
              {/* Diamond crystal outer frame (ignites at 1.25-1.70s) */}
              <polygon
                points="50,4 96,70 50,136 4,70"
                stroke="rgba(232, 237, 242, 0.35)"
                strokeWidth="1.6"
                className="ka-splash__frame"
              />

              {/* Continuous Light Seam K->A path */}
              <path
                d="M 27 96 V 44 M 27 70 L 52 45 L 75 70 V 96 M 27 70 L 50 95 M 27 70 H 75"
                stroke="#F1DCA8"
                strokeLinecap="square"
                strokeLinejoin="miter"
                className="ka-splash__thread"
              />

              {/* Single light-sweep overlay across monogram */}
              <path
                d="M 27 96 V 44 M 27 70 L 52 45 L 75 70 V 96 M 27 70 L 50 95 M 27 70 H 75"
                stroke="#FFFFFF"
                strokeLinecap="square"
                strokeLinejoin="miter"
                className="ka-splash__sweep"
              />
            </svg>
          </div>

          {/* 1.70-2.15s Wordmark + Hairline + Arabic Tagline */}
          <div className="ka-splash__copy">
            <div className="ka-splash__wordmark font-en-label">KA CRYSTAL</div>
            <div className="ka-splash__hairline" />
            <p className="ka-splash__tagline font-ar-display">
              ذكرياتٌ محفورةٌ في الضوء.
            </p>
          </div>
        </div>
      </div>
    </>
  );
};
