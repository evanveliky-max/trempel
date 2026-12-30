import { expect, test } from 'vitest';
import { CARD_SIZE, contain, photoSlots, QR } from './layout';

test('one or two people have the places of the design', () => {
  expect(photoSlots(1)).toEqual([{ x: 22, y: 102, w: 137, h: 218 }]);
  expect(photoSlots(2)).toEqual([
    { x: 22, y: 102, w: 137, h: 218 },
    { x: 171, y: 102, w: 137, h: 218 },
  ]);
});

test.each([1, 2, 3, 4, 5, 6])('%i photos: on the card, above the code, not over each other', (count) => {
  const slots = photoSlots(count);
  expect(slots).toHaveLength(count);
  slots.forEach((a, i) => {
    expect(a.x).toBeGreaterThanOrEqual(22);
    expect(a.x + a.w).toBeLessThanOrEqual(CARD_SIZE.w - 22);
    expect(a.y + a.h + 18).toBeLessThanOrEqual(QR.y - 9); // the name is below
    for (const b of slots.slice(i + 1)) expect(a.x + a.w <= b.x || a.y + a.h + 18 <= b.y).toBe(true);
  });
});

test('a photo is seen whole in the middle of its place', () => {
  expect(contain(0.5, { x: 10, y: 10, w: 100, h: 100 })).toEqual({ x: 35, y: 10, w: 50, h: 100 });
  expect(contain(2, { x: 10, y: 10, w: 100, h: 100 })).toEqual({ x: 10, y: 35, w: 100, h: 50 });
});
