import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ProductItem, getProductAnglePaths } from '../data/siteData';
import { pointerFractionToFrameIndex } from '../utils/logic';
import { AppLink } from './AppRouterContext';

interface MultiAngleCardProps {
  product: ProductItem;
  eager?: boolean;
  showSize?: boolean;
}

export const MultiAngleCard: React.FC<MultiAngleCardProps> = ({
  product,
  eager = false,
  showSize = true,
}) => {
  const angles = useMemo(() => getProductAnglePaths(product.slug), [product.slug]);
  const [activeAngleIdx, setActiveAngleIdx] = useState<number>(0);
  const [preloadAngles, setPreloadAngles] = useState<boolean>(false);
  const [loadedDefault, setLoadedDefault] = useState<boolean>(false);
  const [failedDefault, setFailedDefault] = useState<boolean>(false);
  const hoverIntentRef = useRef<number | null>(null);
  const mediaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveAngleIdx(0);
    setPreloadAngles(false);
    setLoadedDefault(false);
    setFailedDefault(false);
  }, [product.slug]);

  useEffect(() => {
    return () => {
      if (hoverIntentRef.current !== null) {
        window.clearTimeout(hoverIntentRef.current);
      }
    };
  }, []);

  const isCoarsePointer = (pointerType?: string) => {
    if (pointerType && pointerType !== 'mouse') return true;
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(hover: none), (pointer: coarse)').matches;
    }
    return false;
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isCoarsePointer(e.pointerType)) return;
    if (hoverIntentRef.current !== null) window.clearTimeout(hoverIntentRef.current);
    hoverIntentRef.current = window.setTimeout(() => {
      setPreloadAngles(true);
    }, 140);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isCoarsePointer(e.pointerType)) return;
    const rect = mediaRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const fraction = (e.clientX - rect.left) / rect.width;
    const nextIdx = pointerFractionToFrameIndex(fraction, 3);
    if (!preloadAngles) setPreloadAngles(true);
    if (nextIdx !== activeAngleIdx) {
      setActiveAngleIdx(nextIdx);
    }
  };

  const handlePointerLeave = () => {
    if (hoverIntentRef.current !== null) {
      window.clearTimeout(hoverIntentRef.current);
      hoverIntentRef.current = null;
    }
    setActiveAngleIdx(0);
  };

  const previewList = [angles.a, angles.b, angles.c];

  return (
    <AppLink
      to={`/collections/${product.collection}/${product.slug}/`}
      className="product-card"
      data-testid={`product-card-${product.slug}`}
      data-angle={activeAngleIdx}
    >
      <div
        ref={mediaRef}
        className="product-card__media"
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {/* 1px gold top loading bar */}
        <div
          aria-hidden="true"
          className="ka-loader-line"
          style={{
            width: loadedDefault ? '100%' : '45%',
            opacity: loadedDefault || failedDefault ? 0 : 0.75,
          }}
        />

        {failedDefault ? (
          <div className="w-full h-full flex items-center justify-center bg-[#111114] px-6 text-center text-sm text-[#E8EDF2]/70">
            {product.name_ar}
          </div>
        ) : (
          <>
            <img
              src={angles.a}
              srcSet={angles.srcSets[0]}
              sizes={angles.hasMaster ? '(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 94vw' : undefined}
              alt={`${product.name_ar} — ${product.size}`}
              width={600}
              height={750}
              loading={eager ? 'eager' : 'lazy'}
              decoding="async"
              onLoad={() => setLoadedDefault(true)}
              onError={() => setFailedDefault(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
            {preloadAngles &&
              previewList.slice(1).map((src, i) => {
                const idx = i + 1;
                return (
                  <img
                    key={src}
                    src={src}
                    srcSet={angles.srcSets[idx]}
                    sizes={angles.hasMaster ? '(min-width: 1024px) 30vw, (min-width: 768px) 46vw, 94vw' : undefined}
                    alt=""
                    aria-hidden="true"
                    width={600}
                    height={750}
                    decoding="async"
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-180 pointer-events-none ${
                      activeAngleIdx === idx ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                );
              })}
          </>
        )}

        {/* Three-frame angle rail mirrors the active product view on fine pointers. */}
        <div className="product-card__angle-rail" aria-hidden="true">
          {[0, 1, 2].map((angle) => (
            <span
              key={angle}
              className={`product-card__angle-segment ${activeAngleIdx === angle ? 'is-active' : ''}`}
            />
          ))}
        </div>

        <div className="product-card__sweep" aria-hidden="true" />

        {product.badge_ar && (
          <span className="product-card__badge">{product.badge_ar}</span>
        )}

        {/* Touch-only 360 indicator glyph */}
        <span className="product-card__touch-glyph" aria-hidden="true">
          360
        </span>
      </div>

      <div className="product-card__body space-y-1.5">
        <h2 className="product-card__name m-0">{product.name_ar}</h2>
        {showSize && (
          <p className="font-en-label text-xs tracking-[0.08em] text-[#E8EDF2]/65 m-0">
            {product.size}
          </p>
        )}
        <div className="product-card__price pt-1 flex items-baseline gap-1.5 text-[15px] text-[#C8A96A]">
          <span>من</span>
          <span className="num-tabular">{product.price_aed.toLocaleString('en-US')}</span>
          <span>د.إ</span>
          <sup className="text-[10px] text-[#E8EDF2]/65">إرشادي</sup>
        </div>
      </div>
    </AppLink>
  );
};
