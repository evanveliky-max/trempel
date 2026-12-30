import type { Category, Product } from '../../domain/types';
import { isPhoto } from '../../ui/flatLay';
import { loadImage, newCanvas, toBlob } from '../../photo/image';
import { silhouette } from '../../photo/silhouette';

export type ComposeFn = (photo: Blob, products: Product[]) => Promise<Blob>;

/** Frame of the drawn people. The clothes are drawn in the same coordinates, so they fit without guessing. */
const FRAME = { x: 50, w: 220, h: 624 };
/** Lowest point of the feet. */
const FLOOR = 620;

/** Left edge, top edge and width inside the frame. Shoes stand on the floor, their top follows from that. */
type Place = [x: number, y: number | 'floor', width: number];
const BY_CATEGORY: Record<Category, Place> = {
  tops: [84, 54, 152],
  bottoms: [104, 202, 112],
  dresses: [76, 54, 168],
  outerwear: [84, 54, 152],
  shoes: [114, 'floor', 92],
  accessories: [186, 306, 60],
};
const BY_ID: Record<string, Place> = {
  'pleated-skirt': [84, 176, 152],
  'wine-scarf': [116, 96, 88],
  'leather-belt': [114, 206, 92],
};
/** What lies under what: a jacket covers a T-shirt. */
const LAYERS: readonly Category[] = ['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories'];

/** A photo as it is, or a drawing without its clothes hanger. */
async function loadProduct(product: Product): Promise<HTMLImageElement> {
  const { image } = product;
  if (isPhoto(product)) return loadImage(await (await fetch(image.url)).blob());
  const svg = await (await fetch(image.url)).text();
  // Its colour and width are the same in every drawing. The build may change the quotes.
  const bare = svg.replace(/stroke=["']#430b1a["'] stroke-width=["']5["']/, '');
  return loadImage(new Blob([bare], { type: 'image/svg+xml' }));
}

/** A stand-in for the AI: lays the product drawings over the photo, as if a person stood in its middle, full length. */
export const compose: ComposeFn = async (photo, products) => {
  const layers = [...products].sort((a, b) => LAYERS.indexOf(a.category) - LAYERS.indexOf(b.category));
  const [person, ...pictures] = await Promise.all([silhouette(photo).then(loadImage), ...layers.map(loadProduct)]);
  const { naturalWidth: w, naturalHeight: h } = person!;
  const { canvas, ctx } = newCanvas(w, h);
  ctx.drawImage(person!, 0, 0, w, h);

  // Photos of shops have a background. On the body they would hide the person, so they stand in a column at the side.
  const photos = pictures.filter((_, i) => isPhoto(layers[i]!));
  const gap = h * 0.015;
  const side = Math.min((h - gap) / Math.max(photos.length, 4) - gap, w * 0.3);
  photos.forEach((picture, i) => {
    const width = side * Math.min(1, picture.naturalWidth / picture.naturalHeight);
    ctx.drawImage(picture, w - gap - width, gap + i * (side + gap), width, (width * picture.naturalHeight) / picture.naturalWidth);
  });

  const scale = Math.min(w / FRAME.w, h / FRAME.h);
  ctx.translate((w - FRAME.w * scale) / 2, (h - FRAME.h * scale) / 2);
  ctx.scale(scale, scale);
  layers.forEach((p, i) => {
    if (isPhoto(p)) return;
    const [x, y, width] = BY_ID[p.id] ?? BY_CATEGORY[p.category];
    const height = width / p.image.ratio;
    ctx.drawImage(pictures[i]!, x - FRAME.x, y === 'floor' ? FLOOR - height : y, width, height);
  });

  return toBlob(canvas, photo.type === 'image/jpeg' ? 'image/jpeg' : 'image/png', 0.9);
};
