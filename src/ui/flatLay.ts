import type { Product } from '../domain/types';

/** Clothes laid out lie two in a row. Two of them stand one above the other, and an odd last one is alone in its row. */
export const inOneColumn = (place: number, count: number): boolean => count <= 2 || (place === count - 1 && place % 2 === 0);

/** Shares of the place that an item may take. Shoes are drawn smaller, they must not look larger than a coat. */
export function maxWidthOf({ category, image }: Product, alone: boolean): string {
  const share = category !== 'shoes' ? 86 : image.ratio > 1 ? 74 : 54;
  return `${alone ? share / 2 : share}%`;
}
