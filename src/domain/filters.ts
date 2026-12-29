import type { Filters, Product } from './types';

export const EMPTY_FILTERS: Filters = { category: null, audience: null, colors: [], seasons: [], minCents: null, maxCents: null };

export const applyFilters = (products: Product[], f: Filters): Product[] =>
  products.filter(
    (p) =>
      (f.category === null || p.category === f.category) &&
      (f.audience === null || p.audiences.includes(f.audience)) &&
      (f.colors.length === 0 || f.colors.includes(p.color)) &&
      (f.seasons.length === 0 || f.seasons.some((s) => p.seasons.includes(s))) &&
      (f.minCents === null || p.priceCents >= f.minCents) &&
      (f.maxCents === null || p.priceCents <= f.maxCents),
  );

export type ActiveFilter = { without: Filters } & (
  | { key: 'category'; value: NonNullable<Filters['category']> }
  | { key: 'audience'; value: NonNullable<Filters['audience']> }
  | { key: 'colors'; value: Filters['colors'][number] }
  | { key: 'seasons'; value: Filters['seasons'][number] }
  | { key: 'minCents' | 'maxCents'; value: number }
);

/** One entry per chip above the catalog, in the order of the filter sheet. */
export function activeFilters(f: Filters): ActiveFilter[] {
  const list: ActiveFilter[] = [];
  if (f.category) list.push({ key: 'category', value: f.category, without: { ...f, category: null } });
  if (f.audience) list.push({ key: 'audience', value: f.audience, without: { ...f, audience: null } });
  for (const value of f.colors) list.push({ key: 'colors', value, without: { ...f, colors: f.colors.filter((c) => c !== value) } });
  for (const value of f.seasons) list.push({ key: 'seasons', value, without: { ...f, seasons: f.seasons.filter((s) => s !== value) } });
  if (f.minCents !== null) list.push({ key: 'minCents', value: f.minCents, without: { ...f, minCents: null } });
  if (f.maxCents !== null) list.push({ key: 'maxCents', value: f.maxCents, without: { ...f, maxCents: null } });
  return list;
}
