export interface CropAreaParams {
  image: HTMLImageElement;
  viewportSize: number;
  zoom: number;
  offsetX: number;
  offsetY: number;
  outputSize?: number;
  maxBytes?: number;
}

export interface CroppedAvatarResult {
  file: File;
  sizeBytes: number;
  width: number;
  height: number;
  mimeType: string;
}

export const AVATAR_OUTPUT_SIZE = 512;
export const AVATAR_MAX_INPUT_BYTES = 15 * 1024 * 1024; // 15 Mo

export function computeCropBounds(
  naturalWidth: number,
  naturalHeight: number,
  viewportSize: number,
  zoom: number
): {
  baseScale: number;
  dispWidth: number;
  dispHeight: number;
  maxOffsetX: number;
  maxOffsetY: number;
} {
  const baseScale = Math.max(
    viewportSize / naturalWidth,
    viewportSize / naturalHeight
  );
  const dispWidth = naturalWidth * baseScale * zoom;
  const dispHeight = naturalHeight * baseScale * zoom;
  const maxOffsetX = Math.max(0, (dispWidth - viewportSize) / 2);
  const maxOffsetY = Math.max(0, (dispHeight - viewportSize) / 2);
  return { baseScale, dispWidth, dispHeight, maxOffsetX, maxOffsetY };
}

export function clampOffset(value: number, maxAbs: number): number {
  return Math.max(-maxAbs, Math.min(maxAbs, value));
}

export function loadImageFromFile(file: File): Promise<{
  image: HTMLImageElement;
  objectUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ image: img, objectUrl });
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Impossible de lire ce fichier image.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Recadre exactement la zone sélectionnée sur un canvas carré 512×512
 * puis compresse l'image côté client en WebP (avec fallback JPEG) avant upload.
 */
export async function cropAndCompressAvatar({
  image,
  viewportSize,
  zoom,
  offsetX,
  offsetY,
  outputSize = AVATAR_OUTPUT_SIZE,
  maxBytes = 180 * 1024,
}: CropAreaParams): Promise<CroppedAvatarResult> {
  const { baseScale, dispWidth, dispHeight, maxOffsetX, maxOffsetY } =
    computeCropBounds(
      image.naturalWidth,
      image.naturalHeight,
      viewportSize,
      zoom
    );

  const clampedX = clampOffset(offsetX, maxOffsetX);
  const clampedY = clampOffset(offsetY, maxOffsetY);

  const imgLeft = (viewportSize - dispWidth) / 2 + clampedX;
  const imgTop = (viewportSize - dispHeight) / 2 + clampedY;
  const totalScale = baseScale * zoom;

  const sx = Math.max(0, -imgLeft / totalScale);
  const sy = Math.max(0, -imgTop / totalScale);
  const sw = Math.min(image.naturalWidth - sx, viewportSize / totalScale);
  const sh = Math.min(image.naturalHeight - sy, viewportSize / totalScale);

  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexte graphique Canvas indisponible.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, outputSize, outputSize);
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, outputSize, outputSize);

  const qualities = [0.84, 0.74, 0.64];
  let chosenBlob: Blob | null = null;
  let chosenMime = 'image/webp';

  for (const quality of qualities) {
    const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
    if (webpBlob && webpBlob.type === 'image/webp') {
      chosenBlob = webpBlob;
      chosenMime = 'image/webp';
      if (webpBlob.size <= maxBytes) break;
    } else {
      const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
      if (jpegBlob) {
        chosenBlob = jpegBlob;
        chosenMime = 'image/jpeg';
        if (jpegBlob.size <= maxBytes) break;
      }
    }
  }

  if (!chosenBlob) {
    throw new Error('Impossible de compresser l’image sélectionnée.');
  }

  const ext = chosenMime === 'image/webp' ? 'webp' : 'jpg';
  const file = new File([chosenBlob], `avatar-${Date.now()}.${ext}`, {
    type: chosenMime,
    lastModified: Date.now(),
  });

  return {
    file,
    sizeBytes: file.size,
    width: outputSize,
    height: outputSize,
    mimeType: chosenMime,
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}
