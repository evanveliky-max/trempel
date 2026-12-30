import type { Audience, Category, Color, Product, Season } from '../../domain/types';

const files = import.meta.glob<string>('../../assets/products/*.svg', { eager: true, query: '?url', import: 'default' });

const W: Audience[] = ['women'];
const M: Audience[] = ['men'];
const ALL: Audience[] = ['women', 'men'];
const seasons = (code: string): Season[] =>
  (['spring', 'summer', 'autumn', 'winter'] as const).filter((_, i) => code.includes(['p', 's', 'a', 'w'][i]!));

type Row = [id: string, euros: number, category: Category, color: Color, audiences: Audience[], seasons: string, size: [number, number]];

/** The drawings of the first version. Not offered any more: they are here for the likes, picks and cards that people saved. size: the drawing. */
const ROWS: Row[] = [
  ['navy-blazer', 29, 'outerwear', 'navy', W, 'pa', [152, 270]],
  ['striped-knit', 12, 'tops', 'white', ALL, 'aw', [152, 270]],
  ['blue-jeans', 19, 'bottoms', 'blue', ALL, 'psaw', [112, 392]],
  ['green-coat', 24, 'outerwear', 'green', M, 'aw', [152, 376]],
  ['blue-shirt', 14, 'tops', 'blue', M, 'ps', [152, 270]],
  ['white-sneakers', 25, 'shoes', 'white', ALL, 'psa', [148, 80]],
  ['white-t-shirt', 6, 'tops', 'white', ALL, 'ps', [152, 270]],
  ['wine-trousers', 22, 'bottoms', 'red', W, 'aw', [112, 392]],
  ['grey-trousers', 24, 'bottoms', 'grey', ALL, 'paw', [112, 392]],
  ['brown-loafers', 21, 'shoes', 'brown', ALL, 'psa', [148, 74]],
  ['black-boots', 16, 'shoes', 'black', ALL, 'aw', [128, 114]],
  ['red-wrap-dress', 30, 'dresses', 'red', W, 'ps', [168, 410]],
  ['blue-striped-knit', 12, 'tops', 'blue', W, 'pa', [152, 270]],
  ['sand-trousers', 17, 'bottoms', 'beige', ALL, 'psa', [112, 392]],
  ['denim-jacket', 18, 'outerwear', 'blue', W, 'ps', [152, 270]],
  ['pink-roll-neck', 7, 'tops', 'pink', W, 'aw', [152, 270]],
  ['pleated-skirt', 13, 'bottoms', 'black', W, 'aw', [152, 286]],
  ['dark-trousers', 14, 'bottoms', 'black', M, 'psaw', [112, 392]],
  ['canvas-bag', 9, 'accessories', 'beige', ALL, 'psaw', [140, 190]],
  ['wine-scarf', 8, 'accessories', 'red', ALL, 'aw', [120, 220]],
  ['leather-belt', 11, 'accessories', 'brown', ALL, 'psaw', [150, 120]],
];

/** Names are the backend's job: it knows the language of the request. */
export const buildDrawnProducts = (names: Record<string, string>): Product[] =>
  ROWS.map(([id, euros, category, color, audiences, when, [w, h]]) => ({
    id,
    name: names[id]!,
    shopName: '[Shop]',
    shopUrl: null,
    priceCents: euros * 100,
    category,
    color,
    audiences,
    seasons: seasons(when),
    image: { url: files[`../../assets/products/${id}.svg`]!, ratio: w / h },
  }));
