/** The part of a picture that is kept, in parts of its width and height. */
export interface Crop {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type Corner = 'nw' | 'ne' | 'sw' | 'se';

export const FULL: Crop = { x: 0, y: 0, w: 1, h: 1 };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Moves one corner, the opposite one stays. The frame keeps inside the picture and at least minW by minH. */
export function dragCorner(crop: Crop, corner: Corner, dx: number, dy: number, minW: number, minH: number): Crop {
  let left = crop.x;
  let top = crop.y;
  let right = crop.x + crop.w;
  let bottom = crop.y + crop.h;
  if (corner[1] === 'w') left = clamp(left + dx, 0, right - minW);
  else right = clamp(right + dx, left + minW, 1);
  if (corner[0] === 'n') top = clamp(top + dy, 0, bottom - minH);
  else bottom = clamp(bottom + dy, top + minH, 1);
  return { x: left, y: top, w: right - left, h: bottom - top };
}

/** Moves the whole frame, it stops at the edges. */
export const dragFrame = (crop: Crop, dx: number, dy: number): Crop => ({
  ...crop,
  x: clamp(crop.x + dx, 0, 1 - crop.w),
  y: clamp(crop.y + dy, 0, 1 - crop.h),
});

/** The same part of the picture after it is turned a quarter to the right. */
export const turnCrop = ({ x, y, w, h }: Crop): Crop => ({ x: 1 - y - h, y: x, w: h, h: w });

/** The same part of the picture after it is mirrored left to right. */
export const flipCrop = (crop: Crop): Crop => ({ ...crop, x: 1 - crop.x - crop.w });

const EPSILON = 1e-6;
export const isFull = ({ x, y, w, h }: Crop) => x < EPSILON && y < EPSILON && w > 1 - EPSILON && h > 1 - EPSILON;
