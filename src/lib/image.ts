export const MAX_IMAGE_DIMENSION = 1200;
export const JPEG_QUALITY = 0.7;
export const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

/** Scale (w, h) so the longest side is at most `max`, preserving aspect ratio. */
export function scaleDimensions(width: number, height: number, max = MAX_IMAGE_DIMENSION) {
  const longest = Math.max(width, height);
  if (longest <= max) return { width, height };
  const f = max / longest;
  return { width: Math.round(width * f), height: Math.round(height * f) };
}

/** Approximate decoded byte size of a base64 data URL. */
export function dataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] ?? '';
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

export class ImageTooLargeError extends Error {
  constructor(public bytes: number) {
    super('Image is still larger than 1.5 MB after compression. Please use a smaller or clearer photo.');
    this.name = 'ImageTooLargeError';
  }
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file couldn't be read as an image. Please upload a JPG or PNG photo."));
    };
    img.src = url;
  });
}

/** Compress a prescription photo to a JPEG data URL (max 1200 px, quality 0.7, ≤ 1.5 MB). */
export async function compressImage(file: File): Promise<{ dataUrl: string; bytes: number }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please upload an image file (JPG or PNG). For a PDF, take a photo or screenshot of it.');
  }
  const img = await loadImage(file);
  const { width, height } = scaleDimensions(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image compression is not supported in this browser.');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  const bytes = dataUrlBytes(dataUrl);
  if (bytes > MAX_IMAGE_BYTES) throw new ImageTooLargeError(bytes);
  return { dataUrl, bytes };
}
