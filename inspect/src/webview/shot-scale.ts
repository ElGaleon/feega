const MAX_SIDE_PX = 560;
const PNG_PREFIX = 'data:image/png;base64,';

type Pair = { before: string | null; after: string | null };

const decoded = (png: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = `${PNG_PREFIX}${png}`;
  });

const sideOf = (image: HTMLImageElement | null) => (image ? Math.max(image.naturalWidth, image.naturalHeight) : 0);

function scaledBy(image: HTMLImageElement, scale: number, png: string): string {
  if (scale >= 1) {
    return png;
  }
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas.toDataURL('image/png').slice(PNG_PREFIX.length);
}

export async function downscaledPair({ before, after }: Pair): Promise<Pair> {
  const [first, second] = await Promise.all([before === null ? null : decoded(before), after === null ? null : decoded(after)]);
  const scale = Math.min(1, MAX_SIDE_PX / Math.max(sideOf(first), sideOf(second), 1));
  const side = (png: string | null, image: HTMLImageElement | null) => (png !== null && image ? scaledBy(image, scale, png) : null);

  return { before: side(before, first), after: side(after, second) };
}
