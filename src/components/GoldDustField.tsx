import React, { useEffect, useRef } from 'react';

interface GoldDustFieldProps {
  /** Additional classes for the canvas element. */
  className?: string;
  /** Particle budget; higher = denser dust. Defaults to a tasteful sparse field. */
  density?: number;
  /** data-testid for diagnostics. */
  testId?: string;
}

interface DustParticle {
  x: number;
  y: number;
  r: number;
  depth: number; // 0.2..1 — controls parallax strength, size and brightness
  vy: number; // upward drift, px/s
  phase: number; // horizontal wobble phase
  wobbleAmp: number; // px
  wobbleSpeed: number;
  alphaBase: number;
  alphaAmp: number;
  alphaSpeed: number;
  color: string;
}

const GOLD_PALETTE = ['#C8A96A', '#F1DCA8', '#FFF6DD', '#E3C98B'];
const MAX_DPR = 2;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Ambient gold-dust particle layer (decorative, aria-hidden, pointer-events-none).
 *
 * - Canvas rendered at devicePixelRatio (capped at 2) and resized via ResizeObserver.
 * - Particles drift upward with a gentle horizontal wobble and slow alpha twinkle.
 * - Pointer position (when it is over the parent plate) shifts particles by depth
 *   for a soft parallax; easing keeps it smooth and cheap.
 * - The rAF loop pauses when the canvas leaves the viewport or the tab is hidden.
 * - Under prefers-reduced-motion a single static, faint frame is drawn once —
 *   the signature mood without any movement.
 */
export const GoldDustField: React.FC<GoldDustFieldProps> = ({
  className = '',
  density = 0.00009,
  testId = 'gold-dust',
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement ?? canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = prefersReducedMotion();
    let width = 0;
    let height = 0;
    let dpr = 1;
    let particles: DustParticle[] = [];
    let rafId = 0;
    let lastTs = 0;
    let running = false;
    let inViewport = true;
    let pointerX = 0.5;
    let pointerY = 0.5;
    let easedX = 0.5;
    let easedY = 0.5;
    let pointerActive = false;

    const rand = (min: number, max: number) => min + Math.random() * (max - min);

    const seed = () => {
      const count = Math.max(18, Math.min(140, Math.round(width * height * density)));
      particles = Array.from({ length: count }, () => {
        const depth = rand(0.2, 1);
        return {
          x: rand(0, width),
          y: rand(0, height),
          r: rand(0.4, 1.7) * (0.5 + depth * 0.7),
          depth,
          vy: -rand(3, 13) * (0.35 + depth * 0.8),
          phase: rand(0, Math.PI * 2),
          wobbleAmp: rand(4, 18),
          wobbleSpeed: rand(0.08, 0.3),
          alphaBase: rand(0.12, 0.4),
          alphaAmp: rand(0.08, 0.3),
          alphaSpeed: rand(0.4, 1.4),
          color: GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)],
        };
      });
    };

    const resize = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.round(rect.width));
      height = Math.max(1, Math.round(rect.height));
      dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
      if (reduced) drawFrame(0);
    };

    const drawFrame = (t: number) => {
      ctx.clearRect(0, 0, width, height);
      easedX += (pointerX - easedX) * 0.06;
      easedY += (pointerY - easedY) * 0.06;
      const px = pointerActive ? (easedX - 0.5) : 0;
      const py = pointerActive ? (easedY - 0.5) : 0;

      for (const p of particles) {
        const twinkle = reduced
          ? 0
          : Math.sin(t * 0.001 * p.alphaSpeed + p.phase) * p.alphaAmp;
        const alpha = Math.max(0, Math.min(1, p.alphaBase + twinkle)) * (0.45 + p.depth * 0.55);
        const wob = reduced ? 0 : Math.sin(t * 0.001 * p.wobbleSpeed + p.phase) * p.wobbleAmp;
        const x = p.x + wob - px * 46 * p.depth;
        const y = p.y - py * 26 * p.depth;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(((x % width) + width) % width, ((y % height) + height) % height, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const step = (ts: number) => {
      if (!running) return;
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0;
      lastTs = ts;
      for (const p of particles) {
        p.y += p.vy * dt;
        if (p.y < -4) {
          p.y = height + 4;
          p.x = Math.random() * width;
        }
      }
      drawFrame(ts);
      rafId = window.requestAnimationFrame(step);
    };

    const start = () => {
      if (reduced || running || !inViewport || document.hidden) return;
      running = true;
      lastTs = 0;
      rafId = window.requestAnimationFrame(step);
    };

    const stop = () => {
      running = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      pointerX = (e.clientX - rect.left) / Math.max(1, rect.width);
      pointerY = (e.clientY - rect.top) / Math.max(1, rect.height);
      pointerActive = true;
    };
    const onPointerLeave = () => {
      pointerActive = false;
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(parent);

    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries.some((e) => e.isIntersecting);
        if (inViewport) start();
        else stop();
      },
      { threshold: 0 }
    );
    io.observe(canvas);

    if (!reduced) {
      parent.addEventListener('pointermove', onPointerMove, { passive: true });
      parent.addEventListener('pointerleave', onPointerLeave);
      document.addEventListener('visibilitychange', onVisibility);
      start();
    }

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      parent.removeEventListener('pointermove', onPointerMove);
      parent.removeEventListener('pointerleave', onPointerLeave);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid={testId}
      className={`pointer-events-none select-none ${className}`}
    />
  );
};