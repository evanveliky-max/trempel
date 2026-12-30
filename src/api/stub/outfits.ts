import type { Audience, Outfit, Product } from '../../domain/types';

export interface OutfitText {
  title: string;
  note?: string;
  /** What the stylist says at each of the four steps. */
  steps?: string[];
}

interface Row {
  id: string;
  audience: Audience | null;
  productIds: string[];
}

/** Outfits of AppFeed. */
const FEED: Row[] = [
  {
    id: 'feed-coat',
    audience: 'men',
    productIds: ['green-coat', 'striped-knit', 'blue-jeans', 'black-boots'],
  },
  {
    id: 'feed-dress',
    audience: 'women',
    productIds: ['red-wrap-dress', 'black-boots'],
  },
  {
    id: 'feed-stripes',
    audience: 'women',
    productIds: ['blue-striped-knit', 'sand-trousers', 'white-sneakers'],
  },
  {
    id: 'feed-denim',
    audience: 'women',
    productIds: ['denim-jacket', 'pink-roll-neck', 'pleated-skirt', 'white-sneakers'],
  },
  {
    id: 'feed-shirt',
    audience: 'men',
    productIds: ['blue-shirt', 'dark-trousers', 'brown-loafers'],
  },
];

interface ChatRow extends Row {
  /** The example of AppChat that this outfit answers, in lower case. */
  example: string;
  swatches: string[];
  /** Clothes of the other outfits in the same answer. Their ids are <id>-2, <id>-3. */
  others: string[][];
}

export const CHAT: ChatRow[] = [
  {
    id: 'chat-interview',
    example: 'job interview',
    audience: null,
    productIds: ['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'],
    swatches: ['#24327a', '#7a1430', '#fbf6ee'],
    others: [
      ['navy-blazer', 'striped-knit', 'dark-trousers', 'brown-loafers'],
      ['blue-shirt', 'grey-trousers', 'brown-loafers'],
    ],
  },
  {
    id: 'chat-weekend',
    example: 'warm outfit',
    audience: null,
    productIds: ['green-coat', 'striped-knit', 'blue-jeans', 'black-boots'],
    swatches: ['#3f6b52', '#24327a', '#fbf6ee'],
    others: [
      ['denim-jacket', 'pink-roll-neck', 'sand-trousers', 'black-boots'],
      ['green-coat', 'blue-striped-knit', 'dark-trousers', 'white-sneakers'],
    ],
  },
  {
    id: 'chat-jeans',
    example: 'black jeans',
    audience: null,
    productIds: ['denim-jacket', 'white-t-shirt', 'white-sneakers'],
    swatches: ['#4a6fb0', '#fbf6ee', '#24202b'],
    others: [
      ['navy-blazer', 'striped-knit', 'brown-loafers'],
      ['green-coat', 'white-t-shirt', 'black-boots'],
    ],
  },
];

/** All outfits of one answer. */
export const answerOf = ({ id, audience, productIds, others }: ChatRow): Row[] =>
  [productIds, ...others].map((ids, i) => ({ id: i === 0 ? id : `${id}-${i + 1}`, audience, productIds: ids }));

export function buildOutfits(products: Product[], texts: Record<string, OutfitText>): { feed: Outfit[]; chat: Outfit[] } {
  const build = ({ id, audience, productIds }: Row): Outfit => ({
    id,
    title: texts[id]!.title,
    note: texts[id]!.note ?? null,
    audience,
    products: productIds.map((p) => products.find((x) => x.id === p)!),
  });
  return { feed: FEED.map(build), chat: CHAT.flatMap((row) => answerOf(row).map(build)) };
}
