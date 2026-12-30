import { describe, expect, test } from 'vitest';
import { dragCorner, dragFrame, flipCrop, FULL, isFull, turnCrop, type Crop } from './crop';

const near = (crop: Crop, expected: Crop) => {
  for (const key of ['x', 'y', 'w', 'h'] as const) expect(crop[key]).toBeCloseTo(expected[key]);
};

describe('dragCorner', () => {
  test('moves only the corner that is dragged, the opposite one stays', () => {
    near(dragCorner(FULL, 'nw', 0.2, 0.1, 0.1, 0.1), { x: 0.2, y: 0.1, w: 0.8, h: 0.9 });
    near(dragCorner(FULL, 'se', -0.3, -0.2, 0.1, 0.1), { x: 0, y: 0, w: 0.7, h: 0.8 });
    near(dragCorner(FULL, 'ne', -0.25, 0.5, 0.1, 0.1), { x: 0, y: 0.5, w: 0.75, h: 0.5 });
    near(dragCorner(FULL, 'sw', 0.4, -0.4, 0.1, 0.1), { x: 0.4, y: 0, w: 0.6, h: 0.6 });
  });

  test('stays inside the picture', () => {
    near(dragCorner({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 'nw', -1, -1, 0.1, 0.1), { x: 0, y: 0, w: 0.7, h: 0.7 });
    near(dragCorner({ x: 0.2, y: 0.2, w: 0.5, h: 0.5 }, 'se', 1, 1, 0.1, 0.1), { x: 0.2, y: 0.2, w: 0.8, h: 0.8 });
  });

  test('never gets smaller than the least size, and never turns inside out', () => {
    near(dragCorner(FULL, 'nw', 2, 2, 0.2, 0.3), { x: 0.8, y: 0.7, w: 0.2, h: 0.3 });
    near(dragCorner(FULL, 'se', -2, -2, 0.2, 0.3), { x: 0, y: 0, w: 0.2, h: 0.3 });
  });
});

describe('dragFrame', () => {
  test('moves the frame without changing its size', () => {
    near(dragFrame({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 0.2, 0.3), { x: 0.3, y: 0.4, w: 0.5, h: 0.5 });
  });

  test('stops at the edges', () => {
    near(dragFrame({ x: 0.1, y: 0.1, w: 0.5, h: 0.5 }, 1, -1), { x: 0.5, y: 0, w: 0.5, h: 0.5 });
  });
});

test('a quarter turn keeps the same part of the picture in the frame', () => {
  // The top left quarter of the picture is its top right one after a turn to the right.
  near(turnCrop({ x: 0, y: 0, w: 0.5, h: 0.5 }), { x: 0.5, y: 0, w: 0.5, h: 0.5 });
  near(turnCrop({ x: 0.1, y: 0.2, w: 0.3, h: 0.4 }), { x: 0.4, y: 0.1, w: 0.4, h: 0.3 });
  let crop: Crop = { x: 0.1, y: 0.2, w: 0.3, h: 0.4 };
  for (let i = 0; i < 4; i++) crop = turnCrop(crop);
  near(crop, { x: 0.1, y: 0.2, w: 0.3, h: 0.4 });
});

test('a mirror keeps the same part of the picture in the frame', () => {
  near(flipCrop({ x: 0.1, y: 0.2, w: 0.3, h: 0.4 }), { x: 0.6, y: 0.2, w: 0.3, h: 0.4 });
});

test('isFull', () => {
  expect(isFull(FULL)).toBe(true);
  expect(isFull(dragCorner(FULL, 'nw', 0.01, 0, 0.1, 0.1))).toBe(false);
});
