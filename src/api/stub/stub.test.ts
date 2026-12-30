import { expect, test, vi } from 'vitest';
import youFigure from '../../assets/figures/you.svg?raw';
import blazerWine from '../../assets/figures/you-blazer-wine.svg?raw';
import { EMPTY_FILTERS } from '../../domain/filters';
import { EMPTY_STYLE } from '../../domain/people';
import { totalCents } from '../../domain/picks';
import type { Outfit } from '../../domain/types';
import { stubOptions } from '../client';
import { createStubApi } from './index';

const compose = vi.fn(async () => new Blob(['composed'], { type: 'image/png' }));
const make = () => createStubApi({ delayMs: 0, fail: 'none', compose });
const api = make();
const ids = (list: { id: string }[]) => list.map((x) => x.id);
const euros = (o: Outfit) => totalCents(o.products) / 100;
async function ask(a: ReturnType<typeof make>, text: string, previousProductIds: string[] = []): Promise<Outfit> {
  for await (const e of a.askStylist({ locale: 'en', text, style: EMPTY_STYLE, previousProductIds })) if (e.type === 'outfits') return e.outfits[0]!;
  throw new Error('no outfit');
}

test('catalog', async () => {
  const search = (text: string) => api.searchProducts({ locale: 'en', text, filters: EMPTY_FILTERS });
  expect((await search('')).total).toBe(21);
  expect(ids((await search('')).items).slice(0, 6)).toEqual(['navy-blazer', 'striped-knit', 'blue-jeans', 'green-coat', 'blue-shirt', 'white-sneakers']);
  expect(ids((await search('BLAZ')).items)).toEqual(['navy-blazer']);
  expect(ids((await search('  jeans blue ')).items)).toEqual(['blue-jeans']);
  expect((await search('zzz')).items).toEqual([]);
  const accessories = await api.searchProducts({ locale: 'en', text: '', filters: { ...EMPTY_FILTERS, category: 'accessories' } });
  expect(ids(accessories.items)).toEqual(['canvas-bag', 'wine-scarf', 'leather-belt']);
});

test('feed: totals of the design, disliked last, chosen audience only', async () => {
  const feed = (audience: 'men' | null, dislikedIds: string[] = []) => api.getFeed({ locale: 'en', audience, dislikedIds });
  expect((await feed(null)).map((o) => [o.id, euros(o)])).toEqual([
    ['feed-coat', 71], ['feed-dress', 46], ['feed-stripes', 54], ['feed-denim', 63], ['feed-shirt', 49],
  ]);
  expect((await feed(null, ['feed-coat'])).at(-1)!.id).toBe('feed-coat');
  expect(ids(await feed('men'))).toEqual(['feed-coat', 'feed-shirt']);
});

test('stylist: the three examples have their own outfits, other texts take turns', async () => {
  const a = make();
  const interview = await ask(a, 'Job interview, smart but not stiff, up to €80');
  expect([interview.id, euros(interview), interview.title]).toEqual(['chat-interview', 78, 'Navy blazer, relaxed underneath']);
  expect((await ask(a, 'Warm outfit for a weekend trip')).id).toBe('chat-weekend');
  expect((await ask(a, 'Something that goes with my black jeans')).id).toBe('chat-jeans');
  const other = [await ask(a, 'a'), await ask(a, 'b'), await ask(a, 'c'), await ask(a, 'd')];
  expect(new Set(ids(other)).size).toBe(3);
  expect(other[3]!.id).toBe(other[0]!.id);
});

test('stylist: three outfits to choose from, without the one that is to be changed', async () => {
  const answer = async (previousProductIds: string[]) => {
    for await (const e of make().askStylist({ locale: 'en', text: 'Job interview, up to €80', style: EMPTY_STYLE, previousProductIds }))
      if (e.type === 'outfits') return e.outfits;
    throw new Error('no outfits');
  };
  const all = await answer([]);
  expect(all).toHaveLength(3);
  for (const outfit of all) expect(euros(outfit), outfit.title).toBeLessThanOrEqual(80);
  expect(ids(await answer(ids(all[1]!.products)))).toEqual([all[0]!.id, all[2]!.id]);
});

test('stylist: a follow-up never answers with the same outfit', async () => {
  const a = make();
  let last = await ask(a, 'Job interview');
  for (let i = 0; i < 6; i++) {
    const next = await ask(a, 'no heels', ids(last.products));
    expect(next.id).not.toBe(last.id);
    last = next;
  }
});

test('alternatives of the design', async () => {
  const options = await api.getAlternatives({ locale: 'en', productId: 'wine-trousers', keepIds: ['navy-blazer', 'white-t-shirt', 'brown-loafers'] });
  expect(ids(options)).toEqual(['wine-trousers', 'blue-jeans', 'grey-trousers']);
});

test('try-on: a ready picture for the demo person, otherwise a composed one', async () => {
  const you = new Blob([youFigure], { type: 'image/svg+xml' });
  const set = ['brown-loafers', 'navy-blazer', 'white-t-shirt', 'wine-trousers'];
  expect(await (await api.createTryOn({ photo: you, productIds: set })).image.text()).toBe(blazerWine);
  expect(compose).not.toHaveBeenCalled();
  expect(await (await api.createTryOn({ photo: you, productIds: ['blue-shirt'] })).image.text()).toBe('composed');
  const photo = new Blob(['me'], { type: 'image/jpeg' });
  await api.createTryOn({ photo, productIds: set });
  expect(compose).toHaveBeenLastCalledWith(photo, [expect.objectContaining({ id: 'brown-loafers' }), expect.anything(), expect.anything(), expect.anything()]);
});

test('failures', async () => {
  const q = { photo: new Blob(['me']), productIds: ['blue-jeans'] };
  const feed = { locale: 'en', audience: null, dislikedIds: [] };
  const tryOnFails = createStubApi({ delayMs: 0, fail: 'try-on' });
  await expect(tryOnFails.createTryOn(q)).rejects.toMatchObject({ code: 'failed' });
  expect(await tryOnFails.getFeed(feed)).toHaveLength(5);
  const offline = createStubApi({ delayMs: 0, fail: 'all', compose });
  await expect(offline.getFeed(feed)).rejects.toMatchObject({ code: 'network' });
  await expect(offline.createTryOn(q)).rejects.toMatchObject({ code: 'network' });
  await expect(ask(offline, 'x')).rejects.toMatchObject({ code: 'network' });
});

test('the address chooses the stub', () => {
  expect(stubOptions('')).toEqual({ delayMs: 600, stepMs: 2200, tryOnMs: 1250, fail: 'none' });
  expect(stubOptions('?stub=slow')).toEqual({ delayMs: 3000, fail: 'none' });
  expect(stubOptions('?stub=fast')).toEqual({ delayMs: 0, fail: 'none' });
  expect(stubOptions('?stub=error')).toMatchObject({ fail: 'try-on' });
  expect(stubOptions('?stub=offline')).toMatchObject({ fail: 'all' });
});
