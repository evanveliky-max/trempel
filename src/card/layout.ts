/** Places on the card, in the pixels of the design. Drawing and cutting out use the same ones. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Cards of version 1 are a price tag, since version 2 a garment bag on a hanger. */
export type CardVersion = 1 | 2;
/** On the bag everything lies this much lower than on the tag: above it are the hook and the shoulders. */
const LOWER = 64;
const lower = (version: CardVersion) => (version === 1 ? 0 : LOWER);

export const cardSize = (version: CardVersion) => ({ w: 330, h: version === 1 ? 532 : 593 });
/** The code itself, without the white box around it. */
export const codePlace = (version: CardVersion) => ({ x: 31, y: 371 + lower(version), size: 130 });
/** Line of the name below a photo, with the gap. */
export const nameLine = (count: number) => (count <= 2 ? { gap: 6, size: 15, height: 20 } : { gap: 4, size: 12, height: 14 });

const LEFT = 22;
/** On the tag. */
const TOP = 102;
const WIDTH = 330 - 2 * LEFT;
/** From the top of the photos to the end of the names. */
const HEIGHT = 244;

/** One or two people as in the design, more in three columns. */
export function photoSlots(count: number, version: CardVersion): Rect[] {
  const start = TOP + lower(version);
  // The bag is the same on both sides, so one person stands in the middle of it.
  if (count === 1 && version !== 1) return [{ x: 96.5, y: start, w: 137, h: 218 }];
  if (count <= 2) return Array.from({ length: count }, (_, i) => ({ x: LEFT + i * 149, y: start, w: 137, h: 218 }));
  const gap = 10;
  const { gap: above, height } = nameLine(count);
  const rows = Math.ceil(count / 3);
  const w = (WIDTH - 2 * gap) / 3;
  const h = rows === 1 ? 140 : (HEIGHT - gap) / 2 - above - height;
  const top = start + (HEIGHT - rows * (h + above + height) - (rows - 1) * gap) / 2;
  return Array.from({ length: count }, (_, i) => ({
    x: LEFT + (i % 3) * (w + gap),
    y: top + Math.floor(i / 3) * (h + above + height + gap),
    w,
    h,
  }));
}

/** The largest place for a picture with this ratio (width / height), in the middle. */
export function contain(ratio: number, { x, y, w, h }: Rect): Rect {
  const width = Math.min(w, h * ratio);
  const height = width / ratio;
  return { x: x + (w - width) / 2, y: y + (h - height) / 2, w: width, h: height };
}
