import type { QRCode } from 'jsqr';
import { loadImage, newCanvas, toBlob } from '../photo/image';
import { PhotoError } from '../photo/processPhoto';
import { demoAlexPhoto, demoYouPhoto } from '../state/demo';
import { CardError, decodeCard, type CardData } from './codec';
import { CARD_SIZE, contain, photoSlots, QR, type Rect } from './layout';

/** A code on a small picture is read better when it is enlarged, on a huge one when it is made smaller. */
const WIDTHS = [1485, 990];
const MAX_WIDTH = 2000;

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
  const data = await decodeCard(code.data);
  const place = placeOfCard(image, code, scale);
  const slots = photoSlots(data.photo.length);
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
  for (const width of new Set([Math.min(w, MAX_WIDTH), ...WIDTHS])) {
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

/** Leads from the pixels of the design to those of the picture. */
function placeOfCard({ naturalWidth: w, naturalHeight: h }: HTMLImageElement, { location }: QRCode, scale: number): DOMMatrix {
  const [o, right, down] = [location.topLeftCorner, location.topRightCorner, location.bottomLeftCorner].map((p) => ({ x: p.x / scale, y: p.y / scale }));
  const byCode = new DOMMatrix([
    (right!.x - o!.x) / QR.size,
    (right!.y - o!.y) / QR.size,
    (down!.x - o!.x) / QR.size,
    (down!.y - o!.y) / QR.size,
    o!.x,
    o!.y,
  ]).translate(-QR.x, -QR.y);
  // If the picture is just the card, its edges are more exact than the code. On a screenshot only the code helps.
  const whole = new DOMMatrix([w / CARD_SIZE.w, 0, 0, h / CARD_SIZE.h, 0, 0]);
  const corner = whole.transformPoint({ x: QR.x, y: QR.y });
  const near = 6 * whole.a;
  return Math.abs(corner.x - o!.x) < near && Math.abs(corner.y - o!.y) < near && Math.abs(whole.a / whole.d - 1) < 0.02 ? whole : byCode;
}

function cutOut(image: HTMLImageElement, place: DOMMatrix, rect: Rect): Promise<Blob> {
  // As many pixels as the picture has there.
  const size = Math.hypot(place.a, place.b);
  // Half a pixel of the design stays outside: there the white tile shines through.
  const { x, y, w, h } = { x: rect.x + 0.5, y: rect.y + 0.5, w: rect.w - 1, h: rect.h - 1 };
  const { canvas, ctx } = newCanvas(w * size, h * size);
  ctx.setTransform(new DOMMatrix().scale(size).translate(-x, -y).multiply(place.inverse()));
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0);
  return toBlob(canvas, 'image/jpeg', 0.92);
}
