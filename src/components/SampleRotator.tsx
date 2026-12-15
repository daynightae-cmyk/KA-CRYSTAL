import React, { useCallback, useEffect, useRef, useState } from 'react';
import { nearestFrameIndex, stepFrameIndex, wrapFrameIndex } from '../utils/logic';

export interface SampleRotatorThumbnail {
  src: string;
  label: string;
}

interface SampleRotatorProps {
  frames: string[];
  srcSets?: (string | undefined)[];
  sizes?: string;
  fetchPriority?: 'high' | 'auto' | 'low';
  alt: string;
  width: number;
  height: number;
  initialIndex?: number;
  reducedMotionIndex?: number;
  autoRotateMs?: number;
  showHint?: boolean;
  thumbnails?: SampleRotatorThumbnail[];
  testId?: string;
  onFrameChange?: (index: number) => void;
  className?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const SampleRotator: React.FC<SampleRotatorProps> = ({
  frames,
  srcSets,
  sizes,
  fetchPriority,
  alt,
  width,
  height,
  initialIndex = 0,
  reducedMotionIndex = 2,
  autoRotateMs = 2500,
  showHint = true,
  thumbnails,
  testId = 'sample-rotator',
  onFrameChange,
  className = '',
}) => {
  const total = frames.length;
  const [reduced, setReduced] = useState<boolean>(prefersReducedMotion);
  const startIdx = reduced
    ? wrapFrameIndex(reducedMotionIndex, total)
    : wrapFrameIndex(initialIndex, total);

  const [activeIndex, setActiveIndex] = useState<number>(startIdx);
  const [loadedSet, setLoadedSet] = useState<Record<number, boolean>>({});
  const [failedSet, setFailedSet] = useState<Record<number, boolean>>({});
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isInView, setIsInView] = useState<boolean>(true);
  const [isTabVisible, setIsTabVisible] = useState<boolean>(
    typeof document === 'undefined' ? true : document.visibilityState === 'visible'
  );
  const [liveAnnouncement, setLiveAnnouncement] = useState<string>('');

  const stageRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef<number>(startIdx);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    lastX: number;
    lastTime: number;
    velocityPxPerMs: number;
    startContinuous: number;
    currentContinuous: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    lastX: 0,
    lastTime: 0,
    velocityPxPerMs: 0,
    startContinuous: startIdx,
    currentContinuous: startIdx,
  });
  const inertiaRafRef = useRef<number | null>(null);

  useEffect(() => {
    const safeStart = prefersReducedMotion()
      ? wrapFrameIndex(reducedMotionIndex, total)
      : wrapFrameIndex(initialIndex, total);
    activeIndexRef.current = safeStart;
    setActiveIndex(safeStart);
    setHasInteracted(false);
    setLoadedSet({});
    setFailedSet({});
    setLiveAnnouncement('');
  }, [frames, initialIndex, reducedMotionIndex, total]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => {
      const next = mq.matches;
      setReduced(next);
      if (next) {
        const fixed = wrapFrameIndex(reducedMotionIndex, total);
        activeIndexRef.current = fixed;
        setActiveIndex(fixed);
      }
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [reducedMotionIndex, total]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setIsInView(entries[0].isIntersecting);
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVis = () => setIsTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  useEffect(() => {
    return () => {
      if (inertiaRafRef.current !== null) cancelAnimationFrame(inertiaRafRef.current);
    };
  }, []);

  const commitFrame = useCallback(
    (nextIdx: number, announce: boolean) => {
      const wrapped = wrapFrameIndex(nextIdx, total);
      if (wrapped !== activeIndexRef.current) {
        activeIndexRef.current = wrapped;
        setActiveIndex(wrapped);
        onFrameChange?.(wrapped);
        if (announce) {
          setLiveAnnouncement(`الزاوية ${wrapped + 1} من ${total}`);
        }
      } else if (announce) {
        setLiveAnnouncement(`الزاوية ${wrapped + 1} من ${total}`);
      }
    },
    [onFrameChange, total]
  );

  // Preload all frames cleanly
  useEffect(() => {
    let cancelled = false;
    frames.forEach((src, idx) => {
      const img = new Image();
      img.onload = () => {
        if (!cancelled) {
          setLoadedSet((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
        }
      };
      img.onerror = () => {
        if (!cancelled) {
          setFailedSet((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
        }
      };
      img.src = src;
    });
    return () => {
      cancelled = true;
    };
  }, [frames]);

  // Idle auto-rotation (pauses on hover, drag, focus, offscreen, hidden tab, or reduced-motion)
  useEffect(() => {
    if (
      reduced ||
      autoRotateMs <= 0 ||
      total <= 1 ||
      isHovered ||
      isDragging ||
      isFocused ||
      !isInView ||
      !isTabVisible
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      commitFrame(stepFrameIndex(activeIndexRef.current, 1, total), false);
    }, autoRotateMs);
    return () => window.clearInterval(timer);
  }, [
    autoRotateMs,
    commitFrame,
    isDragging,
    isFocused,
    isHovered,
    isInView,
    isTabVisible,
    reduced,
    total,
  ]);

  const stopInertia = () => {
    if (inertiaRafRef.current !== null) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    stopInertia();
    setHasInteracted(true);
    setIsDragging(true);
    const stage = stageRef.current;
    stage?.setPointerCapture(e.pointerId);

    const now = performance.now();
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      lastTime: now,
      velocityPxPerMs: 0,
      startContinuous: activeIndexRef.current,
      currentContinuous: activeIndexRef.current,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dt = Math.max(1, now - ds.lastTime);
    const instV = (e.clientX - ds.lastX) / dt;
    ds.velocityPxPerMs = ds.velocityPxPerMs * 0.55 + instV * 0.45;
    ds.lastX = e.clientX;
    ds.lastTime = now;

    const pxPerFrame = Math.max(26, (stageRef.current?.clientWidth ?? 480) / Math.max(6, total));
    const deltaFrames = (e.clientX - ds.startX) / pxPerFrame;
    ds.currentContinuous = ds.startContinuous + deltaFrames;
    const nextDiscrete = nearestFrameIndex(ds.currentContinuous, total);
    if (nextDiscrete !== activeIndexRef.current) {
      commitFrame(nextDiscrete, false);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active || ds.pointerId !== e.pointerId) return;
    ds.active = false;
    setIsDragging(false);

    try {
      stageRef.current?.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore if capture already released
    }

    if (reduced) {
      commitFrame(nearestFrameIndex(ds.currentContinuous, total), true);
      return;
    }

    const pxPerFrame = Math.max(26, (stageRef.current?.clientWidth ?? 480) / Math.max(6, total));
    const coastFrames = Math.max(-3, Math.min(3, (ds.velocityPxPerMs * 180) / pxPerFrame));
    const fromVal = ds.currentContinuous;
    const targetContinuous = Math.round(fromVal + coastFrames);
    const startedAt = performance.now();
    const duration = 400;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const interp = fromVal + (targetContinuous - fromVal) * eased;
      const discrete = nearestFrameIndex(interp, total);
      if (discrete !== activeIndexRef.current) {
        commitFrame(discrete, t >= 1);
      }
      if (t < 1) {
        inertiaRafRef.current = requestAnimationFrame(tick);
      } else {
        inertiaRafRef.current = null;
        commitFrame(targetContinuous, true);
      }
    };

    if (Math.abs(targetContinuous - fromVal) < 0.08) {
      commitFrame(targetContinuous, true);
    } else {
      inertiaRafRef.current = requestAnimationFrame(tick);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setHasInteracted(true);
      commitFrame(stepFrameIndex(activeIndexRef.current, -1, total), true);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setHasInteracted(true);
      commitFrame(stepFrameIndex(activeIndexRef.current, 1, total), true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      setHasInteracted(true);
      commitFrame(0, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      setHasInteracted(true);
      commitFrame(total - 1, true);
    }
  };

  const loadedCount = Object.keys(loadedSet).length;
  const loadPct = total > 0 ? Math.min(100, Math.round((loadedCount / total) * 100)) : 100;
  const activeReady = Boolean(loadedSet[activeIndex]);
  const activeFailed = Boolean(failedSet[activeIndex]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div
        ref={stageRef}
        data-testid={testId}
        data-frame={activeIndex}
        tabIndex={0}
        role="group"
        aria-roledescription="عارض قطعة كريستال بزوايا متعددة"
        aria-label={`${alt} — الزاوية ${activeIndex + 1} من ${total}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerEnter={() => setIsHovered(true)}
        onPointerLeave={() => setIsHovered(false)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        onKeyDown={handleKeyDown}
        style={{ touchAction: 'pan-y' }}
        className={`relative aspect-[4/5] w-full overflow-hidden rounded-[2px] border border-[rgba(200,169,106,0.22)] bg-[#050506] select-none focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#F1DCA8] focus-visible:outline-offset-2 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* 1px gold top loader progress line */}
        <div
          aria-hidden="true"
          className="ka-loader-line"
          style={{
            width: `${loadPct}%`,
            opacity: activeReady || loadPct >= 100 ? 0 : 0.9,
          }}
        />

        {activeFailed ? (
          <div className="absolute inset-0 flex items-center justify-center bg-[#111114] text-sm text-[#E8EDF2]/65 px-6 text-center">
            {alt}
          </div>
        ) : (
          <img
            src={frames[activeIndex]}
            srcSet={srcSets?.[activeIndex]}
            sizes={srcSets?.[activeIndex] ? sizes : undefined}
            fetchPriority={fetchPriority}
            alt={`${alt} — زاوية ${activeIndex + 1}`}
            width={width}
            height={height}
            draggable={false}
            onLoad={() => setLoadedSet((prev) => ({ ...prev, [activeIndex]: true }))}
            onError={() => setFailedSet((prev) => ({ ...prev, [activeIndex]: true }))}
            className={`w-full h-full object-cover pointer-events-none transition-opacity duration-600 ${
              activeReady ? 'opacity-100' : 'opacity-90'
            }`}
          />
        )}

        {/* Subtle bottom-left/right angle counter + one-time drag hint */}
        <div className="absolute bottom-4 inset-x-4 flex items-center justify-between gap-3 pointer-events-none">
          <span
            data-testid={`${testId}-hint`}
            className={`px-3 py-1.5 rounded-[2px] bg-[#0b0b0d]/78 border border-[rgba(200,169,106,0.2)] text-xs text-[#E8EDF2]/80 backdrop-blur-sm transition-opacity duration-500 ${
              !reduced && showHint && !hasInteracted ? 'opacity-100' : 'opacity-0'
            }`}
          >
            اسحب لتدوير القطعة
          </span>

          <span className="font-en-label text-[11px] tracking-[0.14em] text-[#C8A96A]/85 bg-[#0b0b0d]/75 border border-[rgba(200,169,106,0.18)] px-2.5 py-1 rounded-[2px]">
            {String(activeIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>

        {/* Live polite announcer on discrete frame change */}
        <span className="sr-only" aria-live="polite" data-testid={`${testId}-live`}>
          {liveAnnouncement}
        </span>
      </div>

      {/* Angle Indicator Dots */}
      <div className="flex items-center justify-center gap-2.5" role="group" aria-label="اختيار زاوية المشاهدة">
        {frames.map((_, idx) => {
          const isActive = idx === activeIndex;
          return (
            <button
              key={idx}
              type="button"
              data-testid={`${testId}-dot-${idx}`}
              aria-label={`الزاوية ${idx + 1} من ${total}`}
              aria-current={isActive ? 'true' : undefined}
              onClick={() => {
                stopInertia();
                setHasInteracted(true);
                commitFrame(idx, true);
              }}
              className="p-1.5 flex items-center justify-center cursor-pointer bg-transparent border-0"
            >
              <span
                className={`block h-[6px] rounded-full transition-all duration-300 ${
                  isActive
                    ? 'w-5 bg-[#C8A96A]'
                    : 'w-[6px] bg-[rgba(232,237,242,0.28)] hover:bg-[rgba(200,169,106,0.65)]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Optional Thumbnail Strip (for 4-angle Product Buy Plate) */}
      {thumbnails && thumbnails.length > 0 && (
        <div
          className="grid grid-cols-4 gap-3"
          role="group"
          aria-label="مصغّرات زوايا القطعة"
        >
          {thumbnails.map((thumb, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={thumb.src}
                type="button"
                data-testid={`${testId}-thumb-${idx}`}
                aria-pressed={isActive}
                onClick={() => {
                  stopInertia();
                  setHasInteracted(true);
                  commitFrame(idx, true);
                }}
                className={`group text-right border rounded-[2px] overflow-hidden bg-[#0b0b0d] transition-colors duration-300 cursor-pointer ${
                  isActive
                    ? 'border-[#C8A96A]'
                    : 'border-[rgba(200,169,106,0.18)] hover:border-[rgba(200,169,106,0.45)]'
                }`}
              >
                <div className="aspect-[4/5] overflow-hidden bg-[#050506]">
                  <img
                    src={thumb.src}
                    alt={`${alt} — ${thumb.label}`}
                    width={600}
                    height={750}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full object-cover transition-opacity duration-300 ${
                      isActive ? 'opacity-100' : 'opacity-70 group-hover:opacity-95'
                    }`}
                  />
                </div>
                <span
                  className={`block px-2 py-1.5 text-[11px] truncate ${
                    isActive ? 'text-[#F1DCA8]' : 'text-[#E8EDF2]/65'
                  }`}
                >
                  {thumb.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
