import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

const RATIOS = {
  person: 4 / 5,
  cover: 88 / 125,
};
const MAX_EXPORT_WIDTH = 800;
const EXPORT_QUALITY = 0.82;

function getCropMetrics(natW, natH, frameW, aspectRatio, zoom, offsetX, offsetY) {
  const imgRatio = natW / natH;
  const cropW1 = imgRatio > aspectRatio ? natH * aspectRatio : natW;
  const cropH1 = imgRatio > aspectRatio ? natH : natW / aspectRatio;
  const sw = cropW1 / zoom;
  const sh = cropH1 / zoom;
  const scale = frameW > 0 ? frameW / sw : 1;

  const maxOffsetX = Math.max(0, ((natW - sw) / 2) * scale);
  const maxOffsetY = Math.max(0, ((natH - sh) / 2) * scale);
  const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, offsetX));
  const clampedY = Math.max(-maxOffsetY, Math.min(maxOffsetY, offsetY));

  const cx = natW / 2 - clampedX / scale;
  const cy = natH / 2 - clampedY / scale;
  const sx = Math.max(0, Math.min(natW - sw, cx - sw / 2));
  const sy = Math.max(0, Math.min(natH - sh, cy - sh / 2));

  return { sx, sy, sw, sh, clampedX, clampedY, maxOffsetX, maxOffsetY };
}

export default function ImageCropper({ file, onConfirm, onCancel, cancelLabel }) {
  const { t } = useLanguage();
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const dragRef = useRef(null);

  const [ratioMode, setRatioMode] = useState('person');
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [exporting, setExporting] = useState(false);

  const aspectRatio = RATIOS[ratioMode] || RATIOS.person;

  useEffect(() => {
    if (!file) return;
    setReady(false);
    setZoom(1);
    setOffset({ x: 0, y: 0 });

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      setReady(true);
    };
    img.src = objectUrl;

    return () => {
      URL.revokeObjectURL(objectUrl);
      imgRef.current = null;
    };
  }, [file]);

  const drawPreview = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !ready) return;

    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width || 240;
    const cssH = cssW / aspectRatio;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { sx, sy, sw, sh } = getCropMetrics(
      img.naturalWidth,
      img.naturalHeight,
      cssW,
      aspectRatio,
      zoom,
      offset.x,
      offset.y
    );

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  }, [ready, aspectRatio, zoom, offset]);

  useEffect(() => {
    drawPreview();
  }, [drawPreview]);

  useEffect(() => {
    const onResize = () => drawPreview();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [drawPreview]);

  function handleRatioChange(nextMode) {
    setRatioMode(nextMode);
    setOffset({ x: 0, y: 0 });
  }

  function handlePointerDown(e) {
    if (!ready) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
  }

  function handlePointerMove(e) {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;

    const cssW = canvas.getBoundingClientRect().width || 240;
    const nextX = dragRef.current.originX + (e.clientX - dragRef.current.startX);
    const nextY = dragRef.current.originY + (e.clientY - dragRef.current.startY);
    const { clampedX, clampedY } = getCropMetrics(
      img.naturalWidth,
      img.naturalHeight,
      cssW,
      aspectRatio,
      zoom,
      nextX,
      nextY
    );
    setOffset({ x: clampedX, y: clampedY });
  }

  function handlePointerUp(e) {
    if (dragRef.current?.pointerId === e.pointerId) {
      dragRef.current = null;
    }
  }

  function handleZoomChange(nextZoomValue) {
    const nextZoom = Math.max(1, Math.min(3, Number(nextZoomValue)));
    setZoom(nextZoom);
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const cssW = canvas.getBoundingClientRect().width || 240;
    const { clampedX, clampedY } = getCropMetrics(
      img.naturalWidth,
      img.naturalHeight,
      cssW,
      aspectRatio,
      nextZoom,
      offset.x,
      offset.y
    );
    setOffset({ x: clampedX, y: clampedY });
  }

  async function handleConfirm() {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !ready || exporting) return;

    setExporting(true);
    try {
      const cssW = canvas.getBoundingClientRect().width || 240;
      const { sx, sy, sw, sh } = getCropMetrics(
        img.naturalWidth,
        img.naturalHeight,
        cssW,
        aspectRatio,
        zoom,
        offset.x,
        offset.y
      );

      const targetW = Math.max(1, Math.min(MAX_EXPORT_WIDTH, Math.round(sw)));
      const targetH = Math.max(1, Math.round(targetW / aspectRatio));

      const outCanvas = document.createElement('canvas');
      outCanvas.width = targetW;
      outCanvas.height = targetH;
      const outCtx = outCanvas.getContext('2d');
      outCtx.fillStyle = '#0b1120';
      outCtx.fillRect(0, 0, targetW, targetH);
      outCtx.imageSmoothingEnabled = true;
      outCtx.imageSmoothingQuality = 'high';
      outCtx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

      const blob = await new Promise((resolve) =>
        outCanvas.toBlob((result) => resolve(result), 'image/jpeg', EXPORT_QUALITY)
      );
      if (!blob) throw new Error('Canvas export failed');

      const baseName = (file.name || 'passport').replace(/\.[^.]+$/, '');
      const croppedFile = new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
      onConfirm(croppedFile, ratioMode);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="p-gutter-md rounded-sm bg-surface-container-lowest border border-outline-variant flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-0.5">
          <span className="font-label text-label-lg text-on-surface">
            {ratioMode === 'person' ? t('ratioPersonLabel') : t('ratioCoverLabel')}
          </span>
          <span className="font-body text-body-sm text-on-surface-variant">{t('cropHint')}</span>
        </div>
        <button
          type="button"
          onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }}
          className="inline-flex items-center gap-1 px-gutter-sm min-h-9 rounded-sm bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface-variant hover:text-on-surface hover:border-outline shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('resetCrop')}</span>
        </button>
      </div>

      <div role="group" aria-label="Formato ritaglio" className="grid grid-cols-2 gap-1 p-1 rounded-sm bg-surface-container border border-outline-variant">
        <button
          type="button"
          onClick={() => handleRatioChange('person')}
          aria-pressed={ratioMode === 'person'}
          className={`px-gutter-sm py-1.5 min-h-[38px] rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change text-center ${
            ratioMode === 'person' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {t('ratioPersonLabel')}
        </button>
        <button
          type="button"
          onClick={() => handleRatioChange('cover')}
          aria-pressed={ratioMode === 'cover'}
          className={`px-gutter-sm py-1.5 min-h-[38px] rounded-sm font-label text-label-sm transition-colors duration-state-change ease-state-change text-center ${
            ratioMode === 'cover' ? 'bg-primary text-on-primary' : 'text-on-surface-variant hover:text-on-surface'
          }`}
        >
          {t('ratioCoverLabel')}
        </button>
      </div>

      <div className="flex justify-center">
        <div
          className={`relative w-full max-w-[240px] rounded-sm overflow-hidden border border-primary/70 bg-surface select-none ${
            ratioMode === 'person' ? 'aspect-[4/5]' : 'aspect-[88/125]'
          }`}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
          />
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 border border-primary/25">
            <div className="absolute inset-x-0 top-1/3 border-t border-primary/20" />
            <div className="absolute inset-x-0 top-2/3 border-t border-primary/20" />
            <div className="absolute inset-y-0 left-1/3 border-l border-primary/20" />
            <div className="absolute inset-y-0 left-2/3 border-l border-primary/20" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={() => handleZoomChange(zoom - 0.15)}
          aria-label="Zoom out"
          className="inline-flex items-center justify-center w-10 h-10 rounded-sm bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface shrink-0"
        >
          <ZoomOut className="w-4 h-4" aria-hidden="true" />
        </button>
        <input
          type="range"
          min="1"
          max="3"
          step="0.02"
          aria-label={t('zoomLabel')}
          value={zoom}
          onChange={(e) => handleZoomChange(e.target.value)}
          className="flex-1 accent-primary cursor-pointer h-8"
        />
        <button
          type="button"
          onClick={() => handleZoomChange(zoom + 0.15)}
          aria-label="Zoom in"
          className="inline-flex items-center justify-center w-10 h-10 rounded-sm bg-surface-container border border-outline-variant text-on-surface-variant hover:text-on-surface shrink-0"
        >
          <ZoomIn className="w-4 h-4" aria-hidden="true" />
        </button>
        <span className="font-mono text-mono-sm text-outline w-11 text-right tabular-nums shrink-0">
          {zoom.toFixed(1)}x
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={exporting}
            className="px-gutter-md min-h-11 sm:min-h-10 rounded-sm bg-surface-container border border-outline-variant text-on-surface font-label text-label-sm hover:border-outline"
          >
            {cancelLabel || t('cancel')}
          </button>
        )}
        <button
          type="button"
          onClick={handleConfirm}
          disabled={!ready || exporting}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md min-h-11 sm:min-h-10 rounded-sm bg-primary text-on-primary border border-primary font-label text-label-lg hover:bg-primary-container hover:text-on-primary-container disabled:opacity-60"
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>{t('confirmCrop')}</span>
        </button>
      </div>
    </div>
  );
}
