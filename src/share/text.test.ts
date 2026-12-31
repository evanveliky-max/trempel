import { expect, test } from 'vitest';
import type { Product } from '../domain/types';
import { outfitText } from './text';

const product = (name: string, shopName: string, priceCents: number, shopUrl: string | null): Product => ({
  id: name,
  name,
  shopName,
  shopUrl,
  priceCents,
  category: 'tops',
  color: 'white',
  audiences: [],
  seasons: [],
  image: { url: '', ratio: 1 },
});

test('a title, each item with its link, the total and the address of the app', () => {
  const text = outfitText('My outfit on Trempel', [product('Aaron t-shirt', 'Thinking MU', 3990, 'https://thinkingmu.com/aaron'), product('Gym Hi', 'Redcast Heritage', 18500, 'https://redcastheritage.com/gym')], {
    locale: 'en',
    appUrl: 'https://example.com/trempel/',
  });
  expect(text).toBe(
    [
      'My outfit on Trempel',
      '',
      'Thinking MU · Aaron t-shirt · €39.90',
      'https://thinkingmu.com/aaron',
      '',
      'Redcast Heritage · Gym Hi · €185',
      'https://redcastheritage.com/gym',
      '',
      'Total €224.90',
      'https://example.com/trempel/',
    ].join('\n'),
  );
});

test('an item without a web address keeps its line, without a link', () => {
  const text = outfitText('Look', [product('Coat', 'Shop', 10000, null), product('Hat', 'Shop', 2000, 'javascript:alert(1)')], { locale: 'en', appUrl: 'https://example.com/' });
  expect(text).toContain('Shop · Coat · €100\n\nShop · Hat · €20\n\nTotal €120');
  expect(text).not.toContain('javascript');
});
