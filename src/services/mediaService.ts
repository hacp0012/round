import { zb } from '../lib/zenbase';
import { loadImageFromFile } from '../utils/imageCrop';
import type { ServiceResult } from './userAuthService';

const MAX_MEDIA_INPUT_BYTES = 15 * 1024 * 1024; // 15 Mo

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

async function compressImageFile(
  rawFile: File,
  options: { maxWidth: number; maxHeight: number; squareCover?: boolean }
): Promise<File> {
  if (!rawFile.type.startsWith('image/')) {
    throw new Error('Veuillez sélectionner un fichier image valide (JPG, PNG ou WebP).');
  }
  if (rawFile.size > MAX_MEDIA_INPUT_BYTES) {
    throw new Error('L’image dépasse la limite autorisée (15 Mo).');
  }

  const { image, objectUrl } = await loadImageFromFile(rawFile);
  try {
    let targetW: number;
    let targetH: number;
    let sx = 0;
    let sy = 0;
    let sw = image.naturalWidth;
    let sh = image.naturalHeight;

    if (options.squareCover) {
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      sx = (image.naturalWidth - side) / 2;
      sy = (image.naturalHeight - side) / 2;
      sw = side;
      sh = side;
      targetW = Math.min(options.maxWidth, side);
      targetH = targetW;
    } else {
      const scale = Math.min(
        1,
        options.maxWidth / image.naturalWidth,
        options.maxHeight / image.naturalHeight
      );
      targetW = Math.max(1, Math.round(image.naturalWidth * scale));
      targetH = Math.max(1, Math.round(image.naturalHeight * scale));
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Contexte graphique Canvas indisponible.');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, sx, sy, sw, sh, 0, 0, targetW, targetH);

    const webp = await canvasToBlob(canvas, 'image/webp', 0.82);
    const blob =
      webp && webp.type === 'image/webp'
        ? webp
        : await canvasToBlob(canvas, 'image/jpeg', 0.82);

    if (!blob) throw new Error('Échec de la compression de l’image.');

    const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
    return new File([blob], `media-${Date.now()}.${ext}`, {
      type: blob.type,
      lastModified: Date.now(),
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function uploadGroupLogoToZenbase(
  rawFile: File,
  previousFileId?: string
): Promise<ServiceResult<{ url: string; fileId: string }>> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, error: 'Connexion Internet requise pour envoyer un logo.' };
  }
  try {
    const compressed = await compressImageFile(rawFile, {
      maxWidth: 512,
      maxHeight: 512,
      squareCover: true,
    });
    const ext = compressed.type === 'image/webp' ? 'webp' : 'jpg';
    const filename = `group-logo-${Date.now()}.${ext}`;

    const uploadRes = await zb.storage.upload(`group-logos/${filename}`, compressed, {
      folder: '/group-logos',
      filename,
      mimeType: compressed.type,
      optimize: {
        width: 512,
        height: 512,
        fit: 'cover',
        quality: 82,
        format: 'webp',
      },
    });

    if (uploadRes.error || !uploadRes.data) {
      return {
        ok: false,
        error: uploadRes.error ?? 'Impossible d’envoyer le logo du groupe.',
      };
    }

    const fileId = uploadRes.data.id;
    const optimizedUrl = zb.storage.getImageUrl(fileId, {
      width: 256,
      height: 256,
      fit: 'cover',
      quality: 82,
      format: 'auto',
    });

    if (previousFileId && previousFileId !== fileId) {
      void zb.storage.delete(previousFileId).catch(() => undefined);
    }

    return { ok: true, data: { url: optimizedUrl, fileId } };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Erreur lors du traitement du logo.',
    };
  }
}

export async function uploadSheetPhotoToZenbase(
  rawFile: File,
  previousFileId?: string
): Promise<ServiceResult<{ url: string; fileId: string }>> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, error: 'Connexion Internet requise pour envoyer une photo.' };
  }
  try {
    const compressed = await compressImageFile(rawFile, {
      maxWidth: 1280,
      maxHeight: 960,
      squareCover: false,
    });
    const ext = compressed.type === 'image/webp' ? 'webp' : 'jpg';
    const filename = `sheet-photo-${Date.now()}.${ext}`;

    const uploadRes = await zb.storage.upload(`sheet-photos/${filename}`, compressed, {
      folder: '/sheet-photos',
      filename,
      mimeType: compressed.type,
      optimize: {
        maxWidth: 1280,
        quality: 82,
        format: 'webp',
      },
    });

    if (uploadRes.error || !uploadRes.data) {
      return {
        ok: false,
        error: uploadRes.error ?? 'Impossible d’envoyer la photo de la fiche.',
      };
    }

    const fileId = uploadRes.data.id;
    const optimizedUrl = zb.storage.getImageUrl(fileId, {
      width: 960,
      fit: 'inside',
      quality: 82,
      format: 'auto',
    });

    if (previousFileId && previousFileId !== fileId) {
      void zb.storage.delete(previousFileId).catch(() => undefined);
    }

    return { ok: true, data: { url: optimizedUrl, fileId } };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Erreur lors du traitement de la photo.',
    };
  }
}
