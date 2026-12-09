import React, { useEffect, useRef, useState } from 'react';
import { Move, RotateCcw, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import {
  AVATAR_OUTPUT_SIZE,
  clampOffset,
  computeCropBounds,
  cropAndCompressAvatar,
  formatFileSize,
  loadImageFromFile,
} from '../utils/imageCrop';
import { ActionButton } from './ActionButton';
import { BottomSheetModal } from './BottomSheetModal';

const VIEWPORT_SIZE = 264;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

interface AvatarCropModalProps {
  open: boolean;
  file: File | null;
  onClose: () => void;
  onConfirm: (compressedFile: File) => Promise<boolean>;
}

export const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  open,
  file,
  onClose,
  onConfirm,
}) => {
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dragStartRef = useRef<{
    pointerId: number;
    clientX: number;
    clientY: number;
    originX: number;
    originY: number;
  } | null>(null);

  useEffect(() => {
    if (!open || !file) {
      setImageEl(null);
      setImageUrl(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setError(null);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    loadImageFromFile(file)
      .then(({ image, objectUrl }) => {
        createdUrl = objectUrl;
        if (cancelled) {
          URL.revokeObjectURL(objectUrl);
          return;
        }
        setImageEl(image);
        setImageUrl(objectUrl);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        setError(null);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Impossible de charger cette image.'
          );
        }
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [open, file]);

  const bounds = imageEl
    ? computeCropBounds(
        imageEl.naturalWidth,
        imageEl.naturalHeight,
        VIEWPORT_SIZE,
        zoom
      )
    : null;

  const handleZoomChange = (nextZoom: number) => {
    const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoom));
    setZoom(clampedZoom);
    if (imageEl) {
      const nextBounds = computeCropBounds(
        imageEl.naturalWidth,
        imageEl.naturalHeight,
        VIEWPORT_SIZE,
        clampedZoom
      );
      setOffset((prev) => ({
        x: clampOffset(prev.x, nextBounds.maxOffsetX),
        y: clampOffset(prev.y, nextBounds.maxOffsetY),
      }));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!bounds || processing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    if (!start || !bounds || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.clientX;
    const dy = e.clientY - start.clientY;
    setOffset({
      x: clampOffset(start.originX + dx, bounds.maxOffsetX),
      y: clampOffset(start.originY + dy, bounds.maxOffsetY),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current?.pointerId === e.pointerId) {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      dragStartRef.current = null;
      setDragging(false);
    }
  };

  const handleSave = async () => {
    if (!imageEl || processing) return;
    setError(null);
    setProcessing(true);
    try {
      const cropped = await cropAndCompressAvatar({
        image: imageEl,
        viewportSize: VIEWPORT_SIZE,
        zoom,
        offsetX: offset.x,
        offsetY: offset.y,
        outputSize: AVATAR_OUTPUT_SIZE,
      });
      const ok = await onConfirm(cropped.file);
      if (ok) {
        onClose();
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erreur lors du traitement de la photo.'
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={() => {
        if (!processing) onClose();
      }}
      title="Recadrer la photo de profil"
      maxWidthClass="sm:max-w-[440px]"
    >
      <div className="space-y-4">
        <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/60">
          Glissez l’image pour la centrer et ajustez le zoom. Elle sera
          compressée en {AVATAR_OUTPUT_SIZE}×{AVATAR_OUTPUT_SIZE} px puis
          optimisée via Zenbase Storage.
        </p>

        {/* Interactive square crop viewport with circular guide */}
        <div className="flex flex-col items-center gap-2.5">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
            className={`relative rounded-[28px] overflow-hidden bg-[#141416] select-none touch-none ${
              dragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {imageUrl && bounds && (
              <img
                src={imageUrl}
                alt="Aperçu du recadrage"
                draggable={false}
                style={{
                  width: bounds.dispWidth,
                  height: bounds.dispHeight,
                  left: (VIEWPORT_SIZE - bounds.dispWidth) / 2 + offset.x,
                  top: (VIEWPORT_SIZE - bounds.dispHeight) / 2 + offset.y,
                }}
                className="absolute max-w-none pointer-events-none select-none"
              />
            )}

            {/* Circular avatar mask overlay */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full ring-[9999px] ring-black/55 border-2 border-[#c9f158]"
            />
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#202020]/50 dark:text-[#f5f5f7]/50">
            <Move className="w-3.5 h-3.5" />
            <span>
              Glisser pour repositionner
              {file ? ` · Original : ${formatFileSize(file.size)}` : ''}
            </span>
          </div>
        </div>

        {/* Zoom controls */}
        <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-3.5 py-3 flex items-center gap-2.5">
          <button
            type="button"
            disabled={processing || zoom <= MIN_ZOOM}
            onClick={() => handleZoomChange(zoom - 0.2)}
            aria-label="Dézoomer"
            className="w-8 h-8 rounded-full bg-white dark:bg-[#1c1c1f] flex items-center justify-center text-[#202020] dark:text-[#f5f5f7] disabled:opacity-40"
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.05}
            value={zoom}
            disabled={processing}
            aria-label="Niveau de zoom"
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="flex-1 accent-[#202020] dark:accent-[#c9f158] cursor-pointer"
          />

          <button
            type="button"
            disabled={processing || zoom >= MAX_ZOOM}
            onClick={() => handleZoomChange(zoom + 0.2)}
            aria-label="Zoomer"
            className="w-8 h-8 rounded-full bg-white dark:bg-[#1c1c1f] flex items-center justify-center text-[#202020] dark:text-[#f5f5f7] disabled:opacity-40"
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            aria-label="Réinitialiser le recadrage"
            className="w-8 h-8 rounded-full bg-white dark:bg-[#1c1c1f] flex items-center justify-center text-[#202020]/70 dark:text-[#f5f5f7]/70 hover:text-[#202020] dark:hover:text-[#f5f5f7]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {error && (
          <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[16px] px-3.5 py-2.5">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <ActionButton
            variant="secondary"
            size="md"
            disabled={processing}
            onClick={onClose}
          >
            Annuler
          </ActionButton>
          <ActionButton
            variant="primary"
            size="md"
            disabled={!imageEl}
            loading={processing}
            onClick={() => void handleSave()}
          >
            {!processing && <Upload className="w-4 h-4" />}
            <span>{processing ? 'Envoi...' : 'Enregistrer'}</span>
          </ActionButton>
        </div>
      </div>
    </BottomSheetModal>
  );
};
