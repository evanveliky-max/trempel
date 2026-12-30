import youFigure from '../../assets/figures/you.svg?raw';
import blazerGrey from '../../assets/figures/you-blazer-grey.svg?raw';
import blazerJeans from '../../assets/figures/you-blazer-jeans.svg?raw';
import blazerWine from '../../assets/figures/you-blazer-wine.svg?raw';
import greenCoat from '../../assets/figures/you-green-coat.svg?raw';
import { applyFilters } from '../../domain/filters';
import { sameIds } from '../../domain/picks';
import type { StylistStep, TrempelApi } from '../contract';
import { ApiError } from '../errors';
import { compose as composeInBrowser, type ComposeFn } from './compose';
import en from './content/en.json';
import { answerOf, buildOutfits, CHAT, type OutfitText } from './outfits';
import { buildDrawnProducts } from './products';
import { shopProducts } from './shopProducts';

export interface StubOptions {
  /** How long an answer takes. */
  delayMs: number;
  /** One step of the stylist, if not delayMs. */
  stepMs?: number;
  tryOnMs?: number;
  fail: 'none' | 'try-on' | 'all';
  /** Unit tests have no canvas and put their own here. */
  compose?: ComposeFn;
}

interface Content {
  products: Record<string, string>;
  outfits: Record<string, OutfitText>;
}
/** A language without content gets English, like the texts of the app. */
const CONTENT: Record<string, Content> = { en };

function catalogOf(locale: string) {
  const content = CONTENT[locale] ?? CONTENT.en!;
  const known = [...shopProducts, ...buildDrawnProducts(content.products)];
  // known: also the drawings, which are only for what people saved earlier.
  return { products: shopProducts, known, texts: content.outfits, ...buildOutfits(known, content.outfits) };
}

/** Finished pictures exist only for the demo person in these clothes. */
const READY: [string[], string][] = [
  [['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'], blazerWine],
  [['navy-blazer', 'white-t-shirt', 'blue-jeans', 'brown-loafers'], blazerJeans],
  [['navy-blazer', 'white-t-shirt', 'grey-trousers', 'brown-loafers'], blazerGrey],
  [['green-coat', 'striped-knit', 'blue-jeans', 'black-boots'], greenCoat],
];

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const abort = () => {
      clearTimeout(timer);
      reject(signal!.reason as Error);
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', abort);
      resolve();
    }, ms);
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
  });

const MAX_ALTERNATIVES = 3;

/** Stands in for the backend: fixed data, invented delays, no understanding of the text it gets. */
export function createStubApi({ delayMs, stepMs = delayMs, tryOnMs = delayMs, fail, compose = composeInBrowser }: StubOptions): TrempelApi {
  const answer = async (signal?: AbortSignal, ms = delayMs) => {
    await wait(ms, signal);
    if (fail === 'all') throw new ApiError('network', 'Stub: offline');
  };
  let turn = 0;

  return {
    async getFeed({ locale, audience, dislikedIds }, signal) {
      await answer(signal);
      const feed = catalogOf(locale).feed.filter((o) => !audience || o.audience === audience);
      const disliked = (o: { id: string }) => dislikedIds.includes(o.id);
      return [...feed.filter((o) => !disliked(o)), ...feed.filter(disliked)];
    },

    async searchProducts({ locale, text, filters }, signal) {
      await answer(signal);
      const words = text.toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
      const items = applyFilters(catalogOf(locale).products, filters).filter((p) => {
        const name = p.name.toLocaleLowerCase(locale);
        return words.every((w) => name.includes(w));
      });
      return { items, total: items.length };
    },

    async getByIds({ locale, productIds, outfitIds }, signal) {
      await answer(signal);
      const { known, feed, drawn, chat } = catalogOf(locale);
      const outfits = [...feed, ...drawn, ...chat];
      return {
        products: productIds.flatMap((id) => known.find((p) => p.id === id) ?? []),
        outfits: outfitIds.flatMap((id) => outfits.find((o) => o.id === id) ?? []),
      };
    },

    async *askStylist({ locale, text, previousProductIds }, signal) {
      const asked = text.toLowerCase();
      let row = CHAT.find((o) => asked.includes(o.example));
      while (!row) {
        const next = CHAT[turn++ % CHAT.length]!;
        if (!sameIds(next.productIds, previousProductIds)) row = next;
      }
      const { chat, texts } = catalogOf(locale);
      for (const step of [1, 2, 3, 4] as StylistStep[]) {
        const event = { type: 'step', step, detail: texts[row.id]!.steps![step - 1]!, swatches: step === 1 ? row.swatches : [] } as const;
        yield { ...event, status: 'active' };
        await answer(signal, stepMs);
        yield { ...event, status: 'done' };
      }
      const ids = answerOf(row).flatMap((o) => (sameIds(o.productIds, previousProductIds) ? [] : o.id));
      yield { type: 'outfits', outfits: chat.filter((o) => ids.includes(o.id)) };
    },

    async getAlternatives({ locale, productId, keepIds }, signal) {
      await answer(signal);
      const { products, known } = catalogOf(locale);
      const product = known.find((p) => p.id === productId);
      if (!product) throw new ApiError('failed', `No product ${productId}`);
      const others = products.filter((p) => p.category === product.category && p !== product && !keepIds.includes(p.id) && p.audiences.some((a) => product.audiences.includes(a)));
      return [product, ...others].slice(0, MAX_ALTERNATIVES);
    },

    async createTryOn({ photo, productIds }, signal) {
      await answer(signal, tryOnMs);
      if (fail === 'try-on') throw new ApiError('failed', 'Stub: try-on error');
      const ready = READY.find(([ids]) => sameIds(ids, productIds));
      if (ready && photo.type === 'image/svg+xml' && (await photo.text()) === youFigure)
        return { image: new Blob([ready[1]], { type: 'image/svg+xml' }) };
      const { known } = catalogOf('en');
      const image = await compose(
        photo,
        productIds.flatMap((id) => known.find((p) => p.id === id) ?? []),
      );
      signal?.throwIfAborted();
      return { image };
    },
  };
}
