import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CopyIcon, DownloadIcon, MailIcon, RotateCcwIcon, UploadIcon } from '../components/Icons';
import { PACKAGES, PRODUCTS, resolveSceneAsset } from '../data/siteData';
import {
  CrystalShape,
  SHAPE_LABELS,
  buildStudioOrderMailto,
  clampOffset,
  kelvinToRgb,
} from '../utils/logic';
import { useAppRouter } from '../components/AppRouterContext';
import { CrystalViewport3D } from '../components/CrystalViewport3D';
import { studioShapeToModelId } from '../three/crystalModelSpecs';
import { usePageMeta } from '../seo/usePageMeta';

interface StudioSettings {
  shape: CrystalShape;
  zoom: number;
  offsetX: number;
  offsetY: number;
  depth: number;
  brightness: number;
  contrast: number;
  lightOn: boolean;
  kelvin: number;
  intensity: number;
  occasion: string;
  message: string;
}

const DEFAULT_SETTINGS: StudioSettings = {
  shape: 'rect',
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  depth: 55,
  brightness: 0,
  contrast: 0,
  lightOn: true,
  kelvin: 3200,
  intensity: 70,
  occasion: PACKAGES.occasions[4]?.ar ?? 'الأعراس والمناسبات',
  message: '',
};

const STORAGE_KEY = 'kacrystal_studio_settings_v1';

/**
 * Draws each crystal shape path in a 100x100 coordinate space, then transforms to canvas box.
 */
function createShapePath(shape: CrystalShape, x: number, y: number, w: number, h: number): Path2D {
  const path = new Path2D();
  const sx = w / 100;
  const sy = h / 100;

  const px = (vx: number) => x + vx * sx;
  const py = (vy: number) => y + vy * sy;

  if (shape === 'rect') {
    path.moveTo(px(6), py(4));
    path.lineTo(px(94), py(4));
    path.lineTo(px(94), py(96));
    path.lineTo(px(6), py(96));
    path.closePath();
  } else if (shape === 'round') {
    path.ellipse(px(50), py(50), 45 * sx, 45 * sy, 0, 0, Math.PI * 2);
  } else if (shape === 'arch') {
    path.moveTo(px(12), py(96));
    path.lineTo(px(12), py(46));
    path.arc(px(50), py(46), 38 * sx, Math.PI, 0, false);
    path.lineTo(px(88), py(96));
    path.closePath();
  } else if (shape === 'diamond') {
    path.moveTo(px(50), py(3));
    path.lineTo(px(94), py(50));
    path.lineTo(px(50), py(97));
    path.lineTo(px(6), py(50));
    path.closePath();
  } else if (shape === 'faceted') {
    path.moveTo(px(26), py(4));
    path.lineTo(px(74), py(4));
    path.lineTo(px(94), py(24));
    path.lineTo(px(94), py(76));
    path.lineTo(px(74), py(96));
    path.lineTo(px(26), py(96));
    path.lineTo(px(6), py(76));
    path.lineTo(px(6), py(24));
    path.closePath();
  } else {
    // Heart
    path.moveTo(px(50), py(92));
    path.bezierCurveTo(px(12), py(66), px(4), py(40), px(16), py(22));
    path.bezierCurveTo(px(27), py(8), px(44), py(14), px(50), py(28));
    path.bezierCurveTo(px(56), py(14), px(73), py(8), px(84), py(22));
    path.bezierCurveTo(px(96), py(40), px(88), py(66), px(50), py(92));
    path.closePath();
  }
  return path;
}

export const StudioPage: React.FC = () => {
  usePageMeta({
    title: 'استوديو التخصيص المباشر 3D | KA CRYSTAL',
    description:
      'ارفع صورتك على جهازك، اختر شكل الكريستال، اضبط القص والعمق وحرارة الإضاءة، وشاهد المعاينة ثلاثية الأبعاد فورًا قبل الطلب.',
    path: '/studio/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'الرئيسية', item: 'https://kacrystal.com/' },
        { '@type': 'ListItem', position: 2, name: 'الاستوديو', item: 'https://kacrystal.com/studio/' },
      ],
    },
  });

  const { search } = useAppRouter();
  const params = new URLSearchParams(search);
  const productSlug = params.get('p');
  const isHandoff = params.get('handoff') === '1';

  const selectedProduct = useMemo(
    () => PRODUCTS.find((p) => p.slug === productSlug) ?? null,
    [productSlug]
  );

  const [settings, setSettings] = useState<StudioSettings>(() => {
    try {
      const saved = window.sessionStorage.getItem(STORAGE_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [photoBitmap, setPhotoBitmap] = useState<ImageBitmap | HTMLImageElement | null>(null);
  const [photoFileName, setPhotoFileName] = useState<string>('');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [liveStatus, setLiveStatus] = useState<string>('');
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);
  const [isDraggingDropzone, setIsDraggingDropzone] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [orderDraftOpen, setOrderDraftOpen] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
  const [renderMode, setRenderMode] = useState<'2d' | '3d'>('3d');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const rafRef = useRef<number>(0);

  // Persist non-image settings in sessionStorage
  useEffect(() => {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  // Create reusable subtle laser micro-point stipple pattern once
  const stipplePatternRef = useRef<CanvasPattern | null>(null);

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    // L5: Studio Obsidian Backdrop
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 40, W * 0.5, H * 0.5, W * 0.72);
    bgGrad.addColorStop(0, '#141418');
    bgGrad.addColorStop(0.65, '#09090b');
    bgGrad.addColorStop(1, '#050506');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const crystalX = W * 0.16;
    const crystalY = H * 0.1;
    const crystalW = W * 0.68;
    const crystalH = H * 0.68;

    const { r, g, b } = kelvinToRgb(settings.kelvin);
    const glowAlpha = settings.lightOn ? (settings.intensity / 100) * 0.55 : 0;

    // LED base glow ellipse
    if (settings.lightOn && glowAlpha > 0) {
      const baseGlow = ctx.createRadialGradient(
        W * 0.5,
        crystalY + crystalH + 26,
        12,
        W * 0.5,
        crystalY + crystalH + 26,
        crystalW * 0.65
      );
      baseGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${glowAlpha})`);
      baseGlow.addColorStop(0.5, `rgba(${r}, ${g}, ${b}, ${glowAlpha * 0.25})`);
      baseGlow.addColorStop(1, 'rgba(5,5,6,0)');
      ctx.fillStyle = baseGlow;
      ctx.fillRect(0, crystalY + crystalH - 120, W, 320);
    }

    // L4: Surface shadow beneath crystal
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.filter = 'blur(28px)';
    ctx.beginPath();
    ctx.ellipse(W * 0.5, crystalY + crystalH + 34, crystalW * 0.38, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Pedestal base bar
    if (settings.lightOn) {
      const pedGrad = ctx.createLinearGradient(
        crystalX + crystalW * 0.12,
        0,
        crystalX + crystalW * 0.88,
        0
      );
      pedGrad.addColorStop(0, '#4f3b19');
      pedGrad.addColorStop(0.5, '#c8a96a');
      pedGrad.addColorStop(1, '#4f3b19');
      ctx.fillStyle = pedGrad;
      ctx.fillRect(crystalX + crystalW * 0.12, crystalY + crystalH + 14, crystalW * 0.76, 16);

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(settings.intensity / 100) * 0.85})`;
      ctx.fillRect(crystalX + crystalW * 0.14, crystalY + crystalH + 12, crystalW * 0.72, 3);
    }

    // L3: Crystal shape path
    const shapePath = createShapePath(settings.shape, crystalX, crystalY, crystalW, crystalH);

    // Crystal interior dark glass fill
    ctx.save();
    ctx.clip(shapePath);
    const glassBg = ctx.createLinearGradient(crystalX, crystalY, crystalX + crystalW, crystalY + crystalH);
    glassBg.addColorStop(0, 'rgba(232, 237, 242, 0.08)');
    glassBg.addColorStop(0.5, 'rgba(17, 17, 20, 0.88)');
    glassBg.addColorStop(1, 'rgba(5, 5, 6, 0.96)');
    ctx.fillStyle = glassBg;
    ctx.fillRect(crystalX, crystalY, crystalW, crystalH);

    if (photoBitmap) {
      const imgW = photoBitmap.width;
      const imgH = photoBitmap.height;
      const baseScale = Math.max(crystalW / imgW, crystalH / imgH);
      const drawW = imgW * baseScale * settings.zoom;
      const drawH = imgH * baseScale * settings.zoom;
      const dx = crystalX + (crystalW - drawW) / 2 + settings.offsetX;
      const dy = crystalY + (crystalH - drawH) / 2 + settings.offsetY;

      // Laser subsurface engraving simulation: grayscale + depth contrast + subtle blur
      const blurPx = (settings.depth / 100) * 1.4;
      const contrastVal = 100 + settings.contrast + settings.depth * 0.28;
      const brightVal = 100 + settings.brightness;
      ctx.save();
      ctx.filter = `grayscale(100%) contrast(${contrastVal}%) brightness(${brightVal}%) blur(${blurPx.toFixed(2)}px)`;
      ctx.globalAlpha = 0.9;
      ctx.drawImage(photoBitmap, dx, dy, drawW, drawH);
      ctx.restore();

      // Micro-point laser stipple texture
      if (!stipplePatternRef.current) {
        const dotCanvas = document.createElement('canvas');
        dotCanvas.width = 16;
        dotCanvas.height = 16;
        const dctx = dotCanvas.getContext('2d');
        if (dctx) {
          dctx.fillStyle = 'rgba(241, 220, 168, 0.25)';
          dctx.fillRect(2, 2, 1.5, 1.5);
          dctx.fillRect(10, 8, 1.5, 1.5);
          dctx.fillRect(6, 13, 1.2, 1.2);
          stipplePatternRef.current = ctx.createPattern(dotCanvas, 'repeat');
        }
      }
      if (stipplePatternRef.current) {
        ctx.save();
        ctx.globalAlpha = 0.22 + (settings.depth / 100) * 0.24;
        ctx.fillStyle = stipplePatternRef.current;
        ctx.fillRect(crystalX, crystalY, crystalW, crystalH);
        ctx.restore();
      }

      // Warm champagne gold multiply tint (8%)
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = 'rgba(200, 169, 106, 0.92)';
      ctx.globalAlpha = 0.14;
      ctx.fillRect(crystalX, crystalY, crystalW, crystalH);
      ctx.restore();

      // LED light wash from bottom inside crystal
      if (settings.lightOn) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const lightWash = ctx.createLinearGradient(0, crystalY + crystalH, 0, crystalY);
        lightWash.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${(settings.intensity / 100) * 0.22})`);
        lightWash.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, 0.04)`);
        lightWash.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lightWash;
        ctx.fillRect(crystalX, crystalY, crystalW, crystalH);
        ctx.restore();
      }
    } else {
      // Empty state inside transparent crystal (no fake family portrait!)
      ctx.fillStyle = 'rgba(241, 220, 168, 0.65)';
      ctx.font = '400 28px Tajawal, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('ارفع صورة لتبدأ', W * 0.5, crystalY + crystalH * 0.5);
    }

    // L2: Optical glass bevel reflections
    const bevelTopLeft = ctx.createLinearGradient(crystalX, crystalY, crystalX + crystalW * 0.55, crystalY + crystalH * 0.55);
    bevelTopLeft.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    bevelTopLeft.addColorStop(0.4, 'rgba(255, 255, 255, 0.02)');
    bevelTopLeft.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bevelTopLeft;
    ctx.fillRect(crystalX, crystalY, crystalW, crystalH);

    // L1: Subtle 45-deg beveled specular line
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 220, 168, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(crystalX + 24, crystalY + 24);
    ctx.lineTo(crystalX + crystalW * 0.22, crystalY + 24);
    ctx.moveTo(crystalX + 24, crystalY + 24);
    ctx.lineTo(crystalX + 24, crystalY + crystalH * 0.22);
    ctx.stroke();
    ctx.restore();

    // Optional engraved message near bottom edge of crystal
    if (settings.message.trim()) {
      ctx.save();
      ctx.fillStyle = 'rgba(241, 220, 168, 0.85)';
      ctx.font = '400 24px Amiri, Tajawal, serif';
      ctx.textAlign = 'center';
      ctx.fillText(settings.message.trim().slice(0, 60), W * 0.5, crystalY + crystalH - 28);
      ctx.restore();
    }

    ctx.restore(); // end crystal clip

    // Crisp outer gold hairline around crystal
    ctx.save();
    ctx.strokeStyle = 'rgba(200, 169, 106, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke(shapePath);
    ctx.restore();

    // Bottom proof signature strip
    ctx.save();
    ctx.fillStyle = 'rgba(200, 169, 106, 0.58)';
    ctx.font = '500 18px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KA CRYSTAL · Kacrystal.com · إثبات معاينة', W * 0.5, H - 36);
    ctx.restore();
  }, [photoBitmap, settings]);

  useEffect(() => {
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(drawCanvas);
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [drawCanvas]);

  const handleFile = async (file: File | null) => {
    setPhotoError(null);
    setDownloadNote(null);
    if (!file) return;

    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setPhotoError('هذا الملف ليس صورة مدعومة. جرّب JPG أو PNG أو WebP.');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setPhotoError('الصورة كبيرة جدًا (الحد 15 ميجابايت).');
      return;
    }

    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('read-error'));
        img.src = url;
      });
      URL.revokeObjectURL(url);

      if (img.naturalWidth < 800 || img.naturalHeight < 800) {
        setPhotoError('الصورة صغيرة جدًا — نحتاج 800×800 بكسل على الأقل.');
        return;
      }

      if ('createImageBitmap' in window) {
        const bitmap = await createImageBitmap(img, {
          resizeWidth: Math.min(1600, img.naturalWidth),
        });
        setPhotoBitmap(bitmap);
      } else {
        setPhotoBitmap(img);
      }

      setPhotoFileName(file.name);
      setSettings((s) => ({ ...s, offsetX: 0, offsetY: 0, zoom: 1 }));
      setLiveStatus(`تم تحميل الصورة ${file.name} في المعاينة المحلية.`);
    } catch {
      setPhotoError('لم نتمكن من قراءة الصورة. جرّب صورة أخرى.');
    }
  };

  const updateOffset = (dx: number, dy: number) => {
    setSettings((prev) => ({
      ...prev,
      offsetX: clampOffset(prev.offsetX + dx, prev.zoom, 800),
      offsetY: clampOffset(prev.offsetY + dy, prev.zoom, 800),
    }));
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    if (!photoBitmap) return;
    const step = e.shiftKey ? 24 : 8;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      updateOffset(-step, 0);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      updateOffset(step, 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      updateOffset(0, -step);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      updateOffset(0, step);
    } else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      setSettings((s) => ({ ...s, zoom: Math.min(2.4, Number((s.zoom + 0.1).toFixed(2))) }));
    } else if (e.key === '-') {
      e.preventDefault();
      setSettings((s) => ({ ...s, zoom: Math.max(0.6, Number((s.zoom - 0.1).toFixed(2))) }));
    } else if (e.key === '0') {
      e.preventDefault();
      setSettings((s) => ({ ...s, zoom: 1, offsetX: 0, offsetY: 0 }));
    }
  };

  const handleDownloadProof = () => {
    const canvas = canvasRef.current;
    if (!canvas || !photoBitmap) return;
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
      now.getHours()
    )}${pad(now.getMinutes())}`;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `KA-CRYSTAL-proof-${stamp}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDownloadNote('تم تنزيل المعاينة. أرفقها في البريد لنطابقها مع طلبك.');
    }, 'image/png');
  };

  const orderDraft = useMemo(
    () =>
      buildStudioOrderMailto({
        name: customerName,
        phone: customerPhone,
        occasion: settings.occasion,
        shape: settings.shape,
        productName: selectedProduct?.name_ar,
        productSize: selectedProduct?.size,
        depth: settings.depth,
        zoom: settings.zoom,
        kelvin: settings.kelvin,
        message: settings.message,
      }),
    [customerName, customerPhone, settings, selectedProduct]
  );

  const handleCopyDetails = async () => {
    try {
      await navigator.clipboard.writeText(orderDraft.bodyText);
      setCopyFeedback('تم النسخ.');
    } catch {
      setCopyFeedback('لم نتمكن من النسخ — حدّد النص يدويًا.');
    }
  };

  const hasPhoto = Boolean(photoBitmap);

  return (
    <div data-page="studio" className="pt-20">
      {/* 1. Studio Header */}
      <section className="relative py-14 border-b border-[rgba(200,169,106,0.16)] overflow-hidden bg-[#050506]">
        <img
          src={resolveSceneAsset('assets/scenes/S11_ARPreview.png')}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#050506]/80 via-[#050506]/90 to-[#050506]"
        />
        <div className="ka-container relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3">
            <span className="eyebrow">PERSONALIZATION STUDIO</span>
            <h1
              className="font-ar-display text-[#F7F2E8] m-0 leading-[1.12]"
              style={{ fontSize: 'clamp(34px, 4.4vw, 60px)' }}
            >
              صورك… شكلك… وحكايتك.
            </h1>
            <p className="text-sm md:text-base text-[#E8EDF2]/75 m-0">
              ارفع صورة، اختر الشكل، اضبط القص والعمق، وشاهد النتيجة قبل الطلب.
            </p>
          </div>
          <div className="font-en-label text-xs tracking-[0.22em] text-[#C8A96A] flex flex-wrap items-center gap-3 md:gap-4">
            <span className="whitespace-nowrap">01 UPLOAD</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">02 CUSTOMIZE</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap">03 PREVIEW</span>
          </div>
        </div>
      </section>

      {/* Selected Product or Handoff banner */}
      {(selectedProduct || isHandoff) && (
        <div className="bg-[#0b0b0d] border-b border-[rgba(200,169,106,0.18)]">
          <div className="ka-container py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#E8EDF2]/80">
            {selectedProduct ? (
              <span>
                القطعة المختارة: <strong className="text-[#F1DCA8]">{selectedProduct.name_ar}</strong>{' '}
                (<span className="font-en-label">{selectedProduct.size}</span>)
              </span>
            ) : (
              <span>مرحبًا بك في الاستوديو — اختر صورتك من جهازك لبدء المعاينة الفورية.</span>
            )}
            <span className="text-[#C8A96A]">صورتك لا تترك جهازك</span>
          </div>
        </div>
      )}

      {/* 2. Main Interactive Configurator */}
      <section className="ka-container py-10 lg:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Live Crystal Viewport (3D Interactive WebGL + 2D Proof Canvas) */}
        <div className="lg:col-span-7 lg:sticky lg:top-24 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2" role="group" aria-label="نمط المعاينة">
              <button
                type="button"
                aria-pressed={renderMode === '3d'}
                onClick={() => setRenderMode('3d')}
                className={`chip ${renderMode === '3d' ? 'is-active' : ''}`}
              >
                معاينة ثلاثية الأبعاد 3D
              </button>
              <button
                type="button"
                aria-pressed={renderMode === '2d'}
                onClick={() => setRenderMode('2d')}
                className={`chip ${renderMode === '2d' ? 'is-active' : ''}`}
              >
                إثبات الطباعة 2D
              </button>
            </div>
            <span className="text-xs text-[#E8EDF2]/65">
              {renderMode === '3d' ? 'نقش نقطي ثلاثي الأبعاد حي' : 'إثبات الإرسال الدقيق (1200×1200 PNG)'}
            </span>
          </div>

          {renderMode === '3d' && (
            <CrystalViewport3D
              modelId={studioShapeToModelId(settings.shape)}
              withLedBase={settings.lightOn}
              lightOn={settings.lightOn}
              kelvin={settings.kelvin}
              intensity={settings.intensity}
              depth={settings.depth}
              brightness={settings.brightness}
              contrast={settings.contrast}
              zoom={settings.zoom}
              offsetX={settings.offsetX}
              offsetY={settings.offsetY}
              photoSource={photoBitmap}
              showCalibrationLattice={false}
              testId="studio-3d-viewport"
            />
          )}

          <div
            className={`relative border border-[rgba(200,169,106,0.22)] rounded-[4px] overflow-hidden bg-[#050506] ${
              renderMode === '3d' ? 'hidden' : 'block'
            }`}
          >
            <canvas
              ref={canvasRef}
              width={1200}
              height={1200}
              tabIndex={0}
              data-testid="studio-canvas"
              aria-label={`معاينة الكريستال — الشكل: ${SHAPE_LABELS[settings.shape]}، العمق: ${settings.depth}%، الإضاءة: ${settings.kelvin} كلفن`}
              onKeyDown={handleCanvasKeyDown}
              onPointerDown={(e) => {
                if (!hasPhoto) return;
                setIsDraggingCanvas(true);
                dragStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  ox: settings.offsetX,
                  oy: settings.offsetY,
                };
                (e.target as HTMLElement).setPointerCapture(e.pointerId);
              }}
              onPointerMove={(e) => {
                if (!isDraggingCanvas || !dragStartRef.current) return;
                const rect = (e.target as HTMLElement).getBoundingClientRect();
                const scale = 1200 / rect.width;
                const dx = (e.clientX - dragStartRef.current.x) * scale;
                const dy = (e.clientY - dragStartRef.current.y) * scale;
                setSettings((prev) => ({
                  ...prev,
                  offsetX: clampOffset(dragStartRef.current!.ox + dx, prev.zoom, 800),
                  offsetY: clampOffset(dragStartRef.current!.oy + dy, prev.zoom, 800),
                }));
              }}
              onPointerUp={() => {
                setIsDraggingCanvas(false);
                dragStartRef.current = null;
              }}
              onWheel={(e) => {
                if (!hasPhoto) return;
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.08 : -0.08;
                setSettings((prev) => ({
                  ...prev,
                  zoom: Math.max(0.6, Math.min(2.4, Number((prev.zoom + delta).toFixed(2)))),
                }));
              }}
              onDoubleClick={() => {
                if (!hasPhoto) return;
                setSettings((s) => ({ ...s, zoom: 1, offsetX: 0, offsetY: 0 }));
              }}
              className={`w-full aspect-square block ${
                hasPhoto ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
              }`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#E8EDF2]/60">
            <span>
              {hasPhoto
                ? `الصورة: ${photoFileName} — اسحب للتحريك أو استخدم الأسهم`
                : 'المعالجة محلية بالكامل داخل متصفحك.'}
            </span>
            <button
              type="button"
              onClick={() => setSettings(DEFAULT_SETTINGS)}
              className="inline-flex items-center gap-1.5 text-[#C8A96A] hover:text-[#F1DCA8] cursor-pointer bg-transparent border-none p-1"
            >
              <RotateCcwIcon className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          </div>
          <div className="sr-only" aria-live="polite">
            {liveStatus}
          </div>
        </div>

        {/* 6-Step Controls Panel */}
        <div className="lg:col-span-5 space-y-6">
          {/* Step 1: Upload */}
          <div className="panel space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base text-[#F7F2E8] font-medium m-0">
                <span className="font-en-label text-xs text-[#C8A96A] ml-2">01</span>
                ارفع صورتك
              </h2>
              <span className="text-[11px] text-[#E8EDF2]/65">JPG · PNG · WebP</span>
            </div>

            <label
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingDropzone(true);
              }}
              onDragLeave={() => setIsDraggingDropzone(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingDropzone(false);
                handleFile(e.dataTransfer.files?.[0] ?? null);
              }}
              aria-describedby="upload-rules"
              className={`block cursor-pointer p-6 border border-dashed rounded-[4px] text-center transition-colors ${
                isDraggingDropzone
                  ? 'border-[#F1DCA8] bg-[#17171b]'
                  : 'border-[rgba(200,169,106,0.35)] hover:border-[#C8A96A]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                data-testid="studio-file-input"
                className="sr-only"
                onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
              />
              <UploadIcon className="w-5 h-5 text-[#C8A96A] mx-auto mb-2" strokeWidth={1.5} />
              <p className="text-sm text-[#F7F2E8] m-0">
                اسحب صورتك هنا — أو اضغط للاختيار
              </p>
              <p id="upload-rules" className="text-[11px] text-[#E8EDF2]/65 mt-1 mb-0">
                JPG · PNG · WebP — حتى 15 ميجابايت · الحد الأدنى 800×800 بكسل
              </p>
            </label>

            {photoError && (
              <p role="alert" className="text-xs text-[#f2a8b1] bg-[#7a1f2b]/25 border border-[#7a1f2b]/60 p-3 rounded-[2px] m-0">
                {photoError}
              </p>
            )}
          </div>

          {/* Step 2: Shape */}
          <div className="panel space-y-4">
            <h2 className="text-base text-[#F7F2E8] font-medium m-0">
              <span className="font-en-label text-xs text-[#C8A96A] ml-2">02</span>
              اختر الشكل
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(SHAPE_LABELS) as CrystalShape[]).map((shapeKey) => (
                <button
                  key={shapeKey}
                  type="button"
                  aria-pressed={settings.shape === shapeKey}
                  aria-label={SHAPE_LABELS[shapeKey]}
                  onClick={() => {
                    setSettings((s) => ({ ...s, shape: shapeKey }));
                    setLiveStatus(`تم اختيار الشكل: ${SHAPE_LABELS[shapeKey]}`);
                  }}
                  className={`chip w-full ${settings.shape === shapeKey ? 'is-active' : ''}`}
                >
                  {SHAPE_LABELS[shapeKey]}
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Crop & Depth */}
          <div className="panel space-y-4">
            <h2 className="text-base text-[#F7F2E8] font-medium m-0">
              <span className="font-en-label text-xs text-[#C8A96A] ml-2">03</span>
              اضبط القص والعمق
            </h2>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="studio-zoom" className="text-[#E8EDF2]/80">
                    التكبير
                  </label>
                  <span className="num-tabular text-[#C8A96A]">{settings.zoom.toFixed(2)}×</span>
                </div>
                <input
                  id="studio-zoom"
                  type="range"
                  min={0.6}
                  max={2.4}
                  step={0.05}
                  value={settings.zoom}
                  aria-valuetext={`التكبير ${settings.zoom.toFixed(2)}`}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, zoom: Number(e.target.value) }))
                  }
                  className="w-full accent-[#C8A96A]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="studio-depth" className="text-[#E8EDF2]/80">
                    العمق
                  </label>
                  <span className="num-tabular text-[#C8A96A]">{settings.depth}%</span>
                </div>
                <input
                  id="studio-depth"
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  value={settings.depth}
                  aria-valuetext={`العمق: ${settings.depth} بالمئة`}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, depth: Number(e.target.value) }))
                  }
                  className="w-full accent-[#C8A96A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label htmlFor="studio-bright" className="block text-[11px] text-[#E8EDF2]/65 mb-1">
                    السطوع ({settings.brightness})
                  </label>
                  <input
                    id="studio-bright"
                    type="range"
                    min={-20}
                    max={20}
                    step={1}
                    value={settings.brightness}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, brightness: Number(e.target.value) }))
                    }
                    className="w-full accent-[#C8A96A]"
                  />
                </div>
                <div>
                  <label htmlFor="studio-contrast" className="block text-[11px] text-[#E8EDF2]/65 mb-1">
                    التباين ({settings.contrast})
                  </label>
                  <input
                    id="studio-contrast"
                    type="range"
                    min={-20}
                    max={20}
                    step={1}
                    value={settings.contrast}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, contrast: Number(e.target.value) }))
                    }
                    className="w-full accent-[#C8A96A]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Step 4: Light */}
          <div className="panel space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base text-[#F7F2E8] font-medium m-0">
                <span className="font-en-label text-xs text-[#C8A96A] ml-2">04</span>
                اختر الضوء
              </h2>
              <label className="inline-flex items-center gap-2 text-xs text-[#E8EDF2]/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.lightOn}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, lightOn: e.target.checked }))
                  }
                  className="accent-[#C8A96A]"
                />
                <span>قاعدة الإضاءة</span>
              </label>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="studio-kelvin" className="text-[#E8EDF2]/80">
                    حرارة الضوء (دافئ ← بارد)
                  </label>
                  <span className="num-tabular text-[#C8A96A]">{settings.kelvin}K</span>
                </div>
                <input
                  id="studio-kelvin"
                  type="range"
                  min={2700}
                  max={6500}
                  step={100}
                  disabled={!settings.lightOn}
                  value={settings.kelvin}
                  aria-valuetext={`${settings.kelvin} كلفن`}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, kelvin: Number(e.target.value) }))
                  }
                  className="w-full accent-[#C8A96A]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="studio-intensity" className="text-[#E8EDF2]/80">
                    شدة التوهج
                  </label>
                  <span className="num-tabular text-[#C8A96A]">{settings.intensity}%</span>
                </div>
                <input
                  id="studio-intensity"
                  type="range"
                  min={10}
                  max={100}
                  step={5}
                  disabled={!settings.lightOn}
                  value={settings.intensity}
                  aria-valuetext={`شدة التوهج ${settings.intensity} بالمئة`}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, intensity: Number(e.target.value) }))
                  }
                  className="w-full accent-[#C8A96A]"
                />
              </div>
            </div>
          </div>

          {/* Step 5: Touch (Occasion + Message) */}
          <div className="panel space-y-4">
            <h2 className="text-base text-[#F7F2E8] font-medium m-0">
              <span className="font-en-label text-xs text-[#C8A96A] ml-2">05</span>
              أضف لمستك
            </h2>

            <div className="space-y-3">
              <div>
                <label htmlFor="studio-occasion" className="block text-xs text-[#E8EDF2]/70 mb-1">
                  المناسبة
                </label>
                <select
                  id="studio-occasion"
                  value={settings.occasion}
                  onChange={(e) => setSettings((s) => ({ ...s, occasion: e.target.value }))}
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                >
                  {PACKAGES.occasions.map((occ) => (
                    <option key={occ.id} value={occ.ar}>
                      {occ.ar}
                    </option>
                  ))}
                  <option value="هدية عائلية">هدية عائلية</option>
                  <option value="تذكار شخصي">تذكار شخصي</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label htmlFor="studio-msg" className="text-[#E8EDF2]/70">
                    رسالة قصيرة (اختياري)
                  </label>
                  <span className="num-tabular text-[#E8EDF2]/65">
                    {settings.message.length}/60
                  </span>
                </div>
                <input
                  id="studio-msg"
                  type="text"
                  maxLength={60}
                  value={settings.message}
                  onChange={(e) => setSettings((s) => ({ ...s, message: e.target.value }))}
                  placeholder="مثال: ذكرى لا تُنسى — 2026"
                  className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="studio-name" className="block text-xs text-[#E8EDF2]/70 mb-1">
                    الاسم (للمسودة)
                  </label>
                  <input
                    id="studio-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2"
                  />
                </div>
                <div>
                  <label htmlFor="studio-phone" className="block text-xs text-[#E8EDF2]/70 mb-1">
                    الجوال (اختياري)
                  </label>
                  <input
                    id="studio-phone"
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full bg-[#111114] text-[#F7F2E8] text-sm border border-[rgba(200,169,106,0.22)] rounded-[2px] px-3 py-2"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Step 6: Order Actions (real download + real mailto draft, enabled only with photo) */}
          <div className="panel space-y-4">
            <h2 className="text-base text-[#F7F2E8] font-medium m-0">
              <span className="font-en-label text-xs text-[#C8A96A] ml-2">06</span>
              أرسل طلبك
            </h2>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                disabled={!hasPhoto}
                onClick={handleDownloadProof}
                className="btn btn--ghost flex-1"
              >
                <DownloadIcon className="w-4 h-4" />
                <span>تنزيل المعاينة</span>
              </button>

              <a
                href={hasPhoto ? orderDraft.href : undefined}
                aria-disabled={!hasPhoto}
                onClick={(e) => {
                  if (!hasPhoto) {
                    e.preventDefault();
                    return;
                  }
                  setOrderDraftOpen(true);
                }}
                className={`btn btn--primary flex-1 ${
                  !hasPhoto ? 'opacity-40 pointer-events-none' : ''
                }`}
              >
                <MailIcon className="w-4 h-4" />
                <span>أرسل الطلب بالبريد</span>
              </a>
            </div>

            {!hasPhoto && (
              <p className="text-xs text-[#E8EDF2]/65 m-0">
                يُفعَّل التنزيل وإعداد الطلب بعد رفع صورتك.
              </p>
            )}

            {downloadNote && (
              <p className="text-xs text-[#F1DCA8] bg-[#0e3b2e]/30 border border-[#0e3b2e] p-3 rounded-[2px] m-0">
                {downloadNote}
              </p>
            )}

            {orderDraftOpen && hasPhoto && (
              <div className="border border-[rgba(200,169,106,0.3)] bg-[#0b0b0d] p-4 rounded-[2px] space-y-3">
                <p className="text-sm text-[#F1DCA8] m-0">
                  جهّزنا رسالتك — أكمل الإرسال من تطبيق البريد.
                </p>
                <p className="text-xs text-[#E8EDF2]/65 m-0">
                  البريد المستلم:{' '}
                  <span className="font-en-label text-[#F7F2E8]">admin@kacrystal.com</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handleCopyDetails} className="btn btn--ghost btn--sm">
                    <CopyIcon className="w-3.5 h-3.5" />
                    <span>نسخ التفاصيل</span>
                  </button>
                  <a href={orderDraft.href} className="btn btn--text text-xs">
                    فتح البريد مجددًا
                  </a>
                </div>
                {copyFeedback && (
                  <p className="text-xs text-[#C8A96A] m-0">{copyFeedback}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 3. Privacy & 4. What Happens Next */}
      <section className="border-t border-[rgba(200,169,106,0.16)] bg-[#0b0b0d] py-16">
        <div className="ka-container space-y-12">
          <div className="max-w-2xl space-y-2">
            <span className="eyebrow">PRIVACY FIRST</span>
            <p className="text-lg text-[#F7F2E8] m-0">
              صورتك لا تترك جهازك. كل المعالجة تحدث في متصفحك.
            </p>
          </div>

          <div className="space-y-6">
            <h2 className="font-ar-display text-2xl md:text-3xl text-[#F7F2E8] m-0">
              ماذا يحدث بعد ذلك؟
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 border-t border-[rgba(200,169,106,0.2)] pt-6">
              <div className="space-y-1.5">
                <span className="font-en-label text-xs text-[#C8A96A]">01</span>
                <p className="text-sm text-[#E8EDF2]/80 m-0">
                  نراجع صورتك ونقترح أفضل قص.
                </p>
              </div>
              <div className="space-y-1.5">
                <span className="font-en-label text-xs text-[#C8A96A]">02</span>
                <p className="text-sm text-[#E8EDF2]/80 m-0">نرسل لك معاينة رقمية.</p>
              </div>
              <div className="space-y-1.5">
                <span className="font-en-label text-xs text-[#C8A96A]">03</span>
                <p className="text-sm text-[#E8EDF2]/80 m-0">لا يبدأ النقش قبل موافقتك.</p>
              </div>
              <div className="space-y-1.5">
                <span className="font-en-label text-xs text-[#C8A96A]">04</span>
                <p className="text-sm text-[#E8EDF2]/80 m-0">نصنع، نفحص، ونسلّم.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
