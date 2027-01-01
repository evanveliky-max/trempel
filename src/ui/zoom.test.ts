import { expect, test } from 'vitest';
import { clampView, MAX_ZOOM, pan, pinch, toggle, WHOLE, type Sizes } from './zoom';

// A box of 400x600 with a picture of 400x500 in it.
const sizes: Sizes = { box: { w: 400, h: 600 }, picture: { w: 400, h: 500 } };

test('the whole picture cannot be moved', () => {
  expect(clampView({ scale: 1, x: 50, y: -30 }, sizes)).toEqual(WHOLE);
});

test('a larger picture moves only until its edge reaches the edge of the box', () => {
  // 2x: 800x1000, 200 to each side, 200 up and down.
  expect(clampView({ scale: 2, x: 500, y: -500 }, sizes)).toEqual({ scale: 2, x: 200, y: -200 });
  expect(clampView({ scale: 2, x: 120, y: 80 }, sizes)).toEqual({ scale: 2, x: 120, y: 80 });
});

test('the scale stays between the whole picture and the largest', () => {
  expect(clampView({ scale: 0.4, x: 0, y: 0 }, sizes).scale).toBe(1);
  expect(clampView({ scale: 9, x: 0, y: 0 }, sizes).scale).toBe(MAX_ZOOM);
});

test('the button zooms in to 2x at the middle, and back to the whole picture from any size', () => {
  expect(toggle(WHOLE)).toEqual({ scale: 2, x: 0, y: 0 });
  expect(toggle({ scale: 3.1, x: 40, y: 10 })).toEqual(WHOLE);
});

test('two fingers apart: the point between them stays under them', () => {
  const start = { a: { x: 50, y: 100 }, b: { x: 150, y: 100 } };
  const now = { a: { x: 0, y: 100 }, b: { x: 200, y: 100 } };
  // Between the fingers: 100 right and 100 down from the middle. Twice as far apart, twice as large.
  const view = pinch(WHOLE, start, now, sizes);
  expect(view.scale).toBe(2);
  expect(view.x).toBe(-100);
  expect(view.y).toBe(-100);
});

test('two fingers together cannot make the picture smaller than whole', () => {
  const view = pinch({ scale: 2, x: 0, y: 0 }, { a: { x: -100, y: 0 }, b: { x: 100, y: 0 } }, { a: { x: -10, y: 0 }, b: { x: 10, y: 0 } }, sizes);
  expect(view).toEqual(WHOLE);
});

test('one finger moves a larger picture, as far as its edge', () => {
  expect(pan({ scale: 2, x: 0, y: 0 }, { x: 10, y: 10 }, { x: 60, y: -20 }, sizes)).toEqual({ scale: 2, x: 50, y: -30 });
  expect(pan({ scale: 2, x: 0, y: 0 }, { x: 0, y: 0 }, { x: 900, y: 0 }, sizes)).toEqual({ scale: 2, x: 200, y: 0 });
});
