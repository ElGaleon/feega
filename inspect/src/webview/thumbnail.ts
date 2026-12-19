export const THUMB_WIDTH = 400;

const THUMB_QUALITY = 0.7;
const JPEG_MIME = 'image/jpeg';
const DATA_URL_PREFIX = 'data:image/jpeg;base64,';

export function thumbSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, THUMB_WIDTH / width);

  return { width: Math.round(width * scale), height: Math.max(1, Math.round(height * scale)) };
}

function loaded(png: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('thumbnail: picture unreadable'));
    image.src = `data:image/png;base64,${png}`;
  });
}

export async function shrink(png: string): Promise<string | null> {
  const image = await loaded(png).catch(() => null);
  if (!image) {
    return null;
  }

  const canvas = document.createElement('canvas');
  Object.assign(canvas, thumbSize(image.naturalWidth, image.naturalHeight));
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);

  const url = canvas.toDataURL(JPEG_MIME, THUMB_QUALITY);

  return url.startsWith(DATA_URL_PREFIX) ? url.slice(DATA_URL_PREFIX.length) : null;
}
