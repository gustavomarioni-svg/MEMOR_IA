const MAX_PHOTO_SIDE = 1600;
const MAX_THUMB_SIDE = 480;

export interface ResizedPhotoResult {
  photo: Blob;
  thumb: Blob;
}

function loadImageFromBlob(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("IMAGE_LOAD_FAILED"));
    };
    img.src = url;
  });
}

function renderToCanvasBlob(
  img: HTMLImageElement,
  maxSide: number,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const naturalWidth = img.naturalWidth || img.width;
    const naturalHeight = img.naturalHeight || img.height;

    if (naturalWidth <= 0 || naturalHeight <= 0) {
      reject(new Error("INVALID_IMAGE_DIMENSIONS"));
      return;
    }

    const scale = Math.min(1, maxSide / Math.max(naturalWidth, naturalHeight));
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      reject(new Error("CANVAS_CONTEXT_UNAVAILABLE"));
      return;
    }

    ctx.fillStyle = "#F7F6F2";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("CANVAS_EXPORT_FAILED"));
          return;
        }
        resolve(blob);
      },
      "image/jpeg",
      quality,
    );
  });
}

/**
 * Reescalado 100% local en el dispositivo (nunca sube a ningún servidor).
 * Genera la foto principal (lado mayor <= 1600 px) y su miniatura (<= 480 px).
 */
export async function resizeMemoryPhoto(file: Blob): Promise<ResizedPhotoResult> {
  const img = await loadImageFromBlob(file);
  const [photo, thumb] = await Promise.all([
    renderToCanvasBlob(img, MAX_PHOTO_SIDE, 0.86),
    renderToCanvasBlob(img, MAX_THUMB_SIDE, 0.78),
  ]);
  return { photo, thumb };
}

