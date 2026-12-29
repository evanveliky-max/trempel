import { describe, expect, test } from 'vitest';
import { activeFilters, applyFilters, EMPTY_FILTERS } from './filters';
import { audienceOf, cleanName, EMPTY_STYLE, MAX_NAME } from './people';
import { MAX_PICKS, togglePick, totalCents } from './picks';
import { toggleReaction } from './reactions';
import { contrast, parseRgb, tagColors } from './tagColors';
import { stepTemperature } from './temperature';
import type { Category, Color, Audience, Product, Rgb, Season } from './types';

const item = (id: string, euros: number, category: Category, color: Color, audiences: Audience[], seasons: Season[]): Product => ({
  id, name: id, shopName: '[Shop]', shopUrl: null, priceCents: euros * 100, category, color, audiences, seasons, image: { url: '', ratio: 1 },
});
const all = [
  item('navy-blazer', 29, 'outerwear', 'navy', ['women'], ['spring', 'autumn']),
  item('striped-knit', 12, 'tops', 'white', ['women', 'men'], ['autumn', 'winter']),
  item('blue-jeans', 19, 'bottoms', 'blue', ['women', 'men'], ['spring', 'summer', 'autumn', 'winter']),
  item('green-coat', 24, 'outerwear', 'green', ['men'], ['autumn', 'winter']),
  item('blue-shirt', 14, 'tops', 'blue', ['men'], ['spring', 'summer']),
  item('white-sneakers', 25, 'shoes', 'white', ['women', 'men'], ['spring', 'summer', 'autumn']),
];
const ids = (p: Product[]) => p.map((x) => x.id);

describe('picks', () => {
  test('a sixth item is refused', () => {
    expect(MAX_PICKS).toBe(5);
    expect(togglePick(['a', 'b', 'c', 'd', 'e'], 'f')).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  test('a picked item can be taken out, also when the list is full', () => {
    expect(togglePick(['a', 'b'], 'a')).toEqual(['b']);
    expect(togglePick(['a', 'b', 'c', 'd', 'e'], 'e')).toEqual(['a', 'b', 'c', 'd']);
  });
  test('total', () => {
    expect(totalCents([])).toBe(0);
    expect(totalCents(all.slice(0, 2))).toBe(4100);
  });
});

test('like and dislike exclude each other, a second tap clears', () => {
  expect(toggleReaction({ o: 'like' }, 'o', 'dislike')).toEqual({ o: 'dislike' });
  expect(toggleReaction({ o: 'like', p: 'like' }, 'o', 'like')).toEqual({ p: 'like' });
});

describe('temperature', () => {
  test('the first tap gives 20 either way', () => {
    expect(stepTemperature(null, 1)).toBe(20);
    expect(stepTemperature(null, -1)).toBe(20);
  });
  test('steps by one and stops at the ends', () => {
    expect(stepTemperature(20, 1)).toBe(21);
    expect(stepTemperature(45, 1)).toBe(45);
    expect(stepTemperature(-30, -1)).toBe(-30);
  });
});

describe('filters', () => {
  test('nothing set keeps everything in order', () => expect(applyFilters(all, EMPTY_FILTERS)).toEqual(all));
  test('colours are alternatives', () => {
    expect(ids(applyFilters(all, { ...EMPTY_FILTERS, colors: ['navy', 'green'] }))).toEqual(['navy-blazer', 'green-coat']);
  });
  test('category and season must both fit', () => {
    expect(ids(applyFilters(all, { ...EMPTY_FILTERS, category: 'outerwear', seasons: ['autumn'] }))).toEqual(['navy-blazer', 'green-coat']);
  });
  test('audience', () => {
    expect(ids(applyFilters(all, { ...EMPTY_FILTERS, audience: 'women' }))).not.toContain('green-coat');
  });
  test('price ends are included, crossed prices fit nothing', () => {
    expect(ids(applyFilters(all, { ...EMPTY_FILTERS, minCents: 1200, maxCents: 1400 }))).toEqual(['striped-knit', 'blue-shirt']);
    expect(applyFilters(all, { ...EMPTY_FILTERS, minCents: 3000, maxCents: 1000 })).toEqual([]);
  });
  test('each active filter knows the filters without it', () => {
    const f = { ...EMPTY_FILTERS, category: 'outerwear' as const, seasons: ['autumn' as const, 'winter' as const], maxCents: 5000 };
    const active = activeFilters(f);
    expect(active.map((a) => `${a.key}:${a.value}`)).toEqual(['category:outerwear', 'seasons:autumn', 'seasons:winter', 'maxCents:5000']);
    expect(active[1]!.without).toEqual({ ...f, seasons: ['winter'] });
    expect(active[3]!.without).toEqual({ ...f, maxCents: null });
    expect(activeFilters(EMPTY_FILTERS)).toEqual([]);
  });
});

describe('people', () => {
  test('any and not set both show all collections', () => {
    expect(audienceOf(EMPTY_STYLE)).toBeNull();
    expect(audienceOf({ ...EMPTY_STYLE, shoppingFor: 'any' })).toBeNull();
    expect(audienceOf({ ...EMPTY_STYLE, shoppingFor: 'men' })).toBe('men');
  });
  test('names are at most 24 characters and an emoji is never cut in half', () => {
    expect(MAX_NAME).toBe(24);
    expect(cleanName('x'.repeat(30))).toBe('x'.repeat(24));
    expect(cleanName('👩‍👩‍👧'.repeat(30))).toBe('👩‍👩‍👧'.repeat(3));
  });
});

describe('price tag colours', () => {
  test('same as in the design', () => {
    expect(tagColors([236, 236, 238])).toEqual({ plate: 'rgb(217, 217, 219)', text: 'rgb(87, 87, 88)' });
  });
  test('text is readable on any photo', () => {
    let seed = 7;
    const next = () => (seed = (seed * 48271) % 2147483647) % 256;
    for (let i = 0; i < 200; i++) {
      const bg: Rgb = [next(), next(), next()];
      const { plate, text } = tagColors(bg);
      expect(contrast(parseRgb(plate), parseRgb(text)), `background ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
