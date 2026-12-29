import type { Category, Product } from '../../domain/types';

/** Where a product lands on a full-length figure, in percent of the figure. */
interface Place {
  left: string;
  top: string;
  width: string;
}

/** The design draws the figure as 148 x 420. */
const place = (left: number, top: number, width: number): Place => ({
  left: `${(left / 148) * 100}%`,
  top: `${(top / 420) * 100}%`,
  width: `${(width / 148) * 100}%`,
});

const BY_CATEGORY: Record<Category, Place> = {
  tops: place(32, 62, 84),
  bottoms: place(46, 196, 56),
  outerwear: place(26, 58, 96),
  dresses: place(26, 58, 96),
  shoes: place(43, 388, 62),
  // The design has no accessories.
  accessories: place(96, 196, 44),
};

/** Lower clothes first: a jacket covers a T-shirt. */
const LAYERS: readonly Category[] = ['tops', 'bottoms', 'dresses', 'outerwear', 'shoes', 'accessories'];

export const inLayers = (products: Product[]): (Product & { place: Place })[] =>
  products.toSorted((a, b) => LAYERS.indexOf(a.category) - LAYERS.indexOf(b.category)).map((p) => ({ ...p, place: BY_CATEGORY[p.category] }));
