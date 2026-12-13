const MAX_SIDE_PX = 560;
const PNG_PREFIX = 'data:image/png;base64,';

const decoded = (png: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('picture did not decode'));
    image.src = `${PNG_PREFIX}${png}`;
  });

export async function downscaled(png: string | null): Promise<string | null> {
  if (png === null) {
    return null;
  }
  try {
    const image = await decoded(png);
    const scale = Math.min(1, MAX_SIDE_PX / Math.max(image.naturalWidth, image.naturalHeight));
    if (scale === 1) {
      return png;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);

    return canvas.toDataURL('image/png').slice(PNG_PREFIX.length);
  } catch {
    return null;
  }
}
