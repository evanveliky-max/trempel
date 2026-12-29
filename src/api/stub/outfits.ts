import alex from '../../assets/figures/alex.svg?url';
import coat from '../../assets/figures/feed-coat.svg?url';
import denim from '../../assets/figures/feed-denim.svg?url';
import dress from '../../assets/figures/feed-dress.svg?url';
import stripes from '../../assets/figures/feed-stripes.svg?url';
import type { Audience, Figure, Outfit, PriceTag, Product, Rgb } from '../../domain/types';

export interface OutfitText {
  title: string;
  note?: string;
  /** What the stylist says at each of the four steps. */
  steps?: string[];
}

const tag = (productId: string, side: PriceTag['side'], x: number, y: number, line: string): PriceTag => ({ productId, side, x, y, line });
const figure = (url: string, background: Rgb, tags: PriceTag[]): Figure => ({ url, background, tags });

interface Row {
  id: string;
  audience: Audience | null;
  productIds: string[];
  figure: Figure | null;
}

/** Outfits, tag places and backgrounds of AppFeed. */
const FEED: Row[] = [
  {
    id: 'feed-coat',
    audience: 'men',
    productIds: ['green-coat', 'striped-knit', 'blue-jeans', 'black-boots'],
    figure: figure(coat, [236, 236, 238], [
      tag('green-coat', 'left', 15.45, 25, 'M122 185Q103 190 84 156'),
      tag('striped-knit', 'right', 86.36, 26.6, 'M160 215Q200 220 240 166'),
      tag('blue-jeans', 'right', 83.64, 70.03, 'M184 488Q209 493 234 437'),
      tag('black-boots', 'right', 78.18, 91.99, 'M186 600Q204 605 222 574'),
    ]),
  },
  {
    id: 'feed-dress',
    audience: 'women',
    productIds: ['red-wrap-dress', 'black-boots'],
    figure: figure(dress, [241, 233, 234], [
      tag('red-wrap-dress', 'right', 89.09, 25, 'M190 185Q218 190 246 156'),
      tag('black-boots', 'right', 79.09, 88.14, 'M184 560Q204 565 224 550'),
    ]),
  },
  {
    id: 'feed-stripes',
    audience: 'women',
    productIds: ['blue-striped-knit', 'sand-trousers', 'white-sneakers'],
    figure: figure(stripes, [232, 236, 239], [
      tag('blue-striped-knit', 'left', 14.55, 24.68, 'M124 180Q103 185 82 154'),
      tag('sand-trousers', 'right', 84.55, 66.83, 'M198 440Q217 445 236 417'),
      tag('white-sneakers', 'right', 78.18, 93.11, 'M186 602Q204 607 222 581'),
    ]),
  },
  {
    id: 'feed-denim',
    audience: 'women',
    productIds: ['denim-jacket', 'pink-roll-neck', 'pleated-skirt', 'white-sneakers'],
    figure: figure(denim, [239, 236, 230], [
      tag('denim-jacket', 'left', 17.27, 24.52, 'M124 176Q106 181 88 153'),
      tag('pink-roll-neck', 'right', 85.45, 23.24, 'M160 172Q199 177 238 145'),
      tag('pleated-skirt', 'right', 87.27, 62.18, 'M188 395Q215 400 242 388'),
      tag('white-sneakers', 'right', 78.18, 93.11, 'M184 602Q203 607 222 581'),
    ]),
  },
  {
    id: 'feed-shirt',
    audience: 'men',
    productIds: ['blue-shirt', 'dark-trousers', 'brown-loafers'],
    figure: figure(alex, [236, 236, 238], [
      tag('blue-shirt', 'right', 87.27, 25, 'M188 185Q215 190 242 156'),
      tag('dark-trousers', 'right', 82.73, 66.83, 'M196 440Q214 445 232 417'),
      tag('brown-loafers', 'right', 78.18, 92.95, 'M186 600Q204 605 222 580'),
    ]),
  },
];

interface ChatRow extends Row {
  /** The example of AppChat that this outfit answers, in lower case. */
  example: string;
  swatches: string[];
}

export const CHAT: ChatRow[] = [
  {
    id: 'chat-interview',
    example: 'job interview',
    audience: null,
    productIds: ['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'],
    figure: null,
    swatches: ['#24327a', '#7a1430', '#fbf6ee'],
  },
  {
    id: 'chat-weekend',
    example: 'warm outfit',
    audience: null,
    productIds: ['green-coat', 'striped-knit', 'blue-jeans', 'black-boots'],
    figure: null,
    swatches: ['#3f6b52', '#24327a', '#fbf6ee'],
  },
  {
    id: 'chat-jeans',
    example: 'black jeans',
    audience: null,
    productIds: ['denim-jacket', 'white-t-shirt', 'white-sneakers'],
    figure: null,
    swatches: ['#4a6fb0', '#fbf6ee', '#24202b'],
  },
];

export function buildOutfits(products: Product[], texts: Record<string, OutfitText>): { feed: Outfit[]; chat: Outfit[] } {
  const build = ({ id, audience, productIds, figure }: Row): Outfit => ({
    id,
    title: texts[id]!.title,
    note: texts[id]!.note ?? null,
    audience,
    products: productIds.map((p) => products.find((x) => x.id === p)!),
    figure,
  });
  return { feed: FEED.map(build), chat: CHAT.map(build) };
}
