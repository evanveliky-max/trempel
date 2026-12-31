import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

// The photos of the feed are made by `npm run looks` from the originals in design/looks.
const DIR = join(import.meta.dirname, '../../assets/looks');
const files = readdirSync(DIR);

test('the feed has a small WebP for every original', () => {
  const originals = readdirSync(join(import.meta.dirname, '../../../design/looks')).map((f) => f.replace(/\.\w+$/, '.webp'));
  expect(files.sort()).toEqual(originals.sort());
});

// A slow connection must not wait long for the first photo: at 1.6 Mbps, 400 KB take 2 seconds.
test('every photo of the feed is at most 400 KB', () => {
  const big = files.filter((f) => statSync(join(DIR, f)).size > 400 * 1024);
  expect(big).toEqual([]);
});
