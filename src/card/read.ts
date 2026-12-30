import type { QRCode } from 'jsqr';
import { loadImage, newCanvas, toBlob } from '../photo/image';
import { PhotoError } from '../photo/processPhoto';
import { demoAlexPhoto, demoYouPhoto } from '../state/demo';
import { CardError, decodeCard, type CardData } from './codec';
import { cardSize, codePlace, contain, photoSlots, type CardVersion, type Rect } from './layout';

/** A code on a small picture is read better when it is enlarged, on a huge one when it is made smaller. */
const WIDTHS = [1485, 990];
const MAX_WIDTH = 2000;
/** More takes seconds on a phone, and an iPhone has a limit for a canvas. */
const MAX_PIXELS = 4_000_000;
/** About 3 degrees. The reader itself is wrong by up to 1. */
const MAX_SLANT = 0.05;

export interface FoundCard {
  data: CardData;
  photos: (Blob | null)[];
  /** The chosen picture. */
  picture: File;
}

/** Fails with a CardError, or with a PhotoError when the file is no picture. */
export async function readCard(file: File): Promise<FoundCard> {
  if (file.type && !file.type.startsWith('image/')) throw new PhotoError('not_image');
  const image = await loadImage(file).catch(() => {
    throw new PhotoError('unreadable');
  });
  const { code, scale } = await findCode(image);
  const { version, data } = await decodeCard(code.data);
  const place = placeOfCard(image, code, scale, version);
  const slots = photoSlots(data.photo.length, version);
  const photos = await Promise.all(
    data.photo.map((photo, i) => {
      if (photo === 'none') return null;
      if (photo === 'demo-you') return demoYouPhoto();
      if (photo === 'demo-alex') return demoAlexPhoto();
      return cutOut(image, place, contain(photo.ratio, slots[i]!));
    }),
  );
  return { data, photos, picture: file };
}

async function findCode(image: HTMLImageElement): Promise<{ code: QRCode; scale: number }> {
  const { default: jsQR } = await import('jsqr'); // large, and rarely needed
  const { naturalWidth: w, naturalHeight: h } = image;
  const widest = Math.sqrt((MAX_PIXELS * w) / h);
  for (const width of new Set([Math.min(w, MAX_WIDTH), ...WIDTHS].map((x) => Math.floor(Math.min(x, widest))))) {
    const scale = width / w;
    const { canvas, ctx } = newCanvas(width, h * scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const code = jsQR(data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' });
    if (code?.data) return { code, scale };
  }
  throw new CardError('no_qr');
}

/** Where the card stands in the picture: its corner, and pixels of the picture per pixel of the design. */
interface Place {
  x: number;
  y: number;
  scale: number;
}

/** The card stands upright in a saved picture and on a screenshot. A tilted one was photographed, its photos would be cut askew. */
function placeOfCard({ naturalWidth: w, naturalHeight: h }: HTMLImageElement, { location }: QRCode, scale: number, version: CardVersion): Place {
  const { topLeftCorner: tl, topRightCorner: tr, bottomLeftCorner: bl, bottomRightCorner: br } = location;
  // All four sides together are more exact than one.
  const [left, right] = [(tl.x + bl.x) / 2 / scale, (tr.x + br.x) / 2 / scale];
  const [top, bottom] = [(tl.y + tr.y) / 2 / scale, (bl.y + br.y) / 2 / scale];
  const size = (right - left + bottom - top) / 2;
  const slant = Math.max(Math.abs(tr.y - tl.y), Math.abs(br.y - bl.y), Math.abs(bl.x - tl.x), Math.abs(br.x - tr.x)) / scale;
  if (size <= 0 || slant > size * MAX_SLANT) throw new CardError('damaged');

  // If the picture is just the card, its edges are more exact than the code.
  const [card, place] = [cardSize(version), codePlace(version)];
  const whole = w / card.w;
  const near = (a: number, b: number) => Math.abs(a - b) < 6 * whole;
  if (Math.abs(h / card.h / whole - 1) < 0.02 && near(left, place.x * whole) && near(top, place.y * whole)) return { x: 0, y: 0, scale: whole };
  const byCode = size / place.size;
  return { x: left - place.x * byCode, y: top - place.y * byCode, scale: byCode };
}

function cutOut(image: HTMLImageElement, { x, y, scale }: Place, rect: Rect): Promise<Blob> {
  // A pixel of the design stays outside: there the white tile shines through.
  const [w, h] = [(rect.w - 2) * scale, (rect.h - 2) * scale];
  const { canvas, ctx } = newCanvas(w, h);
  ctx.drawImage(image, x + (rect.x + 1) * scale, y + (rect.y + 1) * scale, w, h, 0, 0, canvas.width, canvas.height);
  return toBlob(canvas, 'image/jpeg', 0.92);
}
