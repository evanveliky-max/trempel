import type { Audience, Outfit, Product } from '../../domain/types';
import { photoOf } from './looks';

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

const FEED: Row[] = [
  { id: 'look-jacket', audience: 'men', productIds: ['tm-daniel-jacket', 'tm-aaron-white', 'tm-david-jeans', 'rh-gym-hi-white'] },
  { id: 'look-dress', audience: 'women', productIds: ['rj-gabin-dress', 'rj-nicoise-ballerinas'] },
  { id: 'look-boots', audience: 'women', productIds: ['tm-amaia-dress', 'rj-carla-boots', 'tm-ona-bag'] },
  { id: 'look-denim', audience: 'women', productIds: ['rj-samir-jacket', 'tm-katha-shirt', 'tm-tori-skirt', 'rj-freestyle-sneakers'] },
  { id: 'look-shirt', audience: 'men', productIds: ['tm-anto-shirt', 'tm-max-pants', 'rh-gym-black'] },
  { id: 'look-olive', audience: 'men', productIds: ['rh-moleskin-jacket', 'rh-merino-pullover', 'tm-david-jeans', 'rh-desert-boots'] },
  { id: 'look-fleece', audience: 'women', productIds: ['tm-sophie-jacket', 'tm-carmen-sweater', 'tm-hedda-jeans', 'rj-freestyle-sneakers'] },
  { id: 'look-navy', audience: 'men', productIds: ['tm-gus-jacket', 'tm-aaron-white', 'tm-damien-pants', 'rh-gym-black'] },
];

/** Outfits of drawings. Not offered any more, only for likes that people saved. */
const DRAWN: Row[] = [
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
    id: 'ask-interview',
    example: 'job interview',
    audience: null,
    productIds: ['rj-jacques-jacket', 'tm-katha-shirt', 'tm-pat-trousers', 'rj-brooklin-loafers'],
    swatches: ['#3a3b3d', '#ffffff', '#2b2d42'],
    others: [
      ['tm-gus-jacket', 'tm-aaron-white', 'tm-damien-pants', 'rh-gym-black'],
      ['tm-gina-dress', 'rj-brooklin-loafers'],
    ],
  },
  {
    id: 'ask-weekend',
    example: 'warm outfit',
    audience: null,
    productIds: ['rh-moleskin-jacket', 'rh-merino-pullover', 'tm-david-jeans', 'rh-desert-boots'],
    swatches: ['#55683c', '#b59a78', '#3f6fa8'],
    others: [
      ['tm-sophie-jacket', 'tm-carmen-sweater', 'tm-hedda-jeans', 'rj-freestyle-sneakers'],
      ['rj-fernand-coat', 'rj-galina-sweater', 'rj-jerry-pants', 'rj-carla-boots'],
    ],
  },
  {
    id: 'ask-jeans',
    example: 'black jeans',
    audience: null,
    productIds: ['rh-type2-jacket', 'tm-aaron-white', 'rh-gym-hi-white'],
    swatches: ['#2f3a52', '#ffffff', '#24202b'],
    others: [
      ['rj-jacques-jacket', 'tm-rumy-cardigan', 'rj-brooklin-loafers'],
      ['tm-daniel-jacket', 'tm-aaron-navy', 'rh-gym-black'],
    ],
  },
];

/** All outfits of one answer. */
export const answerOf = ({ id, audience, productIds, others }: ChatRow): Row[] =>
  [productIds, ...others].map((ids, i) => ({ id: i === 0 ? id : `${id}-${i + 1}`, audience, productIds: ids }));

export function buildOutfits(products: Product[], texts: Record<string, OutfitText>): { feed: Outfit[]; drawn: Outfit[]; chat: Outfit[] } {
  const build = ({ id, audience, productIds }: Row): Outfit => ({
    id,
    title: texts[id]!.title,
    note: texts[id]!.note ?? null,
    audience,
    products: productIds.map((p) => products.find((x) => x.id === p)!),
    photo: photoOf(id),
  });
  return { feed: FEED.map(build), drawn: DRAWN.map(build), chat: CHAT.flatMap((row) => answerOf(row).map(build)) };
}
