import { expect, test } from 'vitest';
import { cardSize, codePlace, contain, photoSlots } from './layout';

test('cards of version 1 keep their places, people have them in their photos', () => {
  expect(cardSize(1)).toEqual({ w: 330, h: 532 });
  expect(codePlace(1)).toEqual({ x: 31, y: 371, size: 130 });
  expect(photoSlots(1, 1)).toEqual([{ x: 22, y: 102, w: 137, h: 218 }]);
  expect(photoSlots(2, 1)).toEqual([
    { x: 22, y: 102, w: 137, h: 218 },
    { x: 171, y: 102, w: 137, h: 218 },
  ]);
});

test('and so do cards of version 2', () => {
  expect(cardSize(2)).toEqual({ w: 330, h: 593 });
  expect(codePlace(2)).toEqual({ x: 31, y: 435, size: 130 });
  expect(photoSlots(1, 2)).toEqual([{ x: 96.5, y: 166, w: 137, h: 218 }]);
  expect(photoSlots(2, 2)).toEqual([
    { x: 22, y: 166, w: 137, h: 218 },
    { x: 171, y: 166, w: 137, h: 218 },
  ]);
});

test.each([1, 2, 3, 4, 5, 6])('%i photos: on the card, above the code, not over each other', (count) => {
  const slots = photoSlots(count, 2);
  expect(slots).toHaveLength(count);
  slots.forEach((a, i) => {
    expect(a.x).toBeGreaterThanOrEqual(22);
    expect(a.x + a.w).toBeLessThanOrEqual(cardSize(2).w - 22);
    expect(a.y + a.h + 18).toBeLessThanOrEqual(codePlace(2).y - 9); // the name is below
    for (const b of slots.slice(i + 1)) expect(a.x + a.w <= b.x || a.y + a.h + 18 <= b.y).toBe(true);
  });
});

test('a photo is seen whole in the middle of its place', () => {
  expect(contain(0.5, { x: 10, y: 10, w: 100, h: 100 })).toEqual({ x: 35, y: 10, w: 50, h: 100 });
  expect(contain(2, { x: 10, y: 10, w: 100, h: 100 })).toEqual({ x: 10, y: 35, w: 100, h: 50 });
});
