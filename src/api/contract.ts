import type { Audience, Filters, Outfit, Product, Style } from '../domain/types';

export type StylistStep = 1 | 2 | 3 | 4;
export type StylistEvent =
  | { type: 'step'; step: StylistStep; status: 'active' | 'done'; detail: string | null; swatches: string[] }
  | { type: 'outfits'; outfits: Outfit[] };

/**
 * Everything the app asks a backend for. Screens use only this, through useApi().
 * Every method stops with an AbortError when the signal fires, and fails with an ApiError otherwise.
 */
export interface TrempelApi {
  /** audience null: all collections. Disliked outfits come last. */
  getFeed(q: { locale: string; audience: Audience | null; dislikedIds: string[] }, s?: AbortSignal): Promise<Outfit[]>;
  searchProducts(q: { locale: string; text: string; filters: Filters }, s?: AbortSignal): Promise<{ items: Product[]; total: number }>;
  /** Keeps the order of the ids. Unknown ids are left out. */
  getByIds(q: { locale: string; productIds: string[]; outfitIds: string[] }, s?: AbortSignal): Promise<{ products: Product[]; outfits: Outfit[] }>;
  /**
   * Steps as they happen, then the outfits to choose from, the best first, each with its own id. text: the request, and below it, each on a new line, what was added before the answer.
   * previousProductIds: the outfit that this text wants changed.
   */
  askStylist(q: { locale: string; text: string; style: Style; previousProductIds: string[] }, s?: AbortSignal): AsyncIterable<StylistEvent>;
  /** What could replace a product. The product itself is first. keepIds: the rest of the outfit. */
  getAlternatives(q: { locale: string; productId: string; keepIds: string[] }, s?: AbortSignal): Promise<Product[]>;
  /** The only method that receives a photo. The backend must not keep it: the app promises that to people. */
  createTryOn(q: { photo: Blob; productIds: string[] }, s?: AbortSignal): Promise<{ image: Blob }>;
}
