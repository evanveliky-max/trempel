import { describe, expect, test } from 'vitest';
import { EMPTY_FILTERS } from '../domain/filters';
import { EMPTY_STYLE } from '../domain/people';
import type { StylistEvent, TrempelApi } from './contract';
import { validated } from './validated';

const photo = () => new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
async function collect(events: AsyncIterable<StylistEvent>) {
  const all: StylistEvent[] = [];
  for await (const e of events) all.push(e);
  return all;
}

/** What every backend must do. The stub passes this today, the real client has to pass the same tests. */
export function runContractTests(name: string, make: () => TrempelApi): void {
  // validated() fails on any answer that does not fit the schema.
  const api = () => validated(make());
  const search = { locale: 'en', text: '', filters: EMPTY_FILTERS };
  const ask = { locale: 'en', text: 'Something warm', style: EMPTY_STYLE, previousProductIds: [] };

  describe(`${name} keeps the contract`, () => {
    test('feed: outfits, each with its products', async () => {
      const feed = await api().getFeed({ locale: 'en', audience: null, dislikedIds: [] });
      expect(feed.length).toBeGreaterThan(0);
      for (const outfit of feed)
        for (const tag of outfit.figure?.tags ?? []) expect(outfit.products.map((p) => p.id)).toContain(tag.productId);
    });

    test('search: total is the number of products', async () => {
      const { items, total } = await api().searchProducts(search);
      expect(total).toBe(items.length);
    });

    test('products and outfits by id: unknown ids are left out, the order stays', async () => {
      const { items } = await api().searchProducts(search);
      const [outfit] = await api().getFeed({ locale: 'en', audience: null, dislikedIds: [] });
      const wanted = [items[2]!.id, items[0]!.id];
      const found = await api().getByIds({ locale: 'en', productIds: [wanted[0]!, 'no-such', wanted[1]!], outfitIds: ['no-such', outfit!.id] });
      expect(found.products.map((p) => p.id)).toEqual(wanted);
      expect(found.outfits.map((o) => o.id)).toEqual([outfit!.id]);
    });

    test('stylist: steps 1 to 4 in order, then the outfit', async () => {
      const events = await collect(api().askStylist(ask));
      const steps = events.flatMap((e) => (e.type === 'step' ? [`${e.step} ${e.status}`] : []));
      expect(steps).toEqual(['1 active', '1 done', '2 active', '2 done', '3 active', '3 done', '4 active', '4 done']);
      expect(events.filter((e) => e.type === 'outfit')).toHaveLength(1);
      expect(events.at(-1)!.type).toBe('outfit');
    });

    test('alternatives: the product itself first, the rest of the outfit never', async () => {
      const { items } = await api().searchProducts(search);
      const product = items.find((p) => items.filter((x) => x.category === p.category).length > 2)!;
      const keep = items.find((p) => p.category === product.category && p !== product)!;
      const options = await api().getAlternatives({ locale: 'en', productId: product.id, keepIds: [keep.id] });
      expect(options[0]!.id).toBe(product.id);
      expect(options.map((p) => p.id)).not.toContain(keep.id);
      expect(new Set(options.map((p) => p.category))).toEqual(new Set([product.category]));
    });

    test('try-on: a picture', async () => {
      const { items } = await api().searchProducts(search);
      const { image } = await api().createTryOn({ photo: photo(), productIds: [items[0]!.id] });
      expect(image.type).toMatch(/^image\//);
      expect(image.size).toBeGreaterThan(0);
    });

    const aborted: [string, (a: TrempelApi, s: AbortSignal) => Promise<unknown>][] = [
      ['getFeed', (a, s) => a.getFeed({ locale: 'en', audience: null, dislikedIds: [] }, s)],
      ['searchProducts', (a, s) => a.searchProducts(search, s)],
      ['getByIds', (a, s) => a.getByIds({ locale: 'en', productIds: [], outfitIds: [] }, s)],
      ['askStylist', (a, s) => collect(a.askStylist(ask, s))],
      ['getAlternatives', (a, s) => a.getAlternatives({ locale: 'en', productId: 'x', keepIds: [] }, s)],
      ['createTryOn', (a, s) => a.createTryOn({ photo: photo(), productIds: [] }, s)],
    ];
    test.each(aborted)('%s can be cancelled', async (_name, call) => {
      const stop = new AbortController();
      const answer = call(api(), stop.signal);
      stop.abort();
      await expect(answer).rejects.toMatchObject({ name: 'AbortError' });
    });
  });
}
