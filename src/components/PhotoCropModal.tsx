import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Check,
  Crop,
  FlipHorizontal2,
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

type DragMode = 'move' | 'nw' | 'ne' | 'sw' | 'se' | null;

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
  title = 'Edit & Crop Photograph',
  defaultAspect = 'free',
  defaultWatermarkEnabled = true,
  onCancel,
  onApply,
}: {
  imageSrc: string;
  title?: string;
  defaultAspect?: CropAspectOption;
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
  const [aspect, setAspect] = useState<CropAspectOption>(defaultAspect);
  const [crop, setCrop] = useState<CropRect>({x: 0.05, y: 0.05, w: 0.9, h: 0.9});
  const [wmEnabled, setWmEnabled] = useState<boolean>(defaultWatermarkEnabled);
  const [wmPos, setWmPos] = useState<{x: number; y: number}>({x: 0.84, y: 0.8});
  const [wmSize, setWmSize] = useState<number>(24);
  const [wmOpacity, setWmOpacity] = useState<number>(85);
  const [applying, setApplying] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cropBoxRef = useRef<HTMLDivElement | null>(null);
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

  const getTransformedDims = useCallback(() => {
    if (!loadedImg) return {w: 400, h: 300};
    const swapped = rotation === 90 || rotation === 270;
    return {
      w: swapped ? loadedImg.naturalHeight : loadedImg.naturalWidth,
      h: swapped ? loadedImg.naturalWidth : loadedImg.naturalHeight,
    };
  }, [loadedImg, rotation]);

  // Fit crop rectangle when aspect ratio or orientation changes
  const snapCropToAspect = useCallback(
    (nextAspect: CropAspectOption, base: CropRect = {x: 0.05, y: 0.05, w: 0.9, h: 0.9}): CropRect => {
      const ratio = ASPECT_VALUES[nextAspect];
      if (!ratio) return base;
      const {w: imgW, h: imgH} = getTransformedDims();
      const imageRatio = imgW / Math.max(1, imgH);
      // Normalized target: (cropW * imgW) / (cropH * imgH) = ratio => cropW / cropH = ratio / imageRatio
      const normRatio = ratio / imageRatio;

      let nextW = base.w;
      let nextH = nextW / normRatio;
      if (nextH > 0.92) {
        nextH = 0.92;
        nextW = nextH * normRatio;
      }
      if (nextW > 0.92) {
        nextW = 0.92;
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

  useEffect(() => {
    if (!loadedImg) return;
    setCrop((prev) => snapCropToAspect(aspect, prev));
  }, [loadedImg, aspect, rotation, snapCropToAspect]);

  // Render preview canvas whenever image/transforms change
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !loadedImg) return;
    const {w, h} = getTransformedDims();
    const maxPreview = 900;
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
    const drawW =
      rotation === 90 || rotation === 270 ? ch : cw;
    const drawH =
      rotation === 90 || rotation === 270 ? cw : ch;
    ctx.drawImage(loadedImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }, [loadedImg, rotation, flipH, brightness, contrast, getTransformedDims]);

  const startDrag = (mode: DragMode, e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    e.currentTarget.setPointerCapture(e.pointerId);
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
    const minSize = 0.12;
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

    if (drag.mode === 'nw' || drag.mode === 'sw') {
      left = clamp(s.x + dx, 0, right - minSize);
    }
    if (drag.mode === 'ne' || drag.mode === 'se') {
      right = clamp(s.x + s.w + dx, left + minSize, 1);
    }
    if (drag.mode === 'nw' || drag.mode === 'ne') {
      top = clamp(s.y + dy, 0, bottom - minSize);
    }
    if (drag.mode === 'sw' || drag.mode === 'se') {
      bottom = clamp(s.y + s.h + dy, top + minSize, 1);
    }

    let nextW = right - left;
    let nextH = bottom - top;

    if (normRatio) {
      nextH = nextW / normRatio;
      if (drag.mode === 'nw' || drag.mode === 'ne') {
        top = bottom - nextH;
        if (top < 0) {
          top = 0;
          nextH = bottom;
          nextW = nextH * normRatio;
          if (drag.mode === 'nw') left = right - nextW;
        }
      } else {
        if (top + nextH > 1) {
          nextH = 1 - top;
          nextW = nextH * normRatio;
          if (drag.mode === 'sw') left = right - nextW;
        }
      }
      if (left < 0) {
        left = 0;
        nextW = right;
        nextH = nextW / normRatio;
        if (drag.mode === 'nw' || drag.mode === 'ne') top = bottom - nextH;
      }
      if (left + nextW > 1) {
        nextW = 1 - left;
        nextH = nextW / normRatio;
        if (drag.mode === 'nw' || drag.mode === 'ne') top = bottom - nextH;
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
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const startWmDrag = (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const box = cropBoxRef.current;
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
    setAspect(defaultAspect);
    setCrop(snapCropToAspect(defaultAspect, {x: 0.05, y: 0.05, w: 0.9, h: 0.9}));
    setWmEnabled(defaultWatermarkEnabled);
    setWmPos({x: 0.84, y: 0.8});
    setWmSize(24);
    setWmOpacity(85);
  };

  const handleApplyCrop = () => {
    if (!loadedImg || applying) return;
    setApplying(true);
    try {
      const {w: fullW, h: fullH} = getTransformedDims();
      // Draw full transformed image to offscreen canvas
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

      const sx = Math.round(crop.x * fullW);
      const sy = Math.round(crop.y * fullH);
      const sw = Math.max(16, Math.round(crop.w * fullW));
      const sh = Math.max(16, Math.round(crop.h * fullH));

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 bg-[#06100A]/90 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-3xl rounded-2xl matte-forest-card border border-[#DFC388]/35 overflow-hidden my-auto">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[#F5F1E8]/12 matte-forest">
          <div className="flex items-center gap-2 text-[#F5F1E8]">
            <Crop className="w-4 h-4 text-[#DFC388]" />
            <h3 className="font-serif text-lg sm:text-xl font-semibold">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close photo editor"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-[#F5F1E8]/20 text-[#F5F1E8] hover:bg-[#1D3A2A]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          {/* Interactive Crop Viewport */}
          <div className="relative rounded-xl bg-[#07120B] border border-[#DFC388]/20 p-3 flex items-center justify-center min-h-[260px] max-h-[52vh] overflow-hidden">
            {!loadedImg ? (
              <span className="text-xs text-[#C4D0C8]">Loading photograph...</span>
            ) : (
              <div className="relative inline-block max-w-full max-h-[46vh] select-none touch-none">
                <canvas
                  ref={previewCanvasRef}
                  className="block max-w-full max-h-[46vh] w-auto h-auto rounded"
                />

                {/* Darkened outer mask around crop box */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: 'rgba(6, 16, 10, 0.58)',
                    clipPath: `polygon(
                      0% 0%, 100% 0%, 100% 100%, 0% 100%,
                      0% ${crop.y * 100}%,
                      ${crop.x * 100}% ${crop.y * 100}%,
                      ${crop.x * 100}% ${(crop.y + crop.h) * 100}%,
                      ${(crop.x + crop.w) * 100}% ${(crop.y + crop.h) * 100}%,
                      ${(crop.x + crop.w) * 100}% ${crop.y * 100}%,
                      0% ${crop.y * 100}%
                    )`,
                  }}
                />

                {/* Draggable Crop Box */}
                <div
                  ref={cropBoxRef}
                  onPointerDown={(e) => startDrag('move', e)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  style={{
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.w * 100}%`,
                    height: `${crop.h * 100}%`,
                  }}
                  className="absolute border-2 border-[#DFC388] cursor-move touch-none"
                >
                  {/* Rule of thirds guide */}
                  <div className="absolute inset-x-0 top-1/3 h-px bg-[#F5F1E8]/25 pointer-events-none" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-[#F5F1E8]/25 pointer-events-none" />
                  <div className="absolute inset-y-0 left-1/3 w-px bg-[#F5F1E8]/25 pointer-events-none" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-[#F5F1E8]/25 pointer-events-none" />

                  {/* Draggable Single Full-Color Clinic Logo Watermark */}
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
                      className="absolute z-10 cursor-grab active:cursor-grabbing rounded-full ring-1 ring-dashed ring-[#DFC388]/70 hover:ring-[#DFC388] touch-none"
                    >
                      <img
                        src={CLINIC_WATERMARK_SRC}
                        alt="Clinic watermark logo"
                        draggable={false}
                        className="block w-full h-auto pointer-events-none select-none"
                      />
                    </div>
                  )}

                  {/* Corner resize handles */}
                  <button
                    type="button"
                    aria-label="Resize top left"
                    onPointerDown={(e) => startDrag('nw', e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className="absolute -top-2 -left-2 w-4 h-4 rounded-sm bg-[#DFC388] border border-[#0F2117] cursor-nwse-resize touch-none"
                  />
                  <button
                    type="button"
                    aria-label="Resize top right"
                    onPointerDown={(e) => startDrag('ne', e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className="absolute -top-2 -right-2 w-4 h-4 rounded-sm bg-[#DFC388] border border-[#0F2117] cursor-nesw-resize touch-none"
                  />
                  <button
                    type="button"
                    aria-label="Resize bottom left"
                    onPointerDown={(e) => startDrag('sw', e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className="absolute -bottom-2 -left-2 w-4 h-4 rounded-sm bg-[#DFC388] border border-[#0F2117] cursor-nesw-resize touch-none"
                  />
                  <button
                    type="button"
                    aria-label="Resize bottom right"
                    onPointerDown={(e) => startDrag('se', e)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={endDrag}
                    onPointerCancel={endDrag}
                    className="absolute -bottom-2 -right-2 w-4 h-4 rounded-sm bg-[#DFC388] border border-[#0F2117] cursor-nwse-resize touch-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Aspect Ratio + Rotate/Flip Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#C4D0C8] mr-1">Crop Ratio:</span>
              {(['free', '4:3', '1:1', '3:4', '16:9'] as CropAspectOption[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setAspect(opt)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                    aspect === opt
                      ? 'bg-[#DFC388] text-[#0F2117] font-semibold'
                      : 'matte-forest-input border border-[#F5F1E8]/15 text-[#D5DDD7] hover:text-[#F5F1E8]'
                  }`}
                >
                  {opt === 'free' ? 'Free' : opt}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setRotation((r) => ((r + 270) % 360) as 0 | 90 | 180 | 270)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md matte-forest-input border border-[#F5F1E8]/15 text-xs text-[#D5DDD7] hover:text-[#F5F1E8]"
                title="Rotate Left 90°"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Rotate L</span>
              </button>
              <button
                type="button"
                onClick={() => setRotation((r) => ((r + 90) % 360) as 0 | 90 | 180 | 270)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md matte-forest-input border border-[#F5F1E8]/15 text-xs text-[#D5DDD7] hover:text-[#F5F1E8]"
                title="Rotate Right 90°"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Rotate R</span>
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
                <span className="hidden sm:inline">Flip</span>
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="px-2.5 py-1 rounded-md border border-[#F5F1E8]/15 text-xs text-[#C4D0C8] hover:text-[#F5F1E8]"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Brightness & Contrast Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl matte-forest p-3 border border-[#F5F1E8]/10">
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
              <span className="w-10 text-right tabular-nums text-[#C4D0C8]">{brightness}%</span>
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
              <span className="w-10 text-right tabular-nums text-[#C4D0C8]">{contrast}%</span>
            </label>
          </div>
          {/* Clinic Logo Watermark Controls */}
          <div className="rounded-xl matte-forest p-3 border border-[#DFC388]/25 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#F5F1E8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={wmEnabled}
                  onChange={(e) => setWmEnabled(e.target.checked)}
                  className="accent-[#DFC388]"
                />
                <Stamp className="w-3.5 h-3.5 text-[#DFC388]" />
                <span>Clinic Logo Watermark (drag logo to move)</span>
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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center gap-3 text-xs text-[#D5DDD7]">
                  <span className="shrink-0 w-24">Logo Size</span>
                  <input
                    type="range"
                    min={10}
                    max={65}
                    value={wmSize}
                    onChange={(e) => setWmSize(Number(e.target.value))}
                    className="flex-1 accent-[#DFC388]"
                  />
                  <span className="w-10 text-right tabular-nums text-[#C4D0C8]">{wmSize}%</span>
                </label>
                <label className="flex items-center gap-3 text-xs text-[#D5DDD7]">
                  <span className="shrink-0 w-20">Opacity</span>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={wmOpacity}
                    onChange={(e) => setWmOpacity(Number(e.target.value))}
                    className="flex-1 accent-[#DFC388]"
                  />
                  <span className="w-10 text-right tabular-nums text-[#C4D0C8]">{wmOpacity}%</span>
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[#F5F1E8]/12 matte-forest flex flex-wrap items-center justify-between gap-3">
          <p className="text-[11px] text-[#C4D0C8]">
            Drag the corners to crop, and drag the clinic logo to place your watermark before posting.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 rounded-lg border border-[#F5F1E8]/20 text-xs font-medium text-[#D5DDD7] hover:text-[#F5F1E8]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!loadedImg || applying}
              onClick={handleApplyCrop}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DFC388] text-[#0F2117] text-xs font-semibold hover:bg-[#EBD29D] disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{applying ? 'Applying...' : 'Apply Crop & Edits'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
