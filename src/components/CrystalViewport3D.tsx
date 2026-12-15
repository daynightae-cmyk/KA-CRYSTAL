import React, { useEffect, useRef, useState } from 'react';
import {
  CRYSTAL_MODEL_SPECS,
  CrystalModelId,
} from '../three/crystalModelSpecs';
import type { CrystalController } from '../three/crystalScene';

export interface CrystalViewport3DProps {
  modelId: CrystalModelId;
  posterSrc?: string;
  posterAlt?: string;
  withLedBase?: boolean;
  lightOn?: boolean;
  kelvin?: number;
  intensity?: number;
  depth?: number;
  brightness?: number;
  contrast?: number;
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
  photoSource?: ImageBitmap | HTMLImageElement | null;
  showCalibrationLattice?: boolean;
  className?: string;
  aspectClassName?: string;
  showSpecBadge?: boolean;
  testId?: string;
}

function isLowPowerFallback(): boolean {
  if (typeof window === 'undefined') return true;
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return true;
  const isCoarse = window.matchMedia('(pointer: coarse)').matches;
  if (isCoarse && typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) {
    return true;
  }
  return false;
}

export const CrystalViewport3D: React.FC<CrystalViewport3DProps> = ({
  modelId,
  posterSrc,
  posterAlt = 'معاينة ثلاثية الأبعاد لقطعة كريستال KA CRYSTAL',
  withLedBase = true,
  lightOn = true,
  kelvin = 3200,
  intensity = 70,
  depth = 55,
  brightness = 0,
  contrast = 0,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
  photoSource = null,
  showCalibrationLattice = false,
  className = '',
  aspectClassName = 'aspect-square',
  showSpecBadge = true,
  testId = 'crystal-3d-viewport',
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<CrystalController | null>(null);
  const isVisibleRef = useRef<boolean>(true);

  const [inProximity, setInProximity] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [fallbackMode, setFallbackMode] = useState<boolean>(() => isLowPowerFallback());

  const latestPropsRef = useRef({
    modelId,
    withLedBase,
    lightOn,
    kelvin,
    intensity,
    depth,
    brightness,
    contrast,
    zoom,
    offsetX,
    offsetY,
    photoSource,
    showCalibrationLattice,
  });
  latestPropsRef.current = {
    modelId,
    withLedBase,
    lightOn,
    kelvin,
    intensity,
    depth,
    brightness,
    contrast,
    zoom,
    offsetX,
    offsetY,
    photoSource,
    showCalibrationLattice,
  };

  // Lazy proximity + visibility pausing via IntersectionObserver
  useEffect(() => {
    const el = wrapperRef.current;
    if (!el || fallbackMode || typeof IntersectionObserver === 'undefined') {
      if (!fallbackMode) setInProximity(true);
      return;
    }

    const proxIo = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInProximity(true);
          proxIo.disconnect();
        }
      },
      { rootMargin: '300px 0px' }
    );
    proxIo.observe(el);

    const pauseIo = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        isVisibleRef.current = visible;
        controllerRef.current?.setPaused(!visible);
      },
      { threshold: 0.02 }
    );
    pauseIo.observe(el);

    return () => {
      proxIo.disconnect();
      pauseIo.disconnect();
    };
  }, [fallbackMode]);

  // Mount WebGL canvas dynamically when within 300px
  useEffect(() => {
    if (!inProximity || fallbackMode) return;
    const host = canvasHostRef.current;
    if (!host) return;

    let cancelled = false;
    let resizeObs: ResizeObserver | null = null;
    let canvasEl: HTMLCanvasElement | null = null;

    import('../three/crystalScene')
      .then(({ initCrystal }) => {
        if (cancelled || !host) return;
        canvasEl = document.createElement('canvas');
        canvasEl.className = 'w-full h-full block';
        canvasEl.setAttribute('aria-label', posterAlt);
        host.innerHTML = '';
        host.appendChild(canvasEl);

        const p = latestPropsRef.current;
        const ctrl = initCrystal(canvasEl, {
          ...p,
          onFirstFrame: () => {
            if (!cancelled) setCanvasReady(true);
          },
          onContextLost: () => {
            if (!cancelled) setFallbackMode(true);
          },
        });
        controllerRef.current = ctrl;
        ctrl.updateOptions(latestPropsRef.current);
        ctrl.setPaused(!isVisibleRef.current);

        if (typeof ResizeObserver !== 'undefined') {
          resizeObs = new ResizeObserver(() => {
            ctrl.resize();
          });
          resizeObs.observe(host);
        }
      })
      .catch(() => {
        if (!cancelled) setFallbackMode(true);
      });

    return () => {
      cancelled = true;
      resizeObs?.disconnect();
      controllerRef.current?.dispose();
      controllerRef.current = null;
      if (canvasEl && canvasEl.parentNode === host) {
        host.removeChild(canvasEl);
      }
    };
  }, [inProximity, fallbackMode, posterAlt]);

  // Propagate UI/Slider updates seamlessly without destroying WebGL context
  useEffect(() => {
    controllerRef.current?.updateOptions({
      modelId,
      withLedBase,
      lightOn,
      kelvin,
      intensity,
      depth,
      brightness,
      contrast,
      zoom,
      offsetX,
      offsetY,
      photoSource,
      showCalibrationLattice,
    });
  }, [
    modelId,
    withLedBase,
    lightOn,
    kelvin,
    intensity,
    depth,
    brightness,
    contrast,
    zoom,
    offsetX,
    offsetY,
    photoSource,
    showCalibrationLattice,
  ]);

  const spec = CRYSTAL_MODEL_SPECS[modelId];

  return (
    <div
      ref={wrapperRef}
      data-testid={testId}
      className={`relative overflow-hidden border border-[rgba(200,169,106,0.22)] rounded-[4px] bg-[#050506] ${aspectClassName} ${className}`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(20, 20, 24, 0.95) 0%, rgba(5, 5, 6, 1) 75%)',
      }}
    >
      {/* Poster image stays visible underneath until 3D canvas fades in (or permanently in fallback mode) */}
      {posterSrc && (
        <img
          src={posterSrc}
          alt={posterAlt}
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-900 ${
            canvasReady && !fallbackMode ? 'opacity-0 pointer-events-none' : 'opacity-85'
          }`}
        />
      )}

      {/* Isolated WebGL canvas mount point */}
      {!fallbackMode && (
        <div
          ref={canvasHostRef}
          className={`absolute inset-0 w-full h-full transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
            canvasReady ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Subtle architectural spec badge in corner */}
      {showSpecBadge && (
        <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-2 border border-[rgba(200,169,106,0.22)] bg-[#0b0b0d]/85 px-3 py-1.5 rounded-[2px] text-[11px]">
          <span className="font-en-label text-[#C8A96A]">{spec.code}</span>
          <span className="text-[#E8EDF2]/35" aria-hidden="true">
            ·
          </span>
          <span className="font-en-label text-[#E8EDF2]/75">{spec.dimensionsMm}</span>
        </div>
      )}
    </div>
  );
};
