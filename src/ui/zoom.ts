/** How a picture is zoomed: its scale around the middle of the box, then moved by x and y pixels. */
export interface View {
  scale: number;
  x: number;
  y: number;
}

interface Size {
  w: number;
  h: number;
}

/** The box, and the whole picture as it lies in it. */
export interface Sizes {
  box: Size;
  picture: Size;
}

/** A point in pixels from the middle of the box. */
export interface Point {
  x: number;
  y: number;
}

export const WHOLE: View = { scale: 1, x: 0, y: 0 };
export const MAX_ZOOM = 4;
/** What the zoom button gives. */
const BUTTON_ZOOM = 2;

const within = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));

/** Scale between whole and MAX_ZOOM; a picture larger than the box moves only until its edge reaches the edge of the box. */
export function clampView({ scale, x, y }: View, { box, picture }: Sizes): View {
  const s = Math.min(MAX_ZOOM, Math.max(1, scale));
  const room = (side: number, boxSide: number) => Math.max(0, (side * s - boxSide) / 2);
  // "+ 0": no -0, which would only confuse a comparison.
  return { scale: s, x: within(x, room(picture.w, box.w)) + 0, y: within(y, room(picture.h, box.h)) + 0 };
}

/** The zoom button: from the whole picture to 2x at the middle, from any zoom back to the whole picture. */
export const toggle = (view: View): View => (view.scale > 1 ? WHOLE : { scale: BUTTON_ZOOM, x: 0, y: 0 });

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Two fingers: counted from where they went down. The point of the picture between them stays between them. */
export function pinch(start: View, from: { a: Point; b: Point }, to: { a: Point; b: Point }, sizes: Sizes): View {
  const scale = Math.min(MAX_ZOOM, Math.max(1, (start.scale * distance(to.a, to.b)) / Math.max(1, distance(from.a, from.b))));
  const m0 = middle(from.a, from.b);
  const m1 = middle(to.a, to.b);
  // The point of the picture under m0, in pixels of the whole picture from its middle.
  const px = (m0.x - start.x) / start.scale;
  const py = (m0.y - start.y) / start.scale;
  return clampView({ scale, x: m1.x - px * scale, y: m1.y - py * scale }, sizes);
}

/** One finger moves the picture, counted from where it went down. */
export const pan = (start: View, from: Point, to: Point, sizes: Sizes): View =>
  clampView({ scale: start.scale, x: start.x + to.x - from.x, y: start.y + to.y - from.y }, sizes);
