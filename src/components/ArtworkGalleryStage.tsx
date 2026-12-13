import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Layers,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { UI_TRANSLATIONS } from '../i18n/translations';
import { ArchitecturalImage } from './ArchitecturalImage';

interface ArtworkGalleryStageProps {
  title: string;
  floor: string;
  year: string;
  photos: string[];
  orientation?: 'vertical' | 'horizontal';
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  is3DOpen: boolean;
  onOpen3D: (index?: number) => void;
  onClose3D: () => void;
}

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ArtworkGalleryStage({
  title,
  floor,
  year,
  photos,
  orientation = 'horizontal',
  activeIndex,
  onChangeIndex,
  is3DOpen,
  onOpen3D,
  onClose3D,
}: ArtworkGalleryStageProps) {
  const { language } = useLanguage();
  const gt = UI_TRANSLATIONS[language].projectDetail.gallery;
  const shouldReduceMotion = useReducedMotion();

  const safePhotos = useMemo(
    () => photos.map((p) => p.trim()).filter(Boolean),
    [photos],
  );
  const count = safePhotos.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;
  const currentSrc = safePhotos[safeIndex] ?? '';

  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [portraitBySrc, setPortraitBySrc] = useState<Record<string, boolean>>({});
  const touchStartXRef = useRef<number | null>(null);

  const handleImageLoad = useCallback(
    (src: string, e: React.SyntheticEvent<HTMLImageElement>) => {
      const img = e.currentTarget;
      if (!img.naturalWidth || !img.naturalHeight) return;
      const isPortrait = img.naturalHeight > img.naturalWidth * 1.05;
      setPortraitBySrc((prev) =>
        prev[src] === isPortrait ? prev : { ...prev, [src]: isPortrait },
      );
    },
    [],
  );

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setSlideDirection(-1);
    onChangeIndex((safeIndex - 1 + count) % count);
  }, [count, onChangeIndex, safeIndex]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setSlideDirection(1);
    onChangeIndex((safeIndex + 1) % count);
  }, [count, onChangeIndex, safeIndex]);

  const selectIndex = useCallback(
    (nextIdx: number) => {
      if (count === 0) return;
      const normalized = ((nextIdx % count) + count) % count;
      setSlideDirection(normalized >= safeIndex ? 1 : -1);
      onChangeIndex(normalized);
    },
    [count, onChangeIndex, safeIndex],
  );

  const handleTouchStart = (e: ReactTouchEvent<HTMLDivElement>) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: ReactTouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current === null || count <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) > 42) {
      if (delta > 0) goPrev();
      else goNext();
    }
  };

  if (count === 0) {
    return null;
  }

  const formatNum = (n: number) => String(n + 1).padStart(2, '0');

  const isVerticalPrimary = orientation === 'vertical';
  const currentNaturalIsPortrait = portraitBySrc[currentSrc];
  const currentFitsFrame =
    currentNaturalIsPortrait === undefined
      ? true
      : isVerticalPrimary === currentNaturalIsPortrait;

  return (
    <>
      <div className="mt-10">
        {/* Main Inline Slide Viewport (adapts responsively to vertical vs horizontal orientation) */}
        <div
          className={
            isVerticalPrimary
              ? 'relative w-full overflow-hidden bg-[#F4F4F4] py-4 sm:py-6 px-3 sm:px-6 group select-none'
              : 'relative aspect-[16/10] max-h-[78vh] w-full overflow-hidden bg-[#F2F2F2] group select-none'
          }
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className={
              isVerticalPrimary
                ? 'relative aspect-[3/4] w-full max-w-[360px] sm:max-w-[440px] md:max-w-[490px] lg:max-w-[520px] max-h-[76vh] mx-auto overflow-hidden bg-[#EAEAEA]'
                : 'relative w-full h-full overflow-hidden'
            }
          >
            <AnimatePresence initial={false} mode="wait" custom={slideDirection}>
              <motion.div
                key={`${currentSrc}-${safeIndex}`}
                custom={slideDirection}
                initial={
                  shouldReduceMotion
                    ? { opacity: 1 }
                    : { opacity: 0.35, x: slideDirection * 24 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0.25, x: -slideDirection * 24 }
                }
                transition={{
                  duration: shouldReduceMotion ? 0.01 : 0.32,
                  ease: EASE_OUT_EXPO,
                }}
                className="w-full h-full"
              >
                <ArchitecturalImage
                  src={currentSrc}
                  alt={`${title} (${year}) — ${safeIndex + 1}/${count}`}
                  fallbackTitle={title}
                  onLoad={(e) => handleImageLoad(currentSrc, e)}
                  className={`w-full h-full ${
                    currentFitsFrame ? 'object-cover' : 'object-contain'
                  }`}
                />
              </motion.div>
            </AnimatePresence>

            {/* Subtle Gradient Vignette along Bottom for Clean Legibility of Center Prompt */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/35 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            />
          </div>

          {/* Left Lateral Click Zone (Previous Photograph) */}
          {count > 1 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label={gt.prevPhoto}
              className="absolute inset-y-0 left-0 w-[18%] sm:w-[15%] z-10 flex items-center justify-start pl-3 sm:pl-5 cursor-pointer group/prev focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
            >
              <span className="w-11 h-11 flex items-center justify-center bg-white/90 text-black border border-black/20 transition-all duration-200 group-hover/prev:bg-black group-hover/prev:text-white group-hover/prev:border-black shadow-sm">
                <ChevronLeft className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </button>
          )}

          {/* Center Click Zone (Opens 3D Gallery Carousel) */}
          <button
            type="button"
            onClick={() => onOpen3D(safeIndex)}
            aria-label={gt.clickCenterHint}
            className={`absolute inset-y-0 ${
              count > 1 ? 'left-[18%] right-[18%] sm:left-[15%] sm:right-[15%]' : 'inset-x-0'
            } z-10 flex items-end justify-center pb-5 sm:pb-7 cursor-pointer group/center focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white`}
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-2 bg-white/92 text-black border border-black/20 font-mono text-[10px] tracking-[0.14em] uppercase transition-all duration-200 opacity-90 sm:opacity-0 sm:translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible/center:opacity-100 group-focus-visible/center:translate-y-0 group-hover/center:bg-black group-hover/center:text-white group-hover/center:border-black shadow-sm">
              <Layers className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>{gt.clickCenterHint}</span>
            </span>
          </button>

          {/* Right Lateral Click Zone (Next Photograph) */}
          {count > 1 && (
            <button
              type="button"
              onClick={goNext}
              aria-label={gt.nextPhoto}
              className="absolute inset-y-0 right-0 w-[18%] sm:w-[15%] z-10 flex items-center justify-end pr-3 sm:pr-5 cursor-pointer group/next focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-black"
            >
              <span className="w-11 h-11 flex items-center justify-center bg-white/90 text-black border border-black/20 transition-all duration-200 group-hover/next:bg-black group-hover/next:text-white group-hover/next:border-black shadow-sm">
                <ChevronRight className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
              </span>
            </button>
          )}
        </div>

        {/* Architectural Control & Filmstrip Bar Under Slide */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 font-mono text-[11px] tracking-[0.12em] uppercase text-[#595959] tabular-nums">
            <span className="text-black">
              {formatNum(safeIndex)} / {String(count).padStart(2, '0')}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {gt.plateLabel} {formatNum(safeIndex)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onOpen3D(safeIndex)}
            className="inline-flex items-center gap-2 border border-black/25 hover:border-black px-3.5 py-2 font-mono text-[10px] tracking-[0.14em] uppercase text-black hover:bg-black hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>{gt.open3d}</span>
          </button>
        </div>

        {/* Multi-Photo Strip (when artwork has >1 photograph) */}
        {count > 1 && (
          <div className="mt-4 flex items-center gap-2.5 overflow-x-auto pb-1">
            {safePhotos.map((src, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => selectIndex(idx)}
                  aria-label={`${gt.plateLabel} ${idx + 1}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative shrink-0 w-20 h-14 overflow-hidden bg-[#F2F2F2] transition-all duration-200 cursor-pointer border ${
                    isActive
                      ? 'border-black opacity-100'
                      : 'border-black/15 opacity-55 hover:opacity-90 hover:border-black/40'
                  }`}
                >
                  <ArchitecturalImage
                    src={src}
                    alt={`${title} — ${idx + 1}`}
                    fallbackTitle={`${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 3D Gallery Carousel + Detailed Inspection Overlay */}
      {is3DOpen && (
        <Artwork3DGalleryModal
          title={title}
          floor={floor}
          year={year}
          photos={safePhotos}
          orientation={orientation}
          portraitBySrc={portraitBySrc}
          onImageLoad={handleImageLoad}
          activeIndex={safeIndex}
          onChangeIndex={onChangeIndex}
          onClose={onClose3D}
        />
      )}
    </>
  );
}

interface Artwork3DGalleryModalProps {
  title: string;
  floor: string;
  year: string;
  photos: string[];
  orientation: 'vertical' | 'horizontal';
  portraitBySrc: Record<string, boolean>;
  onImageLoad: (src: string, e: React.SyntheticEvent<HTMLImageElement>) => void;
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onClose: () => void;
}

function Artwork3DGalleryModal({
  title,
  floor,
  year,
  photos,
  orientation,
  portraitBySrc,
  onImageLoad,
  activeIndex,
  onChangeIndex,
  onClose,
}: Artwork3DGalleryModalProps) {
  const { language } = useLanguage();
  const gt = UI_TRANSLATIONS[language].projectDetail.gallery;
  const shouldReduceMotion = useReducedMotion();

  const [viewMode, setViewMode] = useState<'carousel' | 'detail'>('carousel');
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight * 0.72 : 680,
  });
  const stageWidth = stageSize.width;
  const stageHeight = stageSize.height;
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null,
  );
  const didDragRef = useRef(false);
  const lastWheelAtRef = useRef(0);

  const count = photos.length;
  const safeIndex = count > 0 ? ((activeIndex % count) + count) % count : 0;

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onChangeIndex((safeIndex - 1 + count) % count);
  }, [count, onChangeIndex, safeIndex]);

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onChangeIndex((safeIndex + 1) % count);
  }, [count, onChangeIndex, safeIndex]);

  const enterDetailMode = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setViewMode('detail');
  }, []);

  const exitDetailMode = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setViewMode('carousel');
  }, []);

  // Body scroll lock
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // Measure 3D stage width & height for responsive perspective spacing
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () =>
      setStageSize({
        width: el.clientWidth || window.innerWidth,
        height: el.clientHeight || window.innerHeight * 0.72,
      });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (viewMode === 'detail') {
          exitDetailMode();
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exitDetailMode, goNext, goPrev, onClose, viewMode]);

  // 3D carousel wheel scrubbing
  const handleCarouselWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (viewMode !== 'carousel' || count <= 1) return;
    const now = Date.now();
    if (now - lastWheelAtRef.current < 260) return;
    const primaryDelta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(primaryDelta) > 22) {
      lastWheelAtRef.current = now;
      if (primaryDelta > 0) goNext();
      else goPrev();
    }
  };

  // Carousel drag / swipe tracking
  const handleCarouselPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (viewMode !== 'carousel') return;
    didDragRef.current = false;
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: 0, panY: 0 };
  };

  const handleCarouselPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (viewMode !== 'carousel') return;

    // Subtle 3D tilt following cursor over stage
    if (!shouldReduceMotion && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      setTilt({ rx: -ny * 3.2, ry: nx * 4.2 });
    }

    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    if (Math.abs(dx) > 48 && count > 1) {
      didDragRef.current = true;
      if (dx > 0) goPrev();
      else goNext();
      dragStartRef.current = null;
    }
  };

  const handleCarouselPointerUp = () => {
    dragStartRef.current = null;
  };

  // Detail zoom drag panning
  const handleDetailPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (viewMode !== 'detail') return;
    didDragRef.current = false;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleDetailPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (viewMode !== 'detail' || !dragStartRef.current || zoom <= 1) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didDragRef.current = true;
    }
    const maxPanX = stageWidth * 0.38 * (zoom - 1);
    const maxPanY = 260 * (zoom - 1);
    setPan({
      x: Math.max(-maxPanX, Math.min(maxPanX, dragStartRef.current.panX + dx)),
      y: Math.max(-maxPanY, Math.min(maxPanY, dragStartRef.current.panY + dy)),
    });
  };

  const handleDetailPointerUp = () => {
    dragStartRef.current = null;
  };

  const toggleDetailZoom = () => {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    if (zoom > 1) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
    } else {
      setZoom(1.85);
    }
  };

  const adjustZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(3, Number((prev + delta).toFixed(2))));
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  // Responsive card dimensions and spacing for the 3D spatial corridor
  const isMobile = stageWidth < 640;
  const isVerticalModal = orientation === 'vertical';
  const maxCardHeight = Math.max(220, Math.round(stageHeight * 0.7));
  const centerCardWidth = isVerticalModal
    ? isMobile
      ? Math.min(stageWidth - 84, Math.round(maxCardHeight * 0.75), 300)
      : Math.min(stageWidth * 0.34, Math.round(maxCardHeight * 0.75), 420)
    : isMobile
      ? Math.min(stageWidth - 56, 330)
      : Math.min(stageWidth * 0.52, Math.round(maxCardHeight / 0.64), 680);
  const centerCardHeight = isVerticalModal
    ? Math.min(maxCardHeight, Math.round(centerCardWidth / 0.75))
    : Math.min(maxCardHeight, Math.round(centerCardWidth * 0.64));
  const lateralStep = isVerticalModal
    ? isMobile
      ? centerCardWidth * 0.86
      : centerCardWidth * 0.94
    : isMobile
      ? centerCardWidth * 0.72
      : centerCardWidth * 0.68;

  const getSignedOffset = (index: number) => {
    let offset = index - safeIndex;
    if (count >= 3) {
      if (offset > count / 2) offset -= count;
      if (offset < -count / 2) offset += count;
    } else if (count === 2) {
      offset = index === safeIndex ? 0 : safeIndex === 0 ? 1 : -1;
    }
    return offset;
  };

  const formatNum = (n: number) => String(n + 1).padStart(2, '0');

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — ${gt.open3d}`}
      className="fixed inset-0 z-50 bg-[#080808] text-white flex flex-col justify-between overflow-hidden select-none"
    >
      {/* Subtle Gallery Studio Lighting & Floor Gradient */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_42%,rgba(255,255,255,0.08)_0%,rgba(8,8,8,0.92)_64%,#050505_100%)]"
      />

      {/* Top Architectural Header Bar */}
      <header className="relative z-20 flex items-center justify-between gap-4 px-5 sm:px-8 lg:px-10 py-4 sm:py-5 border-b border-white/12">
        <div className="min-w-0 flex items-center gap-3 sm:gap-4">
          <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-white/60 tabular-nums shrink-0">
            {floor}
          </span>
          <span className="text-white/25" aria-hidden="true">
            /
          </span>
          <h2 className="text-[14px] sm:text-[16px] font-normal tracking-[-0.015em] text-white truncate">
            {title}
          </h2>
          <span className="hidden md:inline font-mono text-[10px] tracking-[0.12em] uppercase text-white/50 tabular-nums shrink-0">
            {year}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {viewMode === 'detail' && (
            <button
              type="button"
              onClick={exitDetailMode}
              className="inline-flex items-center gap-2 border border-white/25 hover:border-white px-3.5 py-2 font-mono text-[10px] tracking-[0.14em] uppercase text-white hover:bg-white hover:text-black transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>{gt.backTo3d}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label={gt.closeGallery}
            className="inline-flex items-center gap-2 border border-white/25 hover:border-white px-3.5 py-2 min-h-[40px] font-mono text-[10px] tracking-[0.14em] uppercase text-white hover:bg-white hover:text-black transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="hidden sm:inline">{gt.closeGallery}</span>
            <X className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Viewport: Either 3D Gallery Carousel OR Detailed Photo Inspection */}
      <div
        ref={stageRef}
        onWheel={handleCarouselWheel}
        onPointerDown={handleCarouselPointerDown}
        onPointerMove={handleCarouselPointerMove}
        onPointerUp={handleCarouselPointerUp}
        onPointerLeave={() => {
          handleCarouselPointerUp();
          setTilt({ rx: 0, ry: 0 });
        }}
        className="relative z-10 flex-1 flex items-center justify-center overflow-hidden"
      >
        {viewMode === 'carousel' ? (
          <>
            {/* 3D Perspective Stage */}
            <div
              style={{
                perspective: '1500px',
                perspectiveOrigin: '50% 48%',
              }}
              className="relative w-full h-full flex items-center justify-center"
            >
              <div
                style={{
                  transformStyle: 'preserve-3d',
                  width: centerCardWidth,
                  height: centerCardHeight,
                }}
                className="relative"
              >
                {photos.map((src, idx) => {
                  const offset = getSignedOffset(idx);
                  const absOffset = Math.abs(offset);
                  if (absOffset > 3) return null;

                  const isCenter = offset === 0;
                  const x = offset * lateralStep;
                  const z = -absOffset * (isMobile ? 170 : 230);
                  const rotateY = isCenter
                    ? shouldReduceMotion
                      ? 0
                      : tilt.ry
                    : Math.max(-50, Math.min(50, offset * -28));
                  const rotateX = isCenter && !shouldReduceMotion ? tilt.rx : 0;
                  const scale = isCenter ? 1 : Math.max(0.72, 1 - absOffset * 0.11);
                  const opacity = isCenter ? 1 : Math.max(0.24, 1 - absOffset * 0.3);

                  return (
                    <motion.div
                      key={`${src}-${idx}`}
                      initial={false}
                      animate={{
                        x,
                        z,
                        rotateY,
                        rotateX,
                        scale,
                        opacity,
                      }}
                      transition={{
                        duration: shouldReduceMotion ? 0.01 : 0.52,
                        ease: EASE_OUT_EXPO,
                      }}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        zIndex: 40 - absOffset,
                        transformStyle: 'preserve-3d',
                        transformOrigin: 'center center',
                      }}
                      className="will-change-transform"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (didDragRef.current) {
                            didDragRef.current = false;
                            return;
                          }
                          if (isCenter) {
                            enterDetailMode();
                          } else {
                            setZoom(1);
                            setPan({ x: 0, y: 0 });
                            onChangeIndex(idx);
                          }
                        }}
                        aria-label={
                          isCenter
                            ? `${title} — ${gt.carouselCenterHint}`
                            : `${gt.plateLabel} ${idx + 1}`
                        }
                        className={`relative w-full h-full overflow-hidden bg-[#141414] cursor-pointer block text-left group focus-visible:outline-2 focus-visible:outline-white transition-[border-color] duration-300 ${
                          isCenter
                            ? 'border border-white/35 shadow-[0_30px_90px_rgba(0,0,0,0.85)]'
                            : 'border border-white/15 shadow-[0_18px_50px_rgba(0,0,0,0.65)] hover:border-white/40'
                        }`}
                      >
                        <ArchitecturalImage
                          src={src}
                          alt={`${title} — ${idx + 1}/${count}`}
                          fallbackTitle={`${title} (${idx + 1})`}
                          onLoad={(e) => onImageLoad(src, e)}
                          className={`w-full h-full pointer-events-none ${
                            portraitBySrc[src] === undefined ||
                            portraitBySrc[src] === isVerticalModal
                              ? 'object-cover'
                              : 'object-contain bg-[#111111]'
                          }`}
                        />

                        {/* Architectural Frame Number & Inspect Prompt on Center Panel */}
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-4 bg-gradient-to-t from-black/80 via-black/30 to-transparent flex items-end justify-between gap-3">
                          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-white/80 tabular-nums">
                            {gt.plateLabel} {formatNum(idx)}
                          </span>

                          {isCenter && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white text-black font-mono text-[9.5px] tracking-[0.14em] uppercase">
                              <Maximize2
                                className="w-3 h-3"
                                strokeWidth={1.6}
                                aria-hidden="true"
                              />
                              <span>{gt.inspectDetail}</span>
                            </span>
                          )}
                        </div>
                      </button>

                      {/* Ground Plane Shadow */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-8 left-[8%] right-[8%] h-6 rounded-full bg-black/75 blur-xl"
                      />
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Lateral 3D Carousel Controls */}
            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label={gt.prevPhoto}
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-50 w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center bg-black/75 border border-white/25 text-white hover:bg-white hover:text-black hover:border-white transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label={gt.nextPhoto}
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-50 w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center bg-black/75 border border-white/25 text-white hover:bg-white hover:text-black hover:border-white transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </>
            )}
          </>
        ) : (
          /* Mode B: Detailed Uncropped High-Resolution Artwork Inspection */
          <motion.div
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.28, ease: EASE_OUT_EXPO }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                exitDetailMode();
              }
            }}
            className="relative w-full h-full flex items-center justify-center px-4 sm:px-14 py-6"
          >
            <div
              onPointerDown={handleDetailPointerDown}
              onPointerMove={handleDetailPointerMove}
              onPointerUp={handleDetailPointerUp}
              onPointerLeave={handleDetailPointerUp}
              onClick={toggleDetailZoom}
              className={`relative max-w-full max-h-full flex items-center justify-center overflow-hidden ${
                zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in'
              }`}
            >
              <ArchitecturalImage
                src={photos[safeIndex]}
                alt={`${title} — ${gt.plateLabel} ${safeIndex + 1}`}
                fallbackTitle={`${title} (${safeIndex + 1})`}
                draggable={false}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transition: dragStartRef.current
                    ? 'none'
                    : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="max-w-[92vw] max-h-[72vh] w-auto h-auto object-contain border border-white/15 bg-[#101010] shadow-[0_30px_100px_rgba(0,0,0,0.9)]"
              />
            </div>

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrev();
                  }}
                  aria-label={gt.prevPhoto}
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 flex items-center justify-center bg-black/80 border border-white/25 text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNext();
                  }}
                  aria-label={gt.nextPhoto}
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 flex items-center justify-center bg-black/80 border border-white/25 text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </>
            )}
          </motion.div>
        )}
      </div>

      {/* Bottom Control Dock: Mode Hint, Zoom Controls or 3D Thumbnail Scrubber */}
      <footer className="relative z-20 border-t border-white/12 px-5 sm:px-8 lg:px-10 py-3.5 sm:py-4 flex flex-col sm:flex-row items-center justify-between gap-4 bg-[#070707]/95">
        <div className="flex items-center gap-3 font-mono text-[10px] sm:text-[11px] tracking-[0.13em] uppercase text-white/70 tabular-nums">
          <span className="text-white">
            {formatNum(safeIndex)} / {String(count).padStart(2, '0')}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {viewMode === 'carousel'
              ? gt.carouselCenterHint
              : `${Math.round(zoom * 100)}%`}
          </span>
        </div>

        {viewMode === 'carousel' ? (
          <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-0.5">
            {photos.map((src, idx) => {
              const isActive = idx === safeIndex;
              return (
                <button
                  key={`modal-thumb-${src}-${idx}`}
                  type="button"
                  onClick={() => onChangeIndex(idx)}
                  aria-label={`${gt.plateLabel} ${idx + 1}`}
                  className={`shrink-0 w-14 h-10 overflow-hidden border transition-all cursor-pointer ${
                    isActive
                      ? 'border-white opacity-100 scale-105'
                      : 'border-white/20 opacity-45 hover:opacity-85'
                  }`}
                >
                  <ArchitecturalImage
                    src={src}
                    alt={`${title} — ${idx + 1}`}
                    fallbackTitle={`${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => adjustZoom(-0.45)}
              disabled={zoom <= 1}
              aria-label={gt.zoomOut}
              className="w-10 h-10 flex items-center justify-center border border-white/25 text-white hover:bg-white hover:text-black disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-white transition-colors cursor-pointer"
            >
              <Minus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              aria-label={gt.resetZoom}
              className="px-3 h-10 flex items-center gap-1.5 border border-white/25 font-mono text-[10px] tracking-[0.12em] uppercase text-white hover:bg-white hover:text-black transition-colors cursor-pointer tabular-nums"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>{Math.round(zoom * 100)}%</span>
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(0.45)}
              disabled={zoom >= 3}
              aria-label={gt.zoomIn}
              className="w-10 h-10 flex items-center justify-center border border-white/25 text-white hover:bg-white hover:text-black disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-white transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>
        )}
      </footer>
    </div>,
    document.body,
  );
}
