const THUMB_SIZE = 300;

export async function generateThumbnail(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ratio = Math.min(THUMB_SIZE / img.naturalWidth, THUMB_SIZE / img.naturalHeight);
      canvas.width = Math.round(img.naturalWidth * ratio);
      canvas.height = Math.round(img.naturalHeight * ratio);
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.75));
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image'));
    };

    img.src = url;
  });
}

export function applyEditsToCanvas(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement,
  edits: {
    exposure?: number;
    contrast?: number;
    saturation?: number;
    brightness?: number;
    temperature?: number;
    sharpness?: number;
    rotation?: number;
    flipH?: boolean;
    flipV?: boolean;
  }
): void {
  const { width, height } = img;
  const rotation = edits.rotation ?? 0;
  const rotated = rotation === 90 || rotation === 270;

  canvas.width = rotated ? height : width;
  canvas.height = rotated ? width : height;

  const ctx = canvas.getContext('2d')!;
  ctx.save();

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((rotation * Math.PI) / 180);
  if (edits.flipH) ctx.scale(-1, 1);
  if (edits.flipV) ctx.scale(1, -1);
  ctx.drawImage(img, -width / 2, -height / 2);
  ctx.restore();

  const exposure = edits.exposure ?? 0;
  const contrast = edits.contrast ?? 0;
  const saturation = edits.saturation ?? 0;
  const brightness = edits.brightness ?? 0;

  const brightnessVal = 1 + (brightness + exposure) / 100;
  const contrastVal = 1 + contrast / 100;
  const saturateVal = 1 + saturation / 100;

  canvas.style.filter = [
    `brightness(${brightnessVal})`,
    `contrast(${contrastVal})`,
    `saturate(${saturateVal})`,
  ].join(' ');
}

export async function exportEditedPhoto(
  originalFile: File,
  edits: {
    exposure?: number;
    contrast?: number;
    saturation?: number;
    brightness?: number;
    temperature?: number;
    rotation?: number;
    flipH?: boolean;
    flipV?: boolean;
    crop?: { x: number; y: number; width: number; height: number };
  },
  format: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/jpeg',
  quality = 0.92
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(originalFile);

    img.onload = () => {
      const canvas = document.createElement('canvas');
      const rotation = edits.rotation ?? 0;
      const rotated = rotation === 90 || rotation === 270;

      let srcX = 0, srcY = 0, srcW = img.naturalWidth, srcH = img.naturalHeight;
      if (edits.crop) {
        srcX = edits.crop.x;
        srcY = edits.crop.y;
        srcW = edits.crop.width;
        srcH = edits.crop.height;
      }

      canvas.width = rotated ? srcH : srcW;
      canvas.height = rotated ? srcW : srcH;

      const ctx = canvas.getContext('2d')!;
      ctx.save();
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      if (edits.flipH) ctx.scale(-1, 1);
      if (edits.flipV) ctx.scale(1, -1);
      ctx.drawImage(img, srcX, srcY, srcW, srcH, -srcW / 2, -srcH / 2, srcW, srcH);
      ctx.restore();

      URL.revokeObjectURL(url);
      canvas.toBlob(blob => {
        if (blob) resolve(blob);
        else reject(new Error('Export failed'));
      }, format, quality);
    };

    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Load failed')); };
    img.src = url;
  });
}
