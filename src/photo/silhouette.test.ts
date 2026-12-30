import { expect, test } from 'vitest';
import you from '../assets/figures/you.svg?raw';
import alex from '../assets/figures/alex.svg?raw';
import { silhouette } from './silhouette';

test.each([you, alex])('a drawn person has one colour only', async (svg) => {
  const text = await (await silhouette(new Blob([svg], { type: 'image/svg+xml' }))).text();
  expect(new Set(text.match(/#[0-9a-f]{3,8}/gi))).toEqual(new Set(['#aaafab']));
  expect(text).toContain('fill="none"');
});

test('a real photo stays as it is', async () => {
  const photo = new Blob(['me'], { type: 'image/jpeg' });
  expect(await silhouette(photo)).toBe(photo);
});
