import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Check,
  Crop,
  FlipHorizontal2,
  Maximize2,
  Move,
  RotateCcw,
  RotateCw,
  Stamp,
  SunMedium,
  X,
} from 'lucide-react';

const CLINIC_WATERMARK_SRC = '/assets/clinic-logo-watermark.png';

export type CropAspectOption = 'free' | '4:3' | '1:1' | '3:4' | '16:9';

interface CropRect {
  x: number; // normalized 0..1 relative to displayed/transformed image width
  y: number; // normalized 0..1 relative to displayed/transformed image height
  w: number; // normalized 0..1
  h: number; // normalized 0..1
}

type DragMode =
  | 'move'
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w'
  | null;

const FULL_CROP: CropRect = {x: 0, y: 0, w: 1, h: 1};

const ASPECT_VALUES: Record<CropAspectOption, number | null> = {
  free: null,
  '4:3': 4 / 3,
  '1:1': 1,
  '3:4': 3 / 4,
  '16:9': 16 / 9,
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function PhotoCropModal({
  imageSrc,
  title = 'Edit Photograph',
  defaultAspect = 'free',
  defaultCropEnabled = false,
  defaultWatermarkEnabled = false,
  onCancel,
  onApply,
}: {
  imageSrc: string;
  title?: string;
  defaultAspect?: CropAspectOption;
  defaultCropEnabled?: boolean;
  defaultWatermarkEnabled?: boolean;
  onCancel: () => void;
  onApply: (editedDataUrl: string) => void;
}) {
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [wmImg, setWmImg] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [flipH, setFlipH] = useState(false);
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [cropEnabled, setCropEnabled] = useState<boolean>(defaultCropEnabled);
  const [aspect, setAspect] = useState<CropAspectOption>(defaultAspect);
  const [crop, setCrop] = useState<CropRect>(FULL_CROP);
  const [isDraggingCrop, setIsDraggingCrop] = useState(false);
  const [wmEnabled, setWmEnabled] = useState<boolean>(defaultWatermarkEnabled);
  const [wmPos, setWmPos] = useState<{x: number; y: number}>({x: 0.84, y: 0.8});
  const [wmSize, setWmSize] = useState<number>(24);
  const [wmOpacity, setWmOpacity] = useState<number>(85);
  const [applying, setApplying] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameBoxRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    mode: DragMode;
    startClientX: number;
    startClientY: number;
    startCrop: CropRect;
    boundsW: number;
    boundsH: number;
  } | null>(null);
  const wmDragRef = useRef<{
    startClientX: number;
    startClientY: number;
    startPos: {x: number; y: number};
    boxW: number;
    boxH: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (active) setLoadedImg(img);
    };
    img.src = imageSrc;
    return () => {
      active = false;
    };
  }, [imageSrc]);

  useEffect(() => {
    let active = true;
    const logo = new Image();
    logo.onload = () => {
      if (active) setWmImg(logo);
    };
    logo.src = CLINIC_WATERMARK_SRC;
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  const getTransformedDims = useCallback(() => {
    if (!loadedImg) return {w: 400, h: 300};
    const swapped = rotation === 90 || rotation === 270;
    return {
      w: swapped ? loadedImg.naturalHeight : loadedImg.naturalWidth,
      h: swapped ? loadedImg.naturalWidth : loadedImg.naturalHeight,
    };
  }, [loadedImg, rotation]);

  // Fit crop rectangle inside full transformed image when aspect ratio changes
  const snapCropToAspect = useCallback(
    (nextAspect: CropAspectOption, base: CropRect = FULL_CROP): CropRect => {
      const ratio = ASPECT_VALUES[nextAspect];
      if (!ratio) return base;
      const {w: imgW, h: imgH} = getTransformedDims();
      const imageRatio = imgW / Math.max(1, imgH);
      // Normalized target: (cropW * imgW) / (cropH * imgH) = ratio => cropW / cropH = ratio / imageRatio
      const normRatio = ratio / imageRatio;

      let nextW = base.w;
      let nextH = nextW / normRatio;
      if (nextH > 1) {
        nextH = 1;
        nextW = nextH * normRatio;
      }
      if (nextW > 1) {
        nextW = 1;
        nextH = nextW / normRatio;
      }
      const centerX = base.x + base.w / 2;
      const centerY = base.y + base.h / 2;
      const nextX = clamp(centerX - nextW / 2, 0, 1 - nextW);
      const nextY = clamp(centerY - nextH / 2, 0, 1 - nextH);
      return {x: nextX, y: nextY, w: nextW, h: nextH};
    },
    [getTransformedDims]
  );

  // Re-snap when orientation changes while crop is active and locked to a ratio
  useEffect(() => {
    if (!loadedImg || !cropEnabled) return;
    if (aspect === 'free') return;
    setCrop((prev) => snapCropToAspect(aspect, prev));
  }, [loadedImg, rotation, aspect, cropEnabled, snapCropToAspect]);

  // Render preview canvas whenever image/transforms change
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !loadedImg) return;
    const {w, h} = getTransformedDims();
    const maxPreview = 1000;
    const scale = Math.min(1, maxPreview / Math.max(w, h));
    const cw = Math.max(1, Math.round(w * scale));
    const ch = Math.max(1, Math.round(h * scale));
    canvas.width = cw;
    canvas.height = ch;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, cw, ch);
    ctx.save();
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
    ctx.translate(cw / 2, ch / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, 1);
    const drawW = rotation === 90 || rotation === 270 ? ch : cw;
    const drawH = rotation === 90 || rotation === 270 ? cw : ch;
    ctx.drawImage(loadedImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }, [loadedImg, rotation, flipH, brightness, contrast, getTransformedDims]);

  const handleToggleCrop = (enabled: boolean) => {
    setCropEnabled(enabled);
    if (enabled) {
      setCrop((prev) =>
        aspect === 'free' ? prev : snapCropToAspect(aspect, FULL_CROP)
      );
    }
  };

  const handleSelectAspect = (nextAspect: CropAspectOption) => {
    setAspect(nextAspect);
    if (!cropEnabled) {
      setCropEnabled(true);
      setCrop(
        nextAspect === 'free'
          ? FULL_CROP
          : snapCropToAspect(nextAspect, FULL_CROP)
      );
    } else if (nextAspect !== 'free') {
      setCrop((prev) => snapCropToAspect(nextAspect, prev));
    }
  };

  const handleFullFrame = () => {
    setAspect('free');
    setCrop(FULL_CROP);
  };

  const handleCenterCrop = () => {
    setCrop((prev) => ({
      ...prev,
      x: (1 - prev.w) / 2,
      y: (1 - prev.h) / 2,
    }));
  };

  const startDrag = (mode: DragMode, e: React.PointerEvent<HTMLElement>) => {
    if (!cropEnabled) return;
    e.preventDefault();
    e.stopPropagation();
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingCrop(true);
    dragStateRef.current = {
      mode,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCrop: {...crop},
      boundsW: rect.width,
      boundsH: rect.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !drag.mode) return;
    const dx = (e.clientX - drag.startClientX) / drag.boundsW;
    const dy = (e.clientY - drag.startClientY) / drag.boundsH;
    const s = drag.startCrop;
    const minSize = 0.08;
    const ratio = ASPECT_VALUES[aspect];
    const {w: imgW, h: imgH} = getTransformedDims();
    const normRatio = ratio ? ratio / (imgW / Math.max(1, imgH)) : null;

    if (drag.mode === 'move') {
      setCrop({
        x: clamp(s.x + dx, 0, 1 - s.w),
        y: clamp(s.y + dy, 0, 1 - s.h),
        w: s.w,
        h: s.h,
      });
      return;
    }

    let left = s.x;
    let top = s.y;
    let right = s.x + s.w;
    let bottom = s.y + s.h;

    const movesLeft =
      drag.mode === 'w' || drag.mode === 'nw' || drag.mode === 'sw';
    const movesRight =
      drag.mode === 'e' || drag.mode === 'ne' || drag.mode === 'se';
    const movesTop =
      drag.mode === 'n' || drag.mode === 'nw' || drag.mode === 'ne';
    const movesBottom =
      drag.mode === 's' || drag.mode === 'sw' || drag.mode === 'se';

    if (movesLeft) left = clamp(s.x + dx, 0, right - minSize);
    if (movesRight) right = clamp(s.x + s.w + dx, left + minSize, 1);
    if (movesTop) top = clamp(s.y + dy, 0, bottom - minSize);
    if (movesBottom) bottom = clamp(s.y + s.h + dy, top + minSize, 1);

    let nextW = right - left;
    let nextH = bottom - top;

    if (normRatio) {
      if (drag.mode === 'w' || drag.mode === 'e') {
        // Sideways edge drag with locked ratio: adjust height symmetrically around center
        nextH = nextW / normRatio;
        if (nextH > 1) {
          nextH = 1;
          nextW = nextH * normRatio;
          if (drag.mode === 'w') left = right - nextW;
          else right = left + nextW;
        }
        const midY = s.y + s.h / 2;
        top = midY - nextH / 2;
        bottom = midY + nextH / 2;
        if (top < 0) {
          top = 0;
          bottom = nextH;
        } else if (bottom > 1) {
          bottom = 1;
          top = 1 - nextH;
        }
      } else if (drag.mode === 'n' || drag.mode === 's') {
        // Vertical edge drag with locked ratio: adjust width symmetrically around center
        nextW = nextH * normRatio;
        if (nextW > 1) {
          nextW = 1;
          nextH = nextW / normRatio;
          if (drag.mode === 'n') top = bottom - nextH;
          else bottom = top + nextH;
        }
        const midX = s.x + s.w / 2;
        left = midX - nextW / 2;
        right = midX + nextW / 2;
        if (left < 0) {
          left = 0;
          right = nextW;
        } else if (right > 1) {
          right = 1;
          left = 1 - nextW;
        }
      } else {
        // Diagonal corner drag with locked ratio: keep opposite corner anchored
        nextH = nextW / normRatio;
        if (drag.mode === 'nw' || drag.mode === 'ne') {
          top = bottom - nextH;
          if (top < 0) {
            top = 0;
            nextH = bottom;
            nextW = nextH * normRatio;
            if (drag.mode === 'nw') left = right - nextW;
            else right = left + nextW;
          }
        } else {
          bottom = top + nextH;
          if (bottom > 1) {
            bottom = 1;
            nextH = 1 - top;
            nextW = nextH * normRatio;
            if (drag.mode === 'sw') left = right - nextW;
            else right = left + nextW;
          }
        }
        if (left < 0) {
          left = 0;
          nextW = right;
          nextH = nextW / normRatio;
          if (drag.mode === 'nw' || drag.mode === 'ne') top = bottom - nextH;
          else bottom = top + nextH;
        }
        if (right > 1) {
          right = 1;
          nextW = 1 - left;
          nextH = nextW / normRatio;
          if (drag.mode === 'nw' || drag.mode === 'ne') top = bottom - nextH;
          else bottom = top + nextH;
        }
      }
      if (nextW < minSize || nextH < minSize) return;
    }

    setCrop({
      x: clamp(left, 0, 1 - minSize),
      y: clamp(top, 0, 1 - minSize),
      w: clamp(nextW, minSize, 1),
      h: clamp(nextH, minSize, 1),
    });
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (dragStateRef.current) {
      dragStateRef.current = null;
      setIsDraggingCrop(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const startWmDrag = (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const box = frameBoxRef.current;
    if (!box) return;
    const rect = box.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    wmDragRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPos: {...wmPos},
      boxW: rect.width,
      boxH: rect.height,
    };
  };

  const handleWmPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = wmDragRef.current;
    if (!drag) return;
    e.preventDefault();
    e.stopPropagation();
    const dx = (e.clientX - drag.startClientX) / drag.boxW;
    const dy = (e.clientY - drag.startClientY) / drag.boxH;
    setWmPos({
      x: clamp(drag.startPos.x + dx, 0.04, 0.96),
      y: clamp(drag.startPos.y + dy, 0.04, 0.96),
    });
  };

  const endWmDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (wmDragRef.current) {
      wmDragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleReset = () => {
    setRotation(0);
    setFlipH(false);
    setBrightness(100);
    setContrast(100);
    setCropEnabled(defaultCropEnabled);
    setAspect(defaultAspect);
    setCrop(
      defaultCropEnabled && defaultAspect !== 'free'
        ? snapCropToAspect(defaultAspect, FULL_CROP)
        : FULL_CROP
    );
    setWmEnabled(defaultWatermarkEnabled);
    setWmPos({x: 0.84, y: 0.8});
    setWmSize(24);
    setWmOpacity(85);
  };

  const activeCrop = cropEnabled ? crop : FULL_CROP;
  const dims = getTransformedDims();
  const outEstW = Math.max(16, Math.round(activeCrop.w * dims.w));
  const outEstH = Math.max(16, Math.round(activeCrop.h * dims.h));

  const isCropModified =
    cropEnabled &&
    (crop.x > 0.002 ||
      crop.y > 0.002 ||
      crop.w < 0.998 ||
      crop.h < 0.998);
  const isImageAdjusted =
    rotation !== 0 || flipH || brightness !== 100 || contrast !== 100;
  const hasAnyEdits = isCropModified || wmEnabled || isImageAdjusted;

  const handleApplyCrop = () => {
    if (!loadedImg || applying) return;
    // Skip unnecessary canvas re-encoding when no edits are applied
    if (!hasAnyEdits) {
      onApply(imageSrc);
      return;
    }

    setApplying(true);
    try {
      const {w: fullW, h: fullH} = getTransformedDims();
      const workCanvas = document.createElement('canvas');
      workCanvas.width = fullW;
      workCanvas.height = fullH;
      const workCtx = workCanvas.getContext('2d');
      if (!workCtx) return;

      workCtx.save();
      workCtx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;
      workCtx.translate(fullW / 2, fullH / 2);
      workCtx.rotate((rotation * Math.PI) / 180);
      workCtx.scale(flipH ? -1 : 1, 1);
      const drawW = loadedImg.naturalWidth;
      const drawH = loadedImg.naturalHeight;
      workCtx.drawImage(loadedImg, -drawW / 2, -drawH / 2, drawW, drawH);
      workCtx.restore();

      const sx = Math.round(activeCrop.x * fullW);
      const sy = Math.round(activeCrop.y * fullH);
      const sw = Math.max(16, Math.round(activeCrop.w * fullW));
      const sh = Math.max(16, Math.round(activeCrop.h * fullH));

      const maxOut = 1400;
      const outScale = Math.min(1, maxOut / Math.max(sw, sh));
      const outW = Math.max(16, Math.round(sw * outScale));
      const outH = Math.max(16, Math.round(sh * outScale));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = outW;
      outCanvas.height = outH;
      const outCtx = outCanvas.getContext('2d');
      if (!outCtx) return;

      outCtx.drawImage(workCanvas, sx, sy, sw, sh, 0, 0, outW, outH);

      if (wmEnabled && wmImg) {
        const wmW = outW * (wmSize / 100);
        const wmH = wmW * (wmImg.naturalHeight / Math.max(1, wmImg.naturalWidth));
        const cx = wmPos.x * outW;
        const cy = wmPos.y * outH;
        outCtx.save();
        outCtx.globalAlpha = wmOpacity / 100;
        outCtx.drawImage(wmImg, cx - wmW / 2, cy - wmH / 2, wmW, wmH);
        outCtx.restore();
      }

      const webp = outCanvas.toDataURL('image/webp', 0.92);
      const resultUrl = webp.startsWith('data:image/webp')
        ? webp
        : outCanvas.toDataURL('image/jpeg', 0.92);
      onApply(resultUrl);
    } finally {
      setApplying(false);
    }
  };

  const applyLabel = applying
    ? 'Applying...'
    : isCropModified && wmEnabled
    ? 'Apply Crop & Watermark'
    : isCropModified
    ? 'Apply Crop & Edits'
    : wmEnabled
    ? 'Apply Watermark & Edits'
    : isImageAdjusted
    ? 'Apply Edits'
    : 'Use Photo As-Is';

  const helperText = cropEnabled
    ? wmEnabled
      ? 'Drag side bars or corners to crop, drag inside to reframe, and drag the logo to position.'
      : 'Drag left/right/top/bottom edges or corners to crop, and drag inside to reframe.'
    : wmEnabled
    ? 'Full photo kept uncropped. Drag the clinic logo anywhere on the photo.'
    : 'Crop and watermark are both optional — enable either below or click Use Photo As-Is.';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-[#06100A]/92 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
    >
      <div className="w-full max-w-4xl rounded-2xl matte-forest-card border border-[#DFC388]/35 overflow-hidden my-auto flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-[#F5F1E8]/12 matte-forest shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Crop className="w-4 h-4 text-[#DFC388] shrink-0" />
            <h3 className="font-serif text-base sm:text-xl font-semibold text-[#F5F1E8] truncate">
              {title}
            </h3>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            {loadedImg && (
              <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded bg-[#0F2117] border border-[#F5F1E8]/12 text-[11px] tabular-nums text-[#C4D0C8]">
                {cropEnabled ? 'Crop' : 'Full'} · {outEstW} × {outEstH} px
              </span>
            )}
            <button
              type="button"
              onClick={onCancel}
              aria-label="Close photo editor"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#F5F1E8]/20 text-[#F5F1E8] hover:bg-[#1D3A2A]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="p-3.5 sm:p-5 space-y-3.5 overflow-y-auto">
          {/* Interactive Framing Stage (generous padding so edge/corner handles never clip) */}
          <div className="relative rounded-xl bg-[#07120B] border border-[#DFC388]/20 p-6 sm:p-7 flex items-center justify-center min-h-[250px] overflow-hidden">
            {!loadedImg ? (
              <span className="text-xs text-[#C4D0C8]">Loading photograph...</span>
            ) : (
              <div className="relative inline-block max-w-full select-none touch-none leading-none">
                <canvas
                  ref={previewCanvasRef}
                  className="block max-w-full max-h-[48vh] w-auto h-auto rounded-sm"
                />

                {/* Exact 4-part darkened mask when cropping is enabled (zero seam, handles never clipped) */}
                {cropEnabled && (
                  <div className="absolute inset-0 pointer-events-none">
                    <div
                      className="absolute inset-x-0 top-0 bg-[#050E09]/68"
                      style={{height: `${crop.y * 100}%`}}
                    />
                    <div
                      className="absolute inset-x-0 bottom-0 bg-[#050E09]/68"
                      style={{height: `${(1 - (crop.y + crop.h)) * 100}%`}}
                    />
                    <div
                      className="absolute left-0 bg-[#050E09]/68"
                      style={{
                        top: `${crop.y * 100}%`,
                        height: `${crop.h * 100}%`,
                        width: `${crop.x * 100}%`,
                      }}
                    />
                    <div
                      className="absolute right-0 bg-[#050E09]/68"
                      style={{
                        top: `${crop.y * 100}%`,
                        height: `${crop.h * 100}%`,
                        width: `${(1 - (crop.x + crop.w)) * 100}%`,
                      }}
                    />
                  </div>
                )}

                {/* Active Frame Box (Full photo when crop is off, interactive crop frame when on) */}
                <div
                  ref={frameBoxRef}
                  onPointerDown={
                    cropEnabled ? (e) => startDrag('move', e) : undefined
                  }
                  onPointerMove={cropEnabled ? handlePointerMove : undefined}
                  onPointerUp={cropEnabled ? endDrag : undefined}
                  onPointerCancel={cropEnabled ? endDrag : undefined}
                  style={{
                    left: `${activeCrop.x * 100}%`,
                    top: `${activeCrop.y * 100}%`,
                    width: `${activeCrop.w * 100}%`,
                    height: `${activeCrop.h * 100}%`,
                  }}
                  className={
                    cropEnabled
                      ? 'absolute border border-[#DFC388] cursor-move touch-none'
                      : 'absolute pointer-events-none'
                  }
                >
                  {/* Framing guides */}
                  {cropEnabled && (
                    <>
                      <div className="absolute inset-x-0 top-1/3 h-px bg-[#F5F1E8]/28 pointer-events-none" />
                      <div className="absolute inset-x-0 top-2/3 h-px bg-[#F5F1E8]/28 pointer-events-none" />
                      <div className="absolute inset-y-0 left-1/3 w-px bg-[#F5F1E8]/28 pointer-events-none" />
                      <div className="absolute inset-y-0 left-2/3 w-px bg-[#F5F1E8]/28 pointer-events-none" />
                      {isDraggingCrop && (
                        <>
                          <div className="absolute inset-x-0 top-1/2 h-px bg-[#DFC388]/45 pointer-events-none" />
                          <div className="absolute inset-y-0 left-1/2 w-px bg-[#DFC388]/45 pointer-events-none" />
                        </>
                      )}
                    </>
                  )}

                  {/* Optional Draggable Single Full-Color Clinic Logo Watermark */}
                  {wmEnabled && (
                    <div
                      onPointerDown={startWmDrag}
                      onPointerMove={handleWmPointerMove}
                      onPointerUp={endWmDrag}
                      onPointerCancel={endWmDrag}
                      title="Drag logo to reposition watermark"
                      style={{
                        left: `${wmPos.x * 100}%`,
                        top: `${wmPos.y * 100}%`,
                        width: `${wmSize}%`,
                        transform: 'translate(-50%, -50%)',
                        opacity: wmOpacity / 100,
                      }}
                      className="absolute z-20 pointer-events-auto cursor-grab active:cursor-grabbing rounded-full ring-1 ring-dashed ring-[#DFC388]/75 hover:ring-[#DFC388] touch-none"
                    >
                      <img
                        src={CLINIC_WATERMARK_SRC}
                        alt="Clinic watermark logo"
                        draggable={false}
                        className="block w-full h-auto pointer-events-none select-none"
                      />
                    </div>
                  )}

                  {/* 8-handle framing controls (4 side bars + 4 corner L-brackets) */}
                  {cropEnabled && (
                    <>
                      {/* Side edge bars (sideways & vertical cropping) */}
                      <button
                        type="button"
                        aria-label="Crop from left edge"
                        onPointerDown={(e) => startDrag('w', e)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        className="absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-14 flex items-center justify-center cursor-ew-resize touch-none group z-10"
                      >
                        <span className="w-1.5 h-9 rounded-full bg-[#DFC388] border border-[#0F2117] shadow-sm group-hover:scale-110 transition-transform" />
                      </button>
                      <button
                        type="button"
                        aria-label="Crop from right edge"
                        onPointerDown={(e) => startDrag('e', e)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-14 flex items-center justify-center cursor-ew-resize touch-none group z-10"
                      >
                        <span className="w-1.5 h-9 rounded-full bg-[#DFC388] border border-[#0F2117] shadow-sm group-hover:scale-110 transition-transform" />
                      </button>
                      <button
                        type="button"
                        aria-label="Crop from top edge"
                        onPointerDown={(e) => startDrag('n', e)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        className="absolute -top-3 left-1/2 -translate-x-1/2 w-14 h-6 flex items-center justify-center cursor-ns-resize touch-none group z-10"
                      >
                        <span className="w-9 h-1.5 rounded-full bg-[#DFC388] border border-[#0F2117] shadow-sm group-hover:scale-110 transition-transform" />
                      </button>
                      <button
                        type="button"
                        aria-label="Crop from bottom edge"
                        onPointerDown={(e) => startDrag('s', e)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-14 h-6 flex items-center justify-center cursor-ns-resize touch-none group z-10"
                      >
                        <span className="w-9 h-1.5 rounded-full bg-[#DFC388] border border-[#0F2117] shadow-sm group-hover:scale-110 transition-transform" />
                      </button>

                      {/* Corner L-bracket handles (diagonal cropping) */}
                      <button
                        type="button"
                        aria-label="Crop top left corner"
                        onPointerDown={(e) => startDrag('nw', e)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        className="absolute -top-2.5 -left-2.5 w-7 h-7 cursor-nwse-resize touch-none z-10 group"
                      >
                        <span className="block absolute top-1.5 left-1.5 w-4 h-4 border-t-[3.5px] border-l-[3.5px] border-[#DFC388] group-hover:border-[#F5E2B3]" />
                      </button>
                      <button
                        type="button"
                        aria-label="Crop top right corner"
                        onPointerDown={(e) => startDrag('ne', e)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        className="absolute -top-2.5 -right-2.5 w-7 h-7 cursor-nesw-resize touch-none z-10 group"
                      >
                        <span className="block absolute top-1.5 right-1.5 w-4 h-4 border-t-[3.5px] border-r-[3.5px] border-[#DFC388] group-hover:border-[#F5E2B3]" />
                      </button>
                      <button
                        type="button"
                        aria-label="Crop bottom left corner"
                        onPointerDown={(e) => startDrag('sw', e)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        className="absolute -bottom-2.5 -left-2.5 w-7 h-7 cursor-nesw-resize touch-none z-10 group"
                      >
                        <span className="block absolute bottom-1.5 left-1.5 w-4 h-4 border-b-[3.5px] border-l-[3.5px] border-[#DFC388] group-hover:border-[#F5E2B3]" />
                      </button>
                      <button
                        type="button"
                        aria-label="Crop bottom right corner"
                        onPointerDown={(e) => startDrag('se', e)}
                        onPointerMove={handlePointerMove}
                        onPointerUp={endDrag}
                        onPointerCancel={endDrag}
                        className="absolute -bottom-2.5 -right-2.5 w-7 h-7 cursor-nwse-resize touch-none z-10 group"
                      >
                        <span className="block absolute bottom-1.5 right-1.5 w-4 h-4 border-b-[3.5px] border-r-[3.5px] border-[#DFC388] group-hover:border-[#F5E2B3]" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Optional Crop Controls */}
          <div className="rounded-xl matte-forest p-3 border border-[#F5F1E8]/12 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5F1E8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={cropEnabled}
                  onChange={(e) => handleToggleCrop(e.target.checked)}
                  className="accent-[#DFC388]"
                />
                <Crop className="w-3.5 h-3.5 text-[#DFC388]" />
                <span>Crop &amp; Frame (optional)</span>
              </label>

              {cropEnabled && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCenterCrop}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md matte-forest-input border border-[#F5F1E8]/15 text-[11px] text-[#D5DDD7] hover:text-[#DFC388] hover:border-[#DFC388]/40"
                    title="Center crop box"
                  >
                    <Move className="w-3 h-3" />
                    <span>Center</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFullFrame}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md matte-forest-input border border-[#F5F1E8]/15 text-[11px] text-[#D5DDD7] hover:text-[#DFC388] hover:border-[#DFC388]/40"
                    title="Expand crop to full image"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Full Frame</span>
                  </button>
                </div>
              )}
            </div>

            {cropEnabled && (
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] font-medium text-[#C4D0C8] mr-1">
                  Ratio:
                </span>
                {(['free', '4:3', '1:1', '3:4', '16:9'] as CropAspectOption[]).map(
                  (opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectAspect(opt)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                        aspect === opt
                          ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                          : 'matte-forest-input border border-[#F5F1E8]/15 text-[#D5DDD7] hover:text-[#F5F1E8]'
                      }`}
                    >
                      {opt === 'free' ? 'Free (Any Side)' : opt}
                    </button>
                  )
                )}
              </div>
            )}
          </div>

          {/* Optional Clinic Logo Watermark Controls */}
          <div className="rounded-xl matte-forest p-3 border border-[#F5F1E8]/12 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5F1E8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={wmEnabled}
                  onChange={(e) => setWmEnabled(e.target.checked)}
                  className="accent-[#DFC388]"
                />
                <Stamp className="w-3.5 h-3.5 text-[#DFC388]" />
                <span>Clinic Logo Watermark (optional)</span>
              </label>

              {wmEnabled && (
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      {label: 'TL', x: 0.16, y: 0.2},
                      {label: 'TR', x: 0.84, y: 0.2},
                      {label: 'Center', x: 0.5, y: 0.5},
                      {label: 'BL', x: 0.16, y: 0.8},
                      {label: 'BR', x: 0.84, y: 0.8},
                    ] as const
                  ).map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setWmPos({x: preset.x, y: preset.y})}
                      className="px-2 py-0.5 rounded matte-forest-input border border-[#F5F1E8]/15 text-[11px] text-[#D5DDD7] hover:text-[#DFC388] hover:border-[#DFC388]/40"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {wmEnabled && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-0.5">
                <label className="flex items-center gap-3 text-xs text-[#D5DDD7]">
                  <span className="shrink-0 w-20">Logo Size</span>
                  <input
                    type="range"
                    min={10}
                    max={65}
                    value={wmSize}
                    onChange={(e) => setWmSize(Number(e.target.value))}
                    className="flex-1 accent-[#DFC388]"
                  />
                  <span className="w-10 text-right tabular-nums text-[#C4D0C8]">
                    {wmSize}%
                  </span>
                </label>
                <label className="flex items-center gap-3 text-xs text-[#D5DDD7]">
                  <span className="shrink-0 w-16">Opacity</span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={wmOpacity}
                    onChange={(e) => setWmOpacity(Number(e.target.value))}
                    className="flex-1 accent-[#DFC388]"
                  />
                  <span className="w-10 text-right tabular-nums text-[#C4D0C8]">
                    {wmOpacity}%
                  </span>
                </label>
              </div>
            )}
          </div>

          {/* Orientation & Light Adjustments */}
          <div className="rounded-xl matte-forest p-3 border border-[#F5F1E8]/10 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setRotation((r) => ((r + 270) % 360) as 0 | 90 | 180 | 270)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md matte-forest-input border border-[#F5F1E8]/15 text-xs text-[#D5DDD7] hover:text-[#F5F1E8]"
                  title="Rotate Left 90°"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Rotate L</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRotation((r) => ((r + 90) % 360) as 0 | 90 | 180 | 270)
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md matte-forest-input border border-[#F5F1E8]/15 text-xs text-[#D5DDD7] hover:text-[#F5F1E8]"
                  title="Rotate Right 90°"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Rotate R</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFlipH((f) => !f)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs ${
                    flipH
                      ? 'bg-[#DFC388]/20 border-[#DFC388]/50 text-[#DFC388]'
                      : 'matte-forest-input border-[#F5F1E8]/15 text-[#D5DDD7] hover:text-[#F5F1E8]'
                  }`}
                  title="Flip Horizontally"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  <span>Flip</span>
                </button>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1 rounded-md border border-[#F5F1E8]/15 text-xs text-[#C4D0C8] hover:text-[#F5F1E8]"
              >
                Reset All
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex items-center gap-3 text-xs text-[#D5DDD7]">
                <span className="inline-flex items-center gap-1.5 shrink-0 w-24">
                  <SunMedium className="w-3.5 h-3.5 text-[#DFC388]" />
                  Brightness
                </span>
                <input
                  type="range"
                  min={70}
                  max={130}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="flex-1 accent-[#DFC388]"
                />
                <span className="w-10 text-right tabular-nums text-[#C4D0C8]">
                  {brightness}%
                </span>
              </label>
              <label className="flex items-center gap-3 text-xs text-[#D5DDD7]">
                <span className="shrink-0 w-20">Contrast</span>
                <input
                  type="range"
                  min={70}
                  max={130}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="flex-1 accent-[#DFC388]"
                />
                <span className="w-10 text-right tabular-nums text-[#C4D0C8]">
                  {contrast}%
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#F5F1E8]/12 matte-forest flex flex-wrap items-center justify-between gap-2.5 shrink-0">
          <p className="text-[11px] text-[#C4D0C8]">{helperText}</p>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onCancel}
              className="px-3.5 py-2 rounded-lg border border-[#F5F1E8]/20 text-xs font-medium text-[#D5DDD7] hover:text-[#F5F1E8]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!loadedImg || applying}
              onClick={() => onApply(imageSrc)}
              className="px-3.5 py-2 rounded-lg border border-[#DFC388]/30 text-xs font-medium text-[#DFC388] hover:bg-[#1D3A2A] disabled:opacity-50"
            >
              Skip &amp; Use Original
            </button>
            <button
              type="button"
              disabled={!loadedImg || applying}
              onClick={handleApplyCrop}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{applyLabel}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
