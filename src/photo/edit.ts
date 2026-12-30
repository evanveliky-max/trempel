import type { Crop } from './crop';
import { newCanvas, toBlob } from './image';

type Picture = HTMLCanvasElement | HTMLImageElement;

const sizeOf = (p: Picture) => (p instanceof HTMLImageElement ? { w: p.naturalWidth, h: p.naturalHeight } : { w: p.width, h: p.height });

/** A copy of the picture to work on. */
export function copy(picture: Picture): HTMLCanvasElement {
  const { w, h } = sizeOf(picture);
  const { canvas, ctx } = newCanvas(w, h);
  ctx.drawImage(picture, 0, 0);
  return canvas;
}

/** The picture turned a quarter to the right. Each pixel moves whole, nothing is blurred. */
export function turn(picture: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas(picture.height, picture.width);
  ctx.setTransform(0, 1, -1, 0, picture.height, 0);
  ctx.drawImage(picture, 0, 0);
  return canvas;
}

/** The picture mirrored left to right. */
export function mirror(picture: HTMLCanvasElement): HTMLCanvasElement {
  const { canvas, ctx } = newCanvas(picture.width, picture.height);
  ctx.setTransform(-1, 0, 0, 1, picture.width, 0);
  ctx.drawImage(picture, 0, 0);
  return canvas;
}

/** The part in the frame, as a JPEG like the ones processPhoto makes. */
export async function cut(picture: HTMLCanvasElement, crop: Crop): Promise<Blob> {
  const x = Math.round(crop.x * picture.width);
  const y = Math.round(crop.y * picture.height);
  const w = Math.max(1, Math.round(crop.w * picture.width));
  const h = Math.max(1, Math.round(crop.h * picture.height));
  const { canvas, ctx } = newCanvas(w, h);
  ctx.drawImage(picture, x, y, w, h, 0, 0, w, h);
  return toBlob(canvas, 'image/jpeg', 0.9);
}
