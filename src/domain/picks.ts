import type { Product } from './types';

export const MAX_PICKS = 5;

export const totalCents = (products: Product[]): number => products.reduce((sum, p) => sum + p.priceCents, 0);

/** The same clothes, in any order. */
export const sameIds = (a: string[], b: string[]): boolean => a.length === b.length && a.every((x) => b.includes(x));

export function togglePick(picks: string[], id: string): string[] {
  if (picks.includes(id)) return picks.filter((x) => x !== id);
  return picks.length >= MAX_PICKS ? picks : [...picks, id];
}
